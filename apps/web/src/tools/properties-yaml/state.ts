import type { Conversion } from './convert';

export const DEFAULT_STATE: Conversion = {
  source: '',
  direction: 'properties2yaml',
  indent: 2,
  // Spring Boot reads .properties files as ISO-8859-1
  asciiOnly: true,
};
