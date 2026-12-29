import { Badge, type Tone } from './Badge';

const METHOD_TONES: Record<string, Tone> = {
  GET: 'success',
  POST: 'info',
  PUT: 'warning',
  PATCH: 'warning',
  DELETE: 'danger',
};

/** Name of an HTTP method in its colour, the same in all request tools */
export const MethodBadge = ({ method }: { method: string }) => (
  <Badge tone={METHOD_TONES[method]}>{method}</Badge>
);
