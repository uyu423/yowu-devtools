// JSON 파서 Worker
// 큰 JSON 데이터를 파싱할 때 UI 프리징을 방지하기 위해 백그라운드에서 처리

import {
  formatJson,
  type FormattedJson,
  type JsonFormatRequest,
} from '@/tools/json/formatJson';

interface ParseRequest extends JsonFormatRequest {
  requestId?: number | string; // v1.2.0: Request ID for response ordering
}

interface ParseResponse extends Partial<FormattedJson> {
  success: boolean;
  error?: string;
  requestId?: number | string; // v1.2.0: Request ID for response ordering
}

// Worker 메시지 핸들러
self.onmessage = (e: MessageEvent<ParseRequest>) => {
  const { requestId, ...request } = e.data;
  let response: ParseResponse;
  try {
    response = { success: true, ...formatJson(request), requestId };
  } catch (error) {
    response = { success: false, error: (error as Error).message, requestId };
  }
  self.postMessage(response);
};
