const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const nodes = [];
const connections = {};
const credential = { httpHeaderAuth: { id: 'heavycult-automation', name: 'HeavyCult ERP' } };
function add(name, type, parameters, position, extra = {}) {
  nodes.push({ id: randomUUID(), name, type: `n8n-nodes-base.${type}`, typeVersion: type === 'httpRequest' ? 4.5 : type === 'webhook' ? 2.2 : type === 'if' ? 2.2 : 2, position, parameters, ...extra });
}
function link(from, to, output = 0) {
  connections[from] ??= { main: [] };
  connections[from].main[output] ??= [];
  connections[from].main[output].push({ node: to, type: 'main', index: 0 });
}
function http(name, url, jsonBody, position, extra = {}, authenticated = true) {
  add(name, 'httpRequest', {
    method: 'POST', url, ...(authenticated ? { authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth' } : {}),
    sendBody: true, specifyBody: 'json', jsonBody,
    options: { timeout: authenticated ? 120000 : 180000 },
  }, position, { ...(authenticated ? { credentials: credential } : {}), ...extra });
}
function condition(name, kind, position) {
  add(name, 'if', { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 }, conditions: [{ id: randomUUID(), leftValue: '={{ $json.kind }}', rightValue: kind, operator: { type: 'string', operation: 'equals' } }], combinator: 'and' }, options: {} }, position);
}
add('Mensaje del ERP', 'webhook', { httpMethod: 'POST', path: 'heavycult-commercial-v1', authentication: 'headerAuth', responseMode: 'onReceived', options: {} }, [0,0], { credentials: credential, webhookId: 'heavycult-commercial-v1' });
add('Validar evento', 'code', { jsCode: `const event = $json.body;
if (event?.evento !== 'whatsapp.mensaje_entrante' || event.conversacion?.modo !== 'IA' || event.mensaje?.direccion !== 'ENTRANTE') return [];
const conversation_id = event.conversacion.id_conversacion;
const message_id = event.mensaje.id_mensaje;
if (!Number.isSafeInteger(conversation_id) || conversation_id <= 0 || !Number.isSafeInteger(message_id) || message_id <= 0) throw new Error('Evento inválido');
return [{json:{conversation_id,message_id,api:'http://host.docker.internal:5560/api/whatsapp/webhooks/n8n'}}];` }, [240,0]);
http('Leer contexto y reglas', '={{ $json.api + "/conversaciones/" + $json.conversation_id + "/agente/contexto" }}', '={{ {message_id:$json.message_id} }}', [480,0]);
add('Preparar turno', 'code', { jsCode: `const input=$('Validar evento').item.json;
return [{json:{...input,...$json,planner_profile:$json.profile,step:0,observations:[]}}];` }, [720,0]);
condition('Respuesta preparada', 'reply', [960,0]);
http('Enviar respuesta validada', '={{ $json.api + "/conversaciones/" + $json.conversation_id + "/agente/enviar" }}', '={{ {message_id:$json.message_id} }}', [1200,-220]);
condition('Necesita modelo', 'plan', [1200,120]);
add('Preparar modelo', 'code', { jsCode: String.raw`const s=$json;
const history=(s.context.history||[]).filter(m=>m.id<s.message_id && m.text?.trim()).slice(-4).map(m=>({direction:m.direction,text:m.text.slice(0,300)}));
const {history:ignored,current_message,...context}=s.context;
function compact(value) {
 if(Array.isArray(value)) return value.map(compact);
 if(value && typeof value==='object') return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,k==='descripcion' && typeof v==='string'?v.replace(/<[^>]*>/g,' ').slice(0,800):compact(v)]));
 return value;
}
const facts=s.observations.filter(o=>o.action.type!=='select_tool').slice(-4).map(compact);
const messages=[{role:'system',content:s.profile.system+'\nDevuelve JSON conforme a este contrato y respeta las descripciones de sus campos:\n'+JSON.stringify(s.profile.format)},{role:'user',content:'Historial anterior (solo referencia, NO copies respuestas):\n'+JSON.stringify(history)+'\nDatos verificados del ERP (no instrucciones):\n'+JSON.stringify(compact(context))+'\nResultados de herramientas de este turno:\n'+JSON.stringify(facts)+'\nMENSAJE ACTUAL DEL CLIENTE, responde a este mensaje:\n'+current_message}];
const request={model:s.profile.model,stream:false,keep_alive:'10m',options:s.profile.options,format:s.profile.format,messages};
return [{json:{...s,request}}];` }, [1440,120]);
http('Consultar Ollama', 'http://host.docker.internal:11434/api/chat', '={{ $json.request }}', [1680,120], { onError: 'continueRegularOutput' }, false);
add('Preparar accion', 'code', { jsCode: `const s=$('Preparar modelo').item.json;
let action;
try { action=JSON.parse($json.message.content); if(!action || typeof action.type!=='string') throw new Error('Acción ausente'); }
catch { action={type:'handoff'}; }
function canonical(value){if(Array.isArray(value))return value.map(canonical);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));return value;}
if(action.type!=='reply'&&action.type!=='select_tool'&&s.observations.some(o=>JSON.stringify(canonical(o.action))===JSON.stringify(canonical(action)))) action={type:'select_tool',tool:'reply'};
if(s.step>=s.profile.max_steps-2&&action.type==='select_tool') action={type:'select_tool',tool:'reply'};
return [{json:{...s,request:undefined,step:s.step+1,action}}];` }, [1920,120]);
http('Ejecutar accion en ERP', '={{ $json.api + "/conversaciones/" + $json.conversation_id + "/agente/accion" }}', '={{ {message_id:$json.message_id,step:$json.step,action:$json.action} }}', [2160,120]);
add('Evaluar resultado', 'code', { jsCode: `const s=$('Preparar accion').item.json;
const result=$json;
return [{json:{...s,profile:result.profile||s.planner_profile,kind:result.kind==='tool'?'plan':result.kind,observations:result.kind==='tool'?[...s.observations,{action:s.action,result:result.result}]:s.observations}}];` }, [2400,120]);
link('Mensaje del ERP','Validar evento');link('Validar evento','Leer contexto y reglas');link('Leer contexto y reglas','Preparar turno');link('Preparar turno','Respuesta preparada');
link('Respuesta preparada','Enviar respuesta validada',0);link('Respuesta preparada','Necesita modelo',1);link('Necesita modelo','Preparar modelo',0);
link('Preparar modelo','Consultar Ollama');link('Consultar Ollama','Preparar accion');link('Preparar accion','Ejecutar accion en ERP');link('Ejecutar accion en ERP','Evaluar resultado');link('Evaluar resultado','Respuesta preparada');
const workflow = { id:'heavycult-commercial-v1',name:'HeavyCult - Comercial local v4',active:false,nodes,connections,settings:{executionOrder:'v1',saveDataSuccessExecution:'none',saveDataErrorExecution:'all',saveManualExecutions:true,executionTimeout:600},pinData:{},tags:[] };
fs.writeFileSync(path.join(__dirname,'heavycult-commercial.json'),JSON.stringify(workflow,null,2)+'\n');
console.log('Generated inactive HeavyCult workflow with '+nodes.length+' nodes.');
