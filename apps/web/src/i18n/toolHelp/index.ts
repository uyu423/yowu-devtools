// Help below the tools. Like staticPages.ts it is only for the build: the app
// loads the texts of the open tool, so do not import this folder in the app.
//
// To add help for a tool, write a file like time.ts and list it here. Put names
// of buttons and fields in the quotation marks of the language (“ ”, ‘ ’, 「 」,
// « ») and use these only for that: toolHelp.test.tsx checks that the names
// exist. Also check every example there with the tool itself.
import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp, ToolHelpTitles } from '../../lib/toolInfo';
import type { ToolKey } from '../staticPages';
import { apiBurstTestHelp } from './apiBurstTest';
import { apiDiffHelp } from './apiDiff';
import { apiTesterHelp } from './apiTester';
import { base64Help } from './base64';
import { cronHelp } from './cron';
import { curlHelp } from './curl';
import { diffHelp } from './diff';
import { hashHelp } from './hash';
import { imageStudioHelp } from './imageStudio';
import { jsonHelp } from './json';
import { jwtDecoderHelp } from './jwtDecoder';
import { jwtEncoderHelp } from './jwtEncoder';
import { passwordHelp } from './password';
import { propertiesYamlHelp } from './propertiesYaml';
import { regexHelp } from './regex';
import { sqlHelp } from './sql';
import { stringLengthHelp } from './stringLength';
import { timeHelp } from './time';
import { urlHelp } from './url';
import { urlParserHelp } from './urlParser';
import { uuidHelp } from './uuid';
import { videoStudioHelp } from './videoStudio';
import { yamlHelp } from './yaml';

export const TOOL_HELP: Partial<
  Record<ToolKey, Record<LocaleCode, ToolHelp>>
> = {
  json: jsonHelp,
  url: urlHelp,
  base64: base64Help,
  time: timeHelp,
  yaml: yamlHelp,
  diff: diffHelp,
  cron: cronHelp,
  hash: hashHelp,
  uuid: uuidHelp,
  password: passwordHelp,
  urlParser: urlParserHelp,
  regex: regexHelp,
  jwtDecoder: jwtDecoderHelp,
  jwtEncoder: jwtEncoderHelp,
  stringLength: stringLengthHelp,
  curl: curlHelp,
  apiTester: apiTesterHelp,
  apiDiff: apiDiffHelp,
  imageStudio: imageStudioHelp,
  videoStudio: videoStudioHelp,
  apiBurstTest: apiBurstTestHelp,
  sql: sqlHelp,
  propertiesYaml: propertiesYamlHelp,
};

export const TOOL_HELP_TITLES: Record<LocaleCode, ToolHelpTitles> = {
  'en-US': {
    about: 'About this tool',
    steps: 'How to use it',
    examples: 'Examples',
    questions: 'Questions and answers',
  },
  'ko-KR': {
    about: '도구 소개',
    steps: '사용 방법',
    examples: '예시',
    questions: '자주 묻는 질문',
  },
  'ja-JP': {
    about: 'このツールについて',
    steps: '使い方',
    examples: '使用例',
    questions: 'よくある質問',
  },
  'zh-CN': {
    about: '工具介绍',
    steps: '使用方法',
    examples: '示例',
    questions: '常见问题',
  },
  'es-ES': {
    about: 'Sobre esta herramienta',
    steps: 'Cómo se usa',
    examples: 'Ejemplos',
    questions: 'Preguntas frecuentes',
  },
};
