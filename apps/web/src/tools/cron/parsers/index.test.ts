import { describe, expect, it } from 'vitest';
import type { CronSpec } from '../types';
import {
  checkJenkinsWarnings,
  detectCronSpec,
  expandMacro,
  getFieldOrder,
  getSupportedSpecs,
  isTokenSupported,
  normalizeCronExpression,
  parseCronExpression,
  parseField,
  toAwsFormat,
  validateDomDowConstraints,
} from '.';

describe('normalizeCronExpression', () => {
  it.each([
    ['  0 0 * * *  ', '0 0 * * *', false, false],
    ['cron(0 12 * * ? *)', '0 12 * * ? *', true, false],
    ['CRON( 0 12 * * ? * )', '0 12 * * ? *', true, false],
    ["cron('H 4 * * *')", 'H 4 * * *', true, true],
    ['cron("H 4 * * *")', 'H 4 * * *', true, true],
    ['"0 0 * * *"', '0 0 * * *', false, false],
  ])('unwraps %j', (input, normalized, isAwsWrapper, isJenkinsPipeline) => {
    expect(normalizeCronExpression(input)).toEqual({
      normalized,
      isAwsWrapper,
      isJenkinsPipeline,
    });
  });
});

describe('detectCronSpec', () => {
  it.each<[string, CronSpec]>([
    ['*/5 * * * *', 'unix'],
    ['30 */5 * * * *', 'unix-seconds'],
    ['0 0 12 ? * MON-FRI', 'quartz'],
    ['0 0 12 L * *', 'quartz'],
    ['0 0 12 ? * FRI#2', 'quartz'],
    ['0 0 12 1 1 * 2030', 'quartz'],
    ['cron(0 12 * * ? *)', 'aws'],
    ['@daily', 'k8s'],
    ['@HOURLY', 'k8s'],
    ['H H * * *', 'jenkins'],
    ['H(0-29)/10 * * * *', 'jenkins'],
    ['@unknown', 'unix'],
  ])('recognises %j as %s', (expression, spec) => {
    expect(detectCronSpec(expression)).toBe(spec);
  });
});

describe('getFieldOrder', () => {
  it('names the fields of each dialect', () => {
    expect(getFieldOrder('unix', 5)).toEqual([
      'minutes',
      'hours',
      'dayOfMonth',
      'month',
      'dayOfWeek',
    ]);
    expect(getFieldOrder('aws', 6).at(-1)).toBe('year');
    expect(getFieldOrder('aws', 6)[0]).toBe('minutes');
    expect(getFieldOrder('quartz', 6)).not.toContain('year');
    expect(getFieldOrder('quartz', 7).at(-1)).toBe('year');
  });

  it('uses the field count when the dialect is not known', () => {
    expect(getFieldOrder('auto', 5)[0]).toBe('minutes');
    expect(getFieldOrder('auto', 6)).toHaveLength(6);
    expect(getFieldOrder('auto', 6)[0]).toBe('seconds');
    expect(getFieldOrder('auto', 7).at(-1)).toBe('year');
    expect(getFieldOrder('auto', 3)).toEqual(['minutes', 'hours', 'dayOfMonth']);
  });
});

describe('parseField', () => {
  it.each([
    ['*', 'minutes', 'every'],
    ['?', 'dayOfMonth', 'no specific value'],
    ['*/15', 'minutes', 'every 15'],
    ['1,15,30', 'minutes', '1, 15, 30'],
    ['9-17', 'hours', '9 through 17'],
    ['L', 'dayOfMonth', 'last day of month'],
    ['L', 'dayOfWeek', 'last day of week'],
    ['15W', 'dayOfMonth', 'nearest weekday to 15'],
    ['6#4', 'dayOfWeek', '4th occurrence of day 6'],
    ['H', 'minutes', 'hash-distributed value'],
    ['30', 'minutes', '30'],
  ] as const)('describes %j in the %s field', (value, type, description) => {
    expect(parseField(value, type, 'quartz', 0).description).toBe(description);
  });

  it('lists the special tokens and the position of the field', () => {
    const field = parseField('LW', 'dayOfMonth', 'quartz', 7);
    expect(field.hasSpecialTokens).toBe(true);
    expect(field.specialTokens.map((token) => token.symbol)).toEqual(['L', 'W']);
    expect([field.startPos, field.endPos]).toEqual([7, 9]);
    expect(parseField('5', 'hours', 'unix', 0).hasSpecialTokens).toBe(false);
  });
});

