/**
 * Answers messages from the web app
 */

import {
  type ExtensionResponse,
  type WebAppMessage,
  ALLOWED_ORIGINS,
  ERROR_CODES,
  PROTOCOL_VERSION,
  SUPPORTED_FEATURES,
} from '@yowu-devtools/shared';
import {
  getGrantedOrigins,
  hasPermission,
  requestPermission,
  revokePermission,
} from './permissions';
import { cancelRequest, executeRequest } from './requests';

export function isOriginAllowed(origin: string | undefined): boolean {
  return ALLOWED_ORIGINS.some((allowed) => allowed === origin);
}

export async function handleMessage(message: WebAppMessage): Promise<ExtensionResponse> {
  switch (message.type) {
    case 'PING':
      return { type: 'PONG', version: PROTOCOL_VERSION };

    case 'HANDSHAKE':
      return {
        type: 'HANDSHAKE_ACK',
        version: PROTOCOL_VERSION,
        features: [...SUPPORTED_FEATURES],
        extensionId: chrome.runtime.id,
      };

    case 'EXECUTE_REQUEST':
      return { type: 'RESPONSE', payload: await executeRequest(message.payload) };

    case 'CANCEL_REQUEST': {
      const { id } = message.payload;
      return {
        type: 'REQUEST_CANCELLED',
        payload: { id, cancelled: cancelRequest(id) },
      };
    }

    case 'CHECK_PERMISSION': {
      const { origin } = message.payload;
      return {
        type: 'PERMISSION_STATUS',
        payload: { granted: await hasPermission(origin), origin },
      };
    }

    case 'REQUEST_PERMISSION': {
      const { origin } = message.payload;
      // Chrome refuses to ask when there was no user gesture
      if (await requestPermission(origin)) {
        return { type: 'PERMISSION_STATUS', payload: { granted: true, origin } };
      }
      return {
        type: 'ERROR',
        error: {
          code: ERROR_CODES.PERMISSION_REQUEST_FAILED,
          message: `Permission request failed for ${origin}. User may have denied the request.`,
        },
      };
    }

    case 'GET_GRANTED_ORIGINS':
      return { type: 'GRANTED_ORIGINS', payload: { origins: await getGrantedOrigins() } };

    case 'REVOKE_PERMISSION': {
      const { origin } = message.payload;
      return {
        type: 'PERMISSION_REVOKED',
        payload: { origin, success: await revokePermission(origin) },
      };
    }

    default:
      return {
        type: 'ERROR',
        error: {
          code: ERROR_CODES.UNKNOWN_MESSAGE_TYPE,
          message: `Unknown message type: ${(message as { type: unknown }).type}`,
        },
      };
  }
}
