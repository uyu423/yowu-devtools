import {
  convert,
  type Conversion,
  type ConversionResult,
} from '@/tools/properties-yaml/convert';

type Request = Conversion & { requestId?: number | string };
type Response = { requestId?: number | string } & (
  | ({ success: true } & ConversionResult)
  | { success: false; error: string }
);

self.onmessage = ({ data }: MessageEvent<Request>) => {
  const { requestId, ...conversion } = data;
  let response: Response;
  try {
    response = { success: true, ...convert(conversion), requestId };
  } catch (error) {
    response = { success: false, error: String(error), requestId };
  }
  self.postMessage(response);
};