describe('day-of-month and day-of-week rules', () => {
  const warnings = (dom: string, dow: string, spec: CronSpec) =>
    validateDomDowConstraints(
      [
        parseField(dom, 'dayOfMonth', spec, 0),
        parseField(dow, 'dayOfWeek', spec, 0),
      ],
      spec
    ).map((warning) => warning.type);

  it.each<[string, string, CronSpec, string[]]>([
    ['13', '5', 'unix', ['dom-dow-or']],
    ['13', '*', 'unix', []],
    ['*', '5', 'k8s', []],
    ['1', 'MON', 'quartz', ['dom-dow-exclusive']],
    ['?', 'MON', 'quartz', []],
    ['1', '?', 'quartz', []],
    ['*', '*', 'aws', ['dom-dow-exclusive']],
    ['*', '?', 'aws', []],
  ])('checks %s and %s for %s', (dom, dow, spec, expected) => {
    expect(warnings(dom, dow, spec)).toEqual(expected);
  });

  it('has nothing to check when a field is missing', () => {
    expect(validateDomDowConstraints([], 'unix')).toEqual([]);
  });
});

describe('checkJenkinsWarnings', () => {
  it('warns about short hashed day intervals in Jenkins only', () => {
    expect(checkJenkinsWarnings('0 0 H/3 * *', 'jenkins')).toMatchObject([
      { type: 'jenkins-hash' },
    ]);
    expect(checkJenkinsWarnings('0 0 1 * *', 'jenkins')).toEqual([]);
    expect(checkJenkinsWarnings('H/15 * * * *', 'jenkins')).toEqual([]);
    expect(checkJenkinsWarnings('0 0 H/3 * *', 'unix')).toEqual([]);
  });
});

describe('toAwsFormat', () => {
  it('wraps AWS expressions and adds a missing year', () => {
    expect(toAwsFormat('0 12 * * ? 2030', 'aws')).toBe('cron(0 12 * * ? 2030)');
    expect(toAwsFormat('0 12 * * ?', 'aws')).toBe('cron(0 12 * * ? *)');
    expect(toAwsFormat('0 12 * * *', 'unix')).toBeUndefined();
  });
});

describe('expandMacro', () => {
  // Kubernetes documentation, "Schedule syntax"
  it.each([
    ['@yearly', '0 0 1 1 *'],
    ['@annually', '0 0 1 1 *'],
    ['@monthly', '0 0 1 * *'],
    ['@weekly', '0 0 * * 0'],
    ['@daily', '0 0 * * *'],
    ['@midnight', '0 0 * * *'],
    [' @Hourly ', '0 * * * *'],
  ])('expands %j', (macro, expression) => {
    expect(expandMacro(macro)).toBe(expression);
  });

  it('returns null for anything else', () => {
    expect(expandMacro('@reboot')).toBeNull();
    expect(expandMacro('0 0 * * *')).toBeNull();
  });
});

