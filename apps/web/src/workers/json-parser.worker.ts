// JSON 파서 Worker
// 큰 JSON 데이터를 파싱할 때 UI 프리징을 방지하기 위해 백그라운드에서 처리

interface ParseRequest {
  input: string;
  indent: 2 | 4;
  sortKeys: boolean;
  requestId?: number | string; // v1.2.0: Request ID for response ordering
}

interface ParseResponse {
  success: boolean;
  data?: unknown;
  formatted?: string;
  minified?: string;
  error?: string;
  requestId?: number | string; // v1.2.0: Request ID for response ordering
}

// JSON 키 정렬 함수
function sortJsonKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJsonKeys);
  }
  if (value !== null && typeof value === 'object') {
    // Unlike assignment, fromEntries keeps a key named "__proto__"
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [
          key,
          sortJsonKeys((value as Record<string, unknown>)[key]),
        ])
    );
  }
  return value;
}

// Worker 메시지 핸들러
self.onmessage = (e: MessageEvent<ParseRequest>) => {
  const { input, indent, sortKeys, requestId } = e.data;

  try {
    // JSON 파싱
    const parsed = JSON.parse(input);
    
    // 키 정렬 (옵션)
    const normalized = sortKeys ? sortJsonKeys(parsed) : parsed;
    
    // 포맷팅
    const formatted = JSON.stringify(normalized, null, indent);
    const minified = JSON.stringify(normalized);

    const response: ParseResponse = {
      success: true,
      data: normalized,
      formatted,
      minified,
      requestId, // Include requestId in response
    };

    self.postMessage(response);
  } catch (error) {
    const response: ParseResponse = {
      success: false,
      error: (error as Error).message,
      requestId, // Include requestId in error response
    };

    self.postMessage(response);
  }
};


