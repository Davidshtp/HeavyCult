import {
  Body,
  Controller,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { parseInput } from '../../dropi/dropi-result';
import { AutomationAuthGuard } from './automation-auth.guard';
import {
  commercialActionInputSchema,
  commercialTurnSchema,
} from './commercial-agent.schemas';
import { CommercialAgentService } from './commercial-agent.service';

@Controller('whatsapp/webhooks/n8n/conversaciones/:id/agente')
@UseGuards(AutomationAuthGuard)
export class CommercialAgentController {
  constructor(private readonly agent: CommercialAgentService) {}
  @Post('contexto') context(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: unknown,
  ) {
    return this.agent.context(
      id,
      parseInput(commercialTurnSchema, body).message_id,
    );
  }
  @Post('accion') action(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: unknown,
  ) {
    const envelope = parseInput(
      commercialActionInputSchema.omit({ action: true }).passthrough(),
      body,
    );
    const parsed = commercialActionInputSchema.safeParse(body);
    if (!parsed.success)
      return this.agent.invalidAction(
        id,
        envelope.message_id,
        parsed.error.issues.map((issue) => issue.path.join('.')),
      );
    const input = parsed.data;
    return this.agent.action(id, input.message_id, input.step, input.action);
  }
  @Post('enviar') deliver(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: unknown,
  ) {
    return this.agent.deliver(
      id,
      parseInput(commercialTurnSchema, body).message_id,
    );
  }
}