describe('parseCronExpression', () => {
  it('names each field and its position in a UNIX expression', () => {
    const result = parseCronExpression('*/5 9-17 * * 1');
    expect(result).toMatchObject({
      success: true,
      detectedSpec: 'unix',
      normalized: '*/5 9-17 * * 1',
      warnings: [],
    });
    expect(
      result.fields.map((f) => [f.type, f.raw, f.startPos, f.endPos])
    ).toEqual([
      ['minutes', '*/5', 0, 3],
      ['hours', '9-17', 4, 8],
      ['dayOfMonth', '*', 9, 10],
      ['month', '*', 11, 12],
      ['dayOfWeek', '1', 13, 14],
    ]);
  });

  it('reads the wrapper of an AWS schedule', () => {
    const result = parseCronExpression('cron(15 10 ? * MON-FRI 2030)');
    expect(result).toMatchObject({
      success: true,
      detectedSpec: 'aws',
      awsFormat: 'cron(15 10 ? * MON-FRI 2030)',
    });
    expect(result.fields.map((f) => f.type)).toEqual([
      'minutes',
      'hours',
      'dayOfMonth',
      'month',
      'dayOfWeek',
      'year',
    ]);
  });

  it('expands a Kubernetes macro', () => {
    expect(parseCronExpression('@weekly')).toMatchObject({
      success: true,
      detectedSpec: 'k8s',
      normalized: '0 0 * * 0',
    });
  });

  it.each<[string, CronSpec, string]>([
    ['* * * *', 'auto', 'Expected 5 fields for UNIX/Vixie, but got 4.'],
    ['* * * * *', 'quartz', 'Expected 6-7 fields for Quartz, but got 5.'],
    ['* * * * *', 'aws', 'Expected 6 fields for AWS EventBridge, but got 5.'],
    ['0 * * * * *', 'k8s', 'Expected 5 fields for Kubernetes, but got 6.'],
  ])('rejects %j as %s', (expression, spec, error) => {
    expect(parseCronExpression(expression, spec)).toMatchObject({
      success: false,
      fields: [],
      error,
    });
  });

  it('returns an error instead of throwing for a value that is not text', () => {
    const broken = undefined as unknown as string;
    expect(parseCronExpression(broken)).toMatchObject({
      success: false,
      detectedSpec: 'unix',
    });
    expect(parseCronExpression(broken, 'aws')).toMatchObject({
      success: false,
      detectedSpec: 'aws',
      error: expect.any(String),
    });
  });
});

describe('dialect support', () => {
  it('knows which dialects accept a token', () => {
    expect(isTokenSupported('?', 'quartz')).toBe(true);
    expect(isTokenSupported('L', 'aws')).toBe(true);
    expect(isTokenSupported('H', 'jenkins')).toBe(true);
    expect(isTokenSupported('H', 'unix')).toBe(false);
    expect(isTokenSupported('%', 'unix')).toBe(false);
  });

  it('lists the dialects that can run an expression', () => {
    expect(getSupportedSpecs('0 0 * * *')).toContain('unix');
    expect(getSupportedSpecs('H H * * *')).toEqual(['jenkins']);
    expect(getSupportedSpecs('0 0 12 ? * MON')).toContain('quartz');
    expect(getSupportedSpecs('0 0 12 ? * MON')).not.toContain('unix');
    expect(getSupportedSpecs('0 0 12 * * *')).toEqual(
      expect.arrayContaining(['unix-seconds', 'quartz'])
    );
    expect(getSupportedSpecs('@daily')).toContain('k8s');
  });
});

describe('letters inside month and weekday names', () => {
  it.each([
    ['WED', 'dayOfWeek', 'WED'],
    ['THU', 'dayOfWeek', 'THU'],
    ['JUL', 'month', 'JUL'],
    ['MAR,wed', 'dayOfWeek', 'MAR, wed'],
  ] as const)('does not read %s as a special token', (value, type, description) => {
    const field = parseField(value, type, 'quartz', 0);
    expect(field.specialTokens).toEqual([]);
    expect(field.hasSpecialTokens).toBe(false);
    expect(field.description).toBe(description);
  });

  it.each<[string, CronSpec]>([
    ['0 0 * JUL WED', 'unix'],
    ['0 0 * MAR THU', 'unix'],
    ['0 0 12 * JUL WED', 'unix-seconds'],
    ['0 0 12 15W * *', 'quartz'],
    ['0 0 12 * * 6L', 'quartz'],
    ['0 0 12 * * FRIL', 'quartz'],
    ['0 12 * * ? *', 'aws'],
    ['15 10 ? * MON-FRI 2030', 'aws'],
  ])('recognises %j as %s', (expression, spec) => {
    expect(detectCronSpec(expression)).toBe(spec);
  });
});

