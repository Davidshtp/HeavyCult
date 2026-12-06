import { BadGatewayException } from '@nestjs/common';

export class DropiOrderError extends BadGatewayException {
  constructor(
    message: string,
    readonly sent: boolean,
    readonly detail: unknown = null,
    readonly rejected = false,
  ) {
    super(message);
  }
}

export function orderErrorMessage(result: unknown): string {
  if (result === 'core rejected the request')
    return 'Dropi rechazó el pedido sin indicar el motivo. Consulta el detalle con soporte de Dropi antes de volver a enviarlo.';
  if (typeof result === 'string' && result.trim()) return result.trim();
  if (result && typeof result === 'object') {
    for (const key of ['core rejected the request', 'message', 'error']) {
      const value: unknown = Reflect.get(result, key);
      if (typeof value === 'string' && value.trim()) return value.trim();
    }
  }
  return 'Dropi devolvió un error al crear el pedido. Revisa el detalle de la respuesta.';
}

export function isCoreOrderRejection(result: unknown): boolean {
  if (result === 'core rejected the request') return true;
  return Boolean(
    result &&
    typeof result === 'object' &&
    typeof Reflect.get(result, 'core rejected the request') === 'string' &&
    Reflect.get(result, 'core rejected the request'),
  );
}
