/**
 * Cron Parser Utilities (v1.3.2)
 *
 * Main entry point for cron parsing with multi-spec support.
 */

import type {
  CronSpec,
  ParsedCronResult,
  ParsedCronField,
  CronFieldDescription,
  CronFieldType,
  CronWarning,
} from '../types';
import {
  CRON_MACROS,
  CRON_SPECS,
  FIELD_ORDER,
  JENKINS_MACROS,
  SPECIAL_TOKENS,
} from '../types';
import { parseSchedule, type ScheduleSpec } from './schedule';

/**
 * Remove month and weekday names, whose letters are not special tokens
 */
export function withoutNames(value: string): string {
  return value.replace(
    /JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC|SUN|MON|TUE|WED|THU|FRI|SAT/gi,
    ''
  );
}

/**
 * Normalize cron expression by removing wrappers and trimming whitespace
 */
export function normalizeCronExpression(expression: string): {
  normalized: string;
  isAwsWrapper: boolean;
  isJenkinsPipeline: boolean;
} {
  let normalized = expression.trim();
  let isAwsWrapper = false;
  let isJenkinsPipeline = false;

  // Check for AWS EventBridge wrapper: cron(...) or cron('...') or cron("...")
  const awsWrapperMatch = normalized.match(
    /^cron\s*\(\s*(['"])?(.+?)\1?\s*\)$/i
  );
  if (awsWrapperMatch) {
    normalized = awsWrapperMatch[2].trim();
    isAwsWrapper = true;
  }

  // Check for Jenkins Pipeline string wrapper: cron('...') or cron("...")
  // This is already handled above, but we track if it had quotes
  if (expression.match(/cron\s*\(\s*['"]/i)) {
    isJenkinsPipeline = true;
  }

  // Remove any surrounding quotes (sometimes copy-pasted)
  normalized = normalized.replace(/^['"]|['"]$/g, '');

  return { normalized, isAwsWrapper, isJenkinsPipeline };
}

/**
 * Detect cron spec from expression
 */
export function detectCronSpec(expression: string): CronSpec {
  const { normalized, isAwsWrapper, isJenkinsPipeline } =
    normalizeCronExpression(expression);
  const hasHashToken = /\bH\b|\bH\s*\(/.test(normalized);

  // Jenkins Pipeline has the same wrapper as AWS, with quotes: cron('H 4 * * *').
  // AWS knows no H and always has six fields.
  if (isAwsWrapper) {
    const hasAwsFieldCount = normalized.split(/\s+/).length === 6;
    return hasHashToken || (isJenkinsPipeline && !hasAwsFieldCount)
      ? 'jenkins'
      : 'aws';
  }

  // Check for K8s macros
  if (normalized.startsWith('@')) {
    const macro = normalized.toLowerCase();
    if (CRON_MACROS[macro]) {
      return 'k8s';
    }
  }

  // Check for Jenkins H token
  if (hasHashToken) {
    return 'jenkins';
  }

  // Split into fields
  const fields = normalized.split(/\s+/);
  const fieldCount = fields.length;

  // Check for Quartz/AWS special tokens
  const hasQuestionMark = fields.some((f) => f.includes('?'));
  const hasLWHash = fields.some((f) => /[LW#]/i.test(withoutNames(f)));

  // AWS without the wrapper: its day fields are one place further left
  if (fieldCount === 6 && (fields[2] === '?' || fields[4] === '?')) {
    return 'aws';
  }

  // Quartz: 6-7 fields with ? or L/W/#
  if (fieldCount >= 6 && (hasQuestionMark || hasLWHash)) {
    return 'quartz';
  }

  // Based on field count
  if (fieldCount === 6) {
    // Could be unix-seconds or quartz without special tokens
    // Default to unix-seconds for 6 fields without special tokens
    return 'unix-seconds';
  }

  if (fieldCount === 7) {
    return 'quartz';
  }

  // Default to unix for 5 fields
  return 'unix';
}

/**
 * Get field order for a spec
 */
export function getFieldOrder(spec: CronSpec, fieldCount: number): CronFieldType[] {
  const baseOrder = FIELD_ORDER[spec] || FIELD_ORDER.unix;
  
  // Adjust for actual field count
  if (spec === 'auto') {
    if (fieldCount === 5) return FIELD_ORDER.unix;
    if (fieldCount === 6) return FIELD_ORDER['unix-seconds'];
    if (fieldCount === 7) return FIELD_ORDER.quartz;
  }
  
  return baseOrder.slice(0, fieldCount);
}

/**
 * Parse individual cron field
 */
export function parseField(
  value: string,
  type: CronFieldType,
  _spec: CronSpec, // Reserved for future spec-specific validation
  startPos: number
): ParsedCronField {
  const specialTokens: { symbol: string; supportedSpecs: CronSpec[]; description: string }[] = [];
  let hasSpecialTokens = false;

  // Check for special tokens
  const tokens = withoutNames(value);
  for (const [symbol, tokenInfo] of Object.entries(SPECIAL_TOKENS)) {
    if (tokens.includes(symbol)) {
      specialTokens.push(tokenInfo);
      hasSpecialTokens = true;
    }
  }

  // Generate basic description
  const description = getFieldDescription(value, type);

  return {
    type,
    raw: value,
    description,
    hasSpecialTokens,
    specialTokens,
    startPos,
    endPos: startPos + value.length,
  };
}

/**
 * Describe a field value. Returns null when the value needs no explanation.
 */
function getFieldDescription(
  value: string,
  type: CronFieldType
): CronFieldDescription | null {
  if (value === '*') {
    return { code: 'every' };
  }
  if (value === '?') {
    return { code: 'noSpecificValue' };
  }
  if (value.startsWith('*/')) {
    return { code: 'everyN', params: { n: value.slice(2) } };
  }
  if (value.includes(',')) {
    return null;
  }
  const tokens = withoutNames(value);
  if (tokens.includes('H')) {
    return { code: 'hash' };
  }
  if (value === 'LW') {
    return { code: 'lastWeekdayOfMonth' };
  }
  if (/^L-\d+$/.test(value)) {
    return { code: 'beforeLastDayOfMonth', params: { n: value.slice(2) } };
  }
  if (value.includes('-')) {
    const [start, end] = value.split('-');
    return { code: 'range', params: { start, end } };
  }
  if (value === 'L') {
    return { code: type === 'dayOfMonth' ? 'lastDayOfMonth' : 'lastDayOfWeek' };
  }
  if (tokens.includes('W')) {
    return { code: 'nearestWeekday', params: { day: value.replace('W', '') } };
  }
  const [, day, nth] = /^(.*)#([1-5])$/.exec(value) ?? [];
  if (nth) {
    return { code: `nth${nth as '1' | '2' | '3' | '4' | '5'}`, params: { day } };
  }
  if (/.L$/.test(tokens) || (tokens === 'L' && value !== 'L')) {
    return { code: 'lastOccurrence', params: { day: value.slice(0, -1) } };
  }
  return null;
}

/**
 * Validate DOM/DOW constraints for Quartz and AWS
 */
export function validateDomDowConstraints(
  fields: ParsedCronField[],
  spec: CronSpec
): CronWarning[] {
  const warnings: CronWarning[] = [];
  
  const domField = fields.find((f) => f.type === 'dayOfMonth');
  const dowField = fields.find((f) => f.type === 'dayOfWeek');

  if (!domField || !dowField) return warnings;

  const specInfo = CRON_SPECS[spec];

  if (specInfo.domDowRule === 'exclusive') {
    // Quartz/AWS: Must use ? in one of DOM/DOW
    const domHasQuestion = domField.raw === '?';
    const dowHasQuestion = dowField.raw === '?';

    if (spec === 'aws') {
      // AWS: a value or * in one of DOM/DOW needs ? in the other
      if (!domHasQuestion && !dowHasQuestion) {
        warnings.push({
          type: 'dom-dow-exclusive',
          message: 'AWS EventBridge: Use ? in either day-of-month or day-of-week field.',
        });
      }
    }

    if (spec === 'quartz') {
      // Quartz: Must use ? in one of DOM/DOW
      if (!domHasQuestion && !dowHasQuestion) {
        warnings.push({
          type: 'dom-dow-exclusive',
          message: 'Quartz: Must use ? in either day-of-month or day-of-week field.',
        });
      }
    }
  }

  if (specInfo.domDowRule === 'or') {
    // UNIX: If both DOM and DOW are restricted (not *), they use OR semantics
    const domIsRestricted = domField.raw !== '*';
    const dowIsRestricted = dowField.raw !== '*';

    if (domIsRestricted && dowIsRestricted) {
      warnings.push({
        type: 'dom-dow-or',
        message: 'UNIX cron: When both day-of-month and day-of-week are specified, they use OR semantics (runs if either matches).',
      });
    }
  }

  return warnings;
}

/**
 * Check for Jenkins H token warnings
 */
export function checkJenkinsWarnings(
  expression: string,
  spec: CronSpec
): CronWarning[] {
  const warnings: CronWarning[] = [];

  if (spec === 'jenkins') {
    // Check for short interval with H in DOM
    const dayOfMonth = expression.trim().split(/\s+/)[2] ?? '';
    if (/(^|,)H(\(\d+-\d+\))?\/[1-3](,|$)/.test(dayOfMonth)) {
      warnings.push({
        type: 'jenkins-hash',
        message: 'Jenkins H token: Short intervals (H/3 or less) in day-of-month may cause irregular execution at month boundaries.',
      });
    }
  }

  return warnings;
}

/**
 * Generate AWS format string
 */
export function toAwsFormat(normalized: string, spec: CronSpec): string | undefined {
  if (spec !== 'aws' && spec !== 'quartz') return undefined;

  const fields = normalized.split(/\s+/);
  // AWS has no seconds, so only schedules at second 0 can be converted
  if (spec === 'quartz' && !/^0+$/.test(fields.shift()!)) return undefined;

  const [minutes, hours, dom, month, dow, year = '*'] = fields;
  // The AWS documentation has neither L-3 nor LW
  if (/^L./i.test(dom)) return undefined;
  if (dom === '?' || dow === '?') {
    return `cron(${minutes} ${hours} ${dom} ${month} ${dow} ${year})`;
  }
  // One of the day fields has to be ?
  if (dow === '*') return `cron(${minutes} ${hours} ${dom} ${month} ? ${year})`;
  if (dom === '*') return `cron(${minutes} ${hours} ? ${month} ${dow} ${year})`;
  return undefined;
}

/**
 * Expand K8s macro to standard cron expression
 */
export function expandMacro(
  expression: string,
  spec: CronSpec = 'auto'
): string | null {
  const macro = expression.trim().toLowerCase();
  if (spec === 'jenkins') return JENKINS_MACROS[macro] ?? null;
  const macroInfo = CRON_MACROS[macro];
  return macroInfo ? macroInfo.expression : null;
}

/**
 * Main parsing function
 */
export function parseCronExpression(
  expression: string,
  requestedSpec: CronSpec = 'auto'
): ParsedCronResult {
  try {
    const { normalized } = normalizeCronExpression(expression);

    // Detect or use specified spec
    const detectedSpec =
      requestedSpec === 'auto' ? detectCronSpec(expression) : requestedSpec;

    // Handle macros
    const expandedMacro = expandMacro(normalized, detectedSpec);
    const effectiveExpression = expandedMacro || normalized;

    // Split into fields
    const fieldValues = effectiveExpression.split(/\s+/);
    const fieldCount = fieldValues.length;

    // Validate field count
    const specInfo = CRON_SPECS[detectedSpec];
    const expectedCount = specInfo.fieldCount;
    const minFields = Array.isArray(expectedCount) ? expectedCount[0] : expectedCount;
    const maxFields = Array.isArray(expectedCount) ? expectedCount[1] : expectedCount;

    if (fieldCount < minFields || fieldCount > maxFields) {
      return {
        success: false,
        detectedSpec,
        normalized: effectiveExpression,
        fields: [],
        description: '',
        nextRuns: [],
        error: `Expected ${minFields === maxFields ? minFields : `${minFields}-${maxFields}`} fields for ${specInfo.name}, but got ${fieldCount}.`,
        warnings: [],
      };
    }

    // Get field order
    const fieldOrder = getFieldOrder(detectedSpec, fieldCount);

    // Parse each field
    let position = 0;
    const fields: ParsedCronField[] = fieldValues.map((value, index) => {
      const field = parseField(value, fieldOrder[index], detectedSpec, position);
      position += value.length + 1; // +1 for space
      return field;
    });

    // Collect warnings
    const warnings: CronWarning[] = [
      ...validateDomDowConstraints(fields, detectedSpec),
      ...checkJenkinsWarnings(effectiveExpression, detectedSpec),
    ];

    // Generate AWS format if applicable
    const awsFormat = toAwsFormat(effectiveExpression, detectedSpec);

    return {
      success: true,
      detectedSpec,
      normalized: effectiveExpression,
      awsFormat,
      fields,
      description: '', // Will be filled by cronstrue
      nextRuns: [], // Will be filled by cron-parser
      warnings,
    };
  } catch (error) {
    return {
      success: false,
      detectedSpec: requestedSpec === 'auto' ? 'unix' : requestedSpec,
      normalized: expression,
      fields: [],
      description: '',
      nextRuns: [],
      error: (error as Error).message,
      warnings: [],
    };
  }
}

/**
 * Check if a spec supports a given special token
 */
export function isTokenSupported(token: string, spec: CronSpec): boolean {
  const tokenInfo = SPECIAL_TOKENS[token];
  if (!tokenInfo) return false;
  return tokenInfo.supportedSpecs.includes(spec);
}

/**
 * Whether a day-of-week field uses 7 for Sunday, alone, in a list or as the
 * end of a range. A step of 7 is not a day.
 *
 * UNIX cron and Jenkins accept it. Kubernetes uses robfig/cron, where the field
 * only goes from 0 to 6.
 */
export function usesSevenForSunday(dayOfWeek: string): boolean {
  return dayOfWeek
    .split(',')
    .flatMap((item) => item.split('/')[0].split('-'))
    .some((day) => /^0*7$/.test(day));
}

/**
 * Get the specs that can run an expression
 */
export function getSupportedSpecs(expression: string): CronSpec[] {
  const { normalized } = normalizeCronExpression(expression);
  if (expandMacro(normalized)) return ['unix', 'k8s', 'jenkins'];

  const fields = normalized.split(/\s+/);
  const canRun = (spec: ScheduleSpec) => {
    try {
      parseSchedule(fields, spec);
      return true;
    } catch {
      return false;
    }
  };
  const isPlain = !/[?LW#H]/i.test(withoutNames(normalized));

  switch (fields.length) {
    case 5:
      return [
        ...(isPlain ? (['unix'] as const) : []),
        ...(isPlain && !usesSevenForSunday(fields[4]) ? (['k8s'] as const) : []),
        ...(canRun('jenkins') ? (['jenkins'] as const) : []),
      ];
    case 6:
      return [
        ...(isPlain ? (['unix-seconds'] as const) : []),
        ...(canRun('quartz') ? (['quartz'] as const) : []),
        // AWS requires ? in one of the day fields
        ...(fields.includes('?') && canRun('aws') ? (['aws'] as const) : []),
      ];
    case 7:
      return canRun('quartz') ? ['quartz'] : [];
    default:
      return [];
  }
}
