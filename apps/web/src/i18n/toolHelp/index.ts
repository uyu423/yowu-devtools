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
import { jsonHelp } from './json';
import { jwtEncoderHelp } from './jwtEncoder';
import { timeHelp } from './time';

export const TOOL_HELP: Partial<
  Record<ToolKey, Record<LocaleCode, ToolHelp>>
> = {
  json: jsonHelp,
  jwtEncoder: jwtEncoderHelp,
  time: timeHelp,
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
