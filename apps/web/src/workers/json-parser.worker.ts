// JSON 파서 Worker
// 큰 JSON 데이터를 파싱할 때 UI 프리징을 방지하기 위해 백그라운드에서 처리

import { indexJsonLines, type JsonLines } from '@/lib/jsonLines';
import { formatJson, type JsonFormatRequest } from '@/tools/json/formatJson';

interface ParseRequest extends JsonFormatRequest {
  requestId?: number | string; // v1.2.0: Request ID for response ordering
}

/** 파싱한 값은 보내지 않는다. 큰 객체를 복사하면 받는 쪽 화면이 멈춘다. */
export type ParseResponse =
  | {
      success: true;
      formatted: string;
      minified: string;
      lines: JsonLines;
      requestId?: number | string;
    }
  | { success: false; error: string; requestId?: number | string };

// Worker 메시지 핸들러
self.onmessage = (e: MessageEvent<ParseRequest>) => {
  const { requestId, ...request } = e.data;
  let response: ParseResponse;
  let transfer: Transferable[] = [];
  try {
    const { formatted, minified } = formatJson(request);
    const lines = indexJsonLines(formatted);
    response = { success: true, formatted, minified, lines, requestId };
    transfer = [lines.starts, lines.ends, lines.counts, lines.parents].map(({ buffer }) => buffer);
  } catch (error) {
    response = { success: false, error: (error as Error).message, requestId };
  }
  self.postMessage(response, { transfer });
};
