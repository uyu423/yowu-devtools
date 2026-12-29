import type { Indent, KeywordCase } from './format';
import type { SqlMode } from './process';
import type { Dialect } from './tokenizer';

export interface SqlToolState {
  source: string;
  parameters: string;
  mode: SqlMode;
  dialect: Dialect;
  indent: Indent;
  keywordCase: KeywordCase;
  isPretty: boolean;
}

export const DEFAULT_STATE: SqlToolState = {
  source: '',
  parameters: '',
  mode: 'format',
  dialect: 'mysql',
  indent: '2',
  keywordCase: 'upper',
  isPretty: true,
};
