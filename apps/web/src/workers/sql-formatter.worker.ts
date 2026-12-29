import {
  processSql,
  type SqlRequest,
  type SqlResult,
} from '@/tools/sql/process';

type Request = SqlRequest & { requestId?: number | string };
type Response = { requestId?: number | string } & (
  | ({ success: true } & SqlResult)
  | { success: false; error: string }
);

self.onmessage = ({ data }: MessageEvent<Request>) => {
  const { requestId, ...request } = data;
  let response: Response;
  try {
    response = { success: true, ...processSql(request), requestId };
  } catch (error) {
    response = { success: false, error: String(error), requestId };
  }
  self.postMessage(response);
};
