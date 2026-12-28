// YAML 변환 Worker
// 큰 YAML/JSON 데이터를 변환할 때 UI 프리징을 방지하기 위해 백그라운드에서 처리

import { convert, describeError, type YamlConversion } from '@/tools/yaml/convert';

interface YamlConvertRequest extends YamlConversion {
  requestId?: number | string; // v1.2.0: Request ID for response ordering
}

interface YamlConvertResponse {
  success: boolean;
  output?: string;
  error?: string;
  requestId?: number | string; // v1.2.0: Request ID for response ordering
}

// Worker 메시지 핸들러
self.onmessage = (e: MessageEvent<YamlConvertRequest>) => {
  const { requestId, ...conversion } = e.data;
  let response: YamlConvertResponse;
  try {
    response = { success: true, output: convert(conversion), requestId };
  } catch (error) {
    response = { success: false, error: describeError(error), requestId };
  }
  self.postMessage(response);
};