describe('descriptions of special values', () => {
  it.each([
    ['2#1', 'dayOfWeek', '1st occurrence of day 2'],
    ['2#2', 'dayOfWeek', '2nd occurrence of day 2'],
    ['WED#3', 'dayOfWeek', '3rd occurrence of day WED'],
    ['2#5', 'dayOfWeek', '5th occurrence of day 2'],
    ['6L', 'dayOfWeek', 'last occurrence of day 6'],
    ['LW', 'dayOfMonth', 'last weekday of month'],
    ['L-3', 'dayOfMonth', '3 days before the last day of month'],
    ['H(0-29)/10', 'minutes', 'hash-distributed value'],
  ] as const)('describes %s', (value, type, description) => {
    expect(parseField(value, type, 'quartz', 0).description).toBe(description);
  });
});

describe('Jenkins day interval note', () => {
  it.each([
    ['H * * * *', 0],
    ['H H * * *', 0],
    ['H/3 * * * *', 0],
    ['H H H * *', 0],
    ['H H H/3 * *', 1],
    ['H H H(1-28)/2 * *', 1],
    ['H H H/4 * *', 0],
    ['0 0 * * THU', 0],
  ])('gives %s %i notes', (expression, count) => {
    expect(checkJenkinsWarnings(expression, 'jenkins')).toHaveLength(count);
  });
});

describe('dialects that can run an expression', () => {
  it.each<[string, CronSpec[]]>([
    ['0 0 * * 4', ['unix', 'k8s', 'jenkins']],
    // The Jenkins grammar has no names
    ['0 0 * * THU', ['unix', 'k8s']],
    ['0 0 * * WED', ['unix', 'k8s']],
    ['0 12 * * ? *', ['aws']],
    ['cron(0 10 ? * 6L 2030)', ['aws']],
    ['0 0 12 ? * THU', ['quartz']],
    ['0 0 12 15W * ?', ['quartz']],
    ['0 0 12 * * ? 2030', ['quartz']],
    ['0 0 12 * JUL WED', ['unix-seconds', 'quartz']],
    ['0 0 L * *', []],
    ['* * * *', []],
  ])('lists them for %j', (expression, specs) => {
    expect(getSupportedSpecs(expression)).toEqual(specs);
  });
});

describe('AWS form of a Quartz schedule', () => {
  it.each([
    ['0 0 12 * * ?', 'cron(0 12 * * ? *)'],
    ['0 15 10 ? * MON-FRI 2030', 'cron(15 10 ? * MON-FRI 2030)'],
    ['0 0 12 * * *', 'cron(0 12 * * ? *)'],
    ['0 0 12 1 * *', 'cron(0 12 1 * ? *)'],
    ['0 0 12 * * MON', 'cron(0 12 ? * MON *)'],
  ])('converts %s', (quartz, aws) => {
    expect(toAwsFormat(quartz, 'quartz')).toBe(aws);
  });

  it.each([
    ['seconds AWS does not have', '30 0 12 * * ?'],
    ['several runs a minute', '* * * * * ?'],
    ['two day fields', '0 0 12 1 * MON'],
    ['an offset from the last day', '0 0 12 L-3 * ?'],
  ])('has none for %s', (_name, quartz) => {
    expect(toAwsFormat(quartz, 'quartz')).toBeUndefined();
  });
});

describe('Jenkins macros', () => {
  // jenkinsci/jenkins, CrontabParser.g4
  it.each([
    ['@yearly', 'H H H H *'],
    ['@annually', 'H H H H *'],
    ['@monthly', 'H H H * *'],
    ['@weekly', 'H H * * H'],
    ['@daily', 'H H * * *'],
    ['@midnight', 'H H(0-2) * * *'],
    ['@hourly', 'H * * * *'],
  ])('expands %s', (macro, expression) => {
    expect(expandMacro(macro, 'jenkins')).toBe(expression);
  });
});
