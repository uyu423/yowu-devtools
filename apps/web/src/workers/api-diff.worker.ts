import { compareBodies } from '@/tools/api-diff/utils/comparison';

export interface CompareRequest {
  a: string | null;
  b: string | null;
}

self.onmessage = (event: MessageEvent<CompareRequest & { requestId?: number }>) => {
  const { a, b, requestId } = event.data;
  const comparison = compareBodies(a, b);
  const transfer = [comparison.bodyA, comparison.bodyB].flatMap((body) =>
    body
      ? [
          body.lines.starts.buffer,
          body.lines.ends.buffer,
          body.lines.counts.buffer,
          body.lines.parents.buffer,
          body.marks.buffer,
        ]
      : []
  );
  self.postMessage({ success: true, ...comparison, requestId }, { transfer });
};
