/** One property, such as server.port=8080 */
export interface Entry {
  /** Full name, such as list[0].name */
  key: string;
  value: string;
  line: number;
  /** Last line of the value, if it is another one */
  endLine?: number;
  /** Lines above the property, without the # */
  comments: string[];
}

export interface PropertiesDocument {
  entries: Entry[];
  /** Comments after the last property */
  footer: string[];
}

export type WarningCode =
  /** Twice in the same map of YAML, which Spring Boot does not load */
  | 'duplicateKey'
  /** Allowed, the last one counts */
  | 'repeatedName'
  /** Text that Spring Boot reads differently in a .properties file */
  | 'inputNotAscii'
  | 'outputNotAscii'
  | 'valueAndParent'
  | 'listGap'
  | 'mixedList'
  | 'separatorIgnored'
  | 'versionsDiffer'
  | 'valueChanged'
  | 'date'
  | 'keyRead'
  | 'aliasExpanded'
  | 'mergeExpanded'
  | 'emptyList'
  | 'emptyMap'
  | 'commentMoved';

export interface Warning {
  code: WarningCode;
  line: number;
  /** Property or, for keys that Spring renames, the key in the source */
  key?: string;
  /** Text in the source */
  value?: string;
  /** How Spring (YAML 1.1) reads it */
  read?: string;
  /** How YAML 1.2 reads it */
  other?: string;
}

export type ConvertErrorCode =
  | 'badUnicode'
  | 'yamlSyntax'
  | 'rootNotMap'
  | 'badKey'
  | 'badAlias'
  | 'badTag'
  | 'tooLarge';

export class ConvertError extends Error {
  readonly code: ConvertErrorCode;
  readonly line: number;
  /** Text from the YAML parser, or the part of the source with the error */
  readonly detail?: string;
  constructor(code: ConvertErrorCode, line: number, detail?: string) {
    super(code);
    this.code = code;
    this.line = line;
    this.detail = detail;
  }
}
