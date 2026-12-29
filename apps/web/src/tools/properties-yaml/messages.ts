import type { Issue } from '@/components/common/IssueList';
import type { ConversionResult } from './convert';
import type { Warning } from './types';

type Translate = (key: string) => string;

const MAX_VALUE = 60;
const shorten = (text: string) =>
  text.length > MAX_VALUE ? `${text.slice(0, MAX_VALUE)}…` : text;

/** Text with the values and the line of the source in front of it */
function write(
  text: string,
  line: number,
  values: Record<string, string>,
  t: Translate
) {
  const filled = text.replace(/\{(\w+)\}/g, (_, name) => shorten(values[name]));
  return `${t('tool.propertiesYaml.line').replace('{line}', String(line))}: ${filled}`;
}

export function describeProblem(
  { code, line, detail = '' }: NonNullable<ConversionResult['problem']>,
  t: Translate
) {
  const text = {
    badUnicode: () => t('tool.propertiesYaml.problem.badUnicode'),
    // The parser explains errors only in English
    yamlSyntax: () => detail,
    rootNotMap: () => t('tool.propertiesYaml.problem.rootNotMap'),
    badKey: () => t('tool.propertiesYaml.problem.badKey'),
    badAlias: () => t('tool.propertiesYaml.problem.badAlias'),
    badTag: () => t('tool.propertiesYaml.problem.badTag'),
    tooLarge: () => t('tool.propertiesYaml.problem.tooLarge'),
  }[code]();
  return write(text, line, { detail }, t);
}

function describeWarning(warning: Warning, t: Translate) {
  const { code, line, key = '', value = '', read = '', other = '' } = warning;
  const text = {
    duplicateKey: () => t('tool.propertiesYaml.warning.duplicateKey'),
    repeatedName: () => t('tool.propertiesYaml.warning.repeatedName'),
    inputNotAscii: () => t('tool.propertiesYaml.warning.inputNotAscii'),
    outputNotAscii: () => t('tool.propertiesYaml.warning.outputNotAscii'),
    valueAndParent: () => t('tool.propertiesYaml.warning.valueAndParent'),
    listGap: () => t('tool.propertiesYaml.warning.listGap'),
    mixedList: () => t('tool.propertiesYaml.warning.mixedList'),
    separatorIgnored: () => t('tool.propertiesYaml.warning.separatorIgnored'),
    versionsDiffer: () => t('tool.propertiesYaml.warning.versionsDiffer'),
    valueChanged: () => t('tool.propertiesYaml.warning.valueChanged'),
    date: () => t('tool.propertiesYaml.warning.date'),
    keyRead: () => t('tool.propertiesYaml.warning.keyRead'),
    aliasExpanded: () => t('tool.propertiesYaml.warning.aliasExpanded'),
    mergeExpanded: () => t('tool.propertiesYaml.warning.mergeExpanded'),
    emptyList: () => t('tool.propertiesYaml.warning.emptyList'),
    emptyMap: () => t('tool.propertiesYaml.warning.emptyMap'),
    commentMoved: () => t('tool.propertiesYaml.warning.commentMoved'),
  }[code]();
  const values = { key, value, read: read || '""', other: other || '""' };
  return write(text, line, values, t);
}

export const listWarnings = (warnings: Warning[], t: Translate): Issue[] =>
  warnings.map((warning, index) => ({
    id: String(index),
    text: describeWarning(warning, t),
  }));
