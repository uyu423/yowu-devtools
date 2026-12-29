import { describe, expect, it } from 'vitest';
import { convert, type Conversion } from './convert';

const run = (
  direction: Conversion['direction'],
  source: string,
  options: Partial<Conversion> = {}
) => convert({ source, direction, indent: 2, asciiOnly: false, ...options });
const toYaml = (source: string) => run('properties2yaml', source).output;
const toProperties = (source: string) => run('yaml2properties', source).output;
const warningsOf = (direction: Conversion['direction'], source: string) =>
  run(direction, source).warnings.map(({ code, line, key }) => [code, line, key]);

describe('properties to YAML', () => {
  it('builds maps, lists and lists of maps', () => {
    const source = [
      '# port',
      'server.port=8080',
      '# hosts',
      'hosts[0]=a',
      'hosts[1]=b',
      '# first',
      'users[0].name=kim',
      'users[0].roles[0]=x',
      'users[1].name=lee',
      '#end',
    ].join('\n');
    expect(toYaml(source)).toBe(
      [
        'server:',
        '  # port',
        '  port: 8080',
        'hosts:',
        '  # hosts',
        '  - a',
        '  - b',
        'users:',
        '  # first',
        '  - name: kim',
        '    roles:',
        '      - x',
        '  - name: lee',
        '#end',
        '',
      ].join('\n')
    );
    expect(run('properties2yaml', 'a.b[0].c=1\na.b[0].d=2', { indent: 4 }).output).toBe(
      'a:\n    b:\n        - c: 1\n          d: 2\n'
    );
  });

  it('keeps list items in the order of their index', () => {
    expect(toYaml('a[1]=z\na[0]=x')).toBe('a:\n  - x\n  - z\n');
    expect(toYaml('a[0][0]=x\na[0][1]=z')).toBe('a:\n  - - x\n    - z\n');
  });

  it('keeps names that YAML cannot nest', () => {
    expect(toYaml('m[a.b]=1\nm[c]=2')).toBe('m:\n  "[a.b]": 1\n  "[c]": 2\n');
    expect(toYaml('a..b=1\n.c=2\n[0]=3\n1=4')).toBe(
      'a..b: 1\n.c: 2\n"[0]": 3\n"1": 4\n'
    );
  });

  it('writes a value next to its children', () => {
    const source = 'x.a=1\nx.a.b=2\nx.a.c.d=3\nw[0]=1\nw[0].z=2';
    expect(toYaml(source)).toBe(
      'x:\n  a: 1\n  a.b: 2\n  a.c:\n    d: 3\nw:\n  "[0]": 1\n  "[0].z": 2\n'
    );
    expect(warningsOf('properties2yaml', source)).toEqual([
      ['valueAndParent', 2, 'x.a'],
      ['valueAndParent', 5, 'w[0]'],
    ]);
  });

  it('keeps the indexes of a list with gaps', () => {
    expect(toYaml('a[0]=x\na[2]=z')).toBe('a:\n  "[0]": x\n  "[2]": z\n');
    expect(warningsOf('properties2yaml', 'a[0]=x\na[2]=y')).toEqual([
      ['listGap', 1, 'a'],
    ]);
    expect(warningsOf('properties2yaml', 'a[0]=x\na.b=y')).toEqual([
      ['mixedList', 1, 'a'],
    ]);
  });

  it('quotes values that YAML would read in another way', () => {
    expect(
      toYaml('a=0123\nb=yes\nc=12:30:45\nd=\ne=1.10\nf=true\ng=2026-01-02\nh=null')
    ).toBe(
      'a: "0123"\nb: "yes"\nc: "12:30:45"\nd: ""\ne: "1.10"\nf: true\ng: "2026-01-02"\nh: "null"\n'
    );
  });

  it('converts documents and comments without properties', () => {
    expect(toYaml('a=1\n#---\nb=2')).toBe('a: 1\n---\nb: 2\n');
    expect(toYaml('# only')).toBe('# only\n');
    expect(toYaml('')).toBe('');
  });

  it('writes very long keys', () => {
    const key = 'k'.repeat(1100);
    expect(toYaml(`a.${key}=1`)).toBe(`a:\n  ? ${key}\n  : 1\n`);
    expect(toProperties(toYaml(`a.${key}=1`))).toBe(`a.${key}=1\n`);
  });

  it('reports a wrong escape', () => {
    expect(run('properties2yaml', 'a=1\nb=\\u00g0')).toEqual({
      output: '',
      warnings: [],
      problem: { code: 'badUnicode', line: 2, detail: '\\u00g0' },
    });
  });
});

describe('YAML to properties', () => {
  it('joins keys as Spring does', () => {
    const source = [
      'a:',
      '  b: 1',
      '  "[c.d]": 2',
      '  e.f: 3',
      'list: [x, {y: 1, z: [2]}]',
      '"key with space": v',
    ].join('\n');
    expect(toProperties(source)).toBe(
      'a.b=1\na[c.d]=2\na.e.f=3\nlist[0]=x\nlist[1].y=1\nlist[1].z[0]=2\nkey\\ with\\ space=v\n'
    );
  });

  it('shows how Spring reads values without quotes', () => {
    const source = [
      'a: 0123',
      'b: yes',
      'c: 12:30:45',
      'd: 1e3',
      'e: 2026-01-02',
      'f: "0123"',
      'g: !!str 0123',
      "h: 'yes'",
      'i: 0x1F',
      'j:',
      'k: ~',
      'l: 089',
    ].join('\n');
    const { output, warnings } = run('yaml2properties', source);
    expect(output).toBe(
      'a=83\nb=true\nc=45045\nd=1000.0\ne=2026-01-02\nf=0123\ng=0123\nh=yes\ni=31\nj=\nk=\nl=089\n'
    );
    expect(
      warnings.map(({ code, key, value, read, other }) => [
        code, key, value, read, other,
      ])
    ).toEqual([
      ['versionsDiffer', 'a', '0123', '83', '123'],
      ['versionsDiffer', 'b', 'yes', 'true', 'yes'],
      ['versionsDiffer', 'c', '12:30:45', '45045', '12:30:45'],
      ['valueChanged', 'd', '1e3', '1000.0', undefined],
      ['date', 'e', '2026-01-02', '2026-01-02', undefined],
      ['valueChanged', 'i', '0x1F', '31', undefined],
      ['valueChanged', 'k', '~', '', undefined],
      ['versionsDiffer', 'l', '089', '089', '89'],
    ]);
  });

  it('reads tags', () => {
    expect(toProperties('a: !!int "0x10"\nb: !!float 1\nc: ! yes\nd: !!map {e: 1}')).toBe(
      'a=16\nb=1.0\nc=yes\nd.e=1\n'
    );
    // Double.valueOf() of Java reads the text, so 010 is not octal here
    expect(
      toProperties('a: !!float 3\nb: !!float 010\nc: !!float -1_0\nd: !!float 1e3\ne: !!float 1:30')
    ).toBe('a=3.0\nb=10.0\nc=-10.0\nd=1000.0\ne=90.0\n');
    for (const source of ['a: !x 1', 'a: !!int x', 'a: !!set {b}', 'a: !!float 0x10', 'a: !!float x']) {
      expect(run('yaml2properties', source).problem?.code, source).toBe('badTag');
    }
  });

  it('renames keys that are not text', () => {
    expect(toProperties('a:\n  1: x\n  on: y')).toBe('a[1]=x\na[true]=y\n');
    expect(warningsOf('yaml2properties', 'a:\n  1: x\n  on: y')).toEqual([
      ['keyRead', 2, '1'],
      ['mixedList', 2, 'a'],
      ['keyRead', 3, 'on'],
    ]);
    for (const source of ['? [a]\n: 1', '~: 1', ': 1']) {
      expect(run('yaml2properties', source).problem?.code, source).toBe('badKey');
    }
  });

  it('expands anchors and merge keys', () => {
    const source = [
      'base: &b',
      '  x: 1',
      '  y: 2',
      'copy: *b',
      'both:',
      '  y: 3',
      '  <<: *b',
      'list:',
      '  <<: [*b, {z: 4, x: 5}]',
    ].join('\n');
    expect(toProperties(source)).toBe(
      'base.x=1\nbase.y=2\ncopy.x=1\ncopy.y=2\nboth.x=1\nboth.y=3\nlist.x=1\nlist.y=2\nlist.z=4\n'
    );
    expect(warningsOf('yaml2properties', source)).toEqual([
      ['aliasExpanded', 4, 'copy'],
      ['mergeExpanded', 7, undefined],
      ['mergeExpanded', 9, undefined],
    ]);
    expect(toProperties('a: &x 1\nb: &x 2\nc: *x\n*x : 3')).toBe(
      'a=1\nb=2\nc=2\n[2]=3\n'
    );
  });

  it('refuses aliases without an end or a target', () => {
    for (const source of ['a: *x', 'a: &x\n  b: *x', 'a: &x\n  <<: *x', '<<: 1']) {
      expect(run('yaml2properties', source).problem?.code, source).toBe('badAlias');
    }
    const bomb = ['a0: &a0 [x, x]'];
    for (let i = 1; i < 30; i++) bomb.push(`a${i}: &a${i} [*a${i - 1}, *a${i - 1}]`);
    expect(run('yaml2properties', bomb.join('\n')).problem?.code).toBe('tooLarge');
    const merges = ['a0: &a0 {x: 1}'];
    for (let i = 1; i < 30; i++) {
      merges.push(`a${i}: &a${i} {<<: [*a${i - 1}, *a${i - 1}]}`);
    }
    expect(run('yaml2properties', merges.join('\n')).problem?.code).toBe('tooLarge');
  });

  it('warns about what properties cannot express', () => {
    const source = 'a: []\nb: {}\nc: 1\nc: 2\nd: 1\nd.e: 2\nf.g: 1\nf: {g: 2}';
    expect(toProperties(source)).toBe('a=\nb=\nc=2\nd=1\nd.e=2\nf.g=2\n');
    expect(warningsOf('yaml2properties', source)).toEqual([
      ['emptyList', 1, 'a'],
      ['emptyMap', 2, 'b'],
      ['duplicateKey', 4, 'c'],
      ['valueAndParent', 6, 'd'],
      ['repeatedName', 8, 'f.g'],
    ]);
    // Maps without a key in other places
    expect(toProperties('a: [{}, 1]\nb: {<<: {}}\nc: &x {}\nd: *x')).toBe(
      'a[0]=\na[1]=1\nb=\nc=\nd=\n'
    );
  });

  it('tells keys that Spring Boot refuses from names that it overwrites', () => {
    const codes = (source: string) =>
      run('yaml2properties', source)
        .warnings.filter(({ code }) => code !== 'keyRead')
        .map(({ code, line, key }) => [code, line, key]);
    expect(codes('true: 1\nyes: 2')).toEqual([['duplicateKey', 2, '[true]']]);
    expect(toProperties('true: 1\nyes: 2')).toBe('[true]=2\n');
    expect(codes('a: {0: 1, 0x0: 2}')).toEqual([['duplicateKey', 1, '[0]']]);
    expect(codes('1: 1\n"1": 2')).toEqual([]);
    expect(codes('1: 1\n"[1]": 2')).toEqual([['repeatedName', 2, '[1]']]);
    expect(warningsOf('properties2yaml', 'a=1\na=2')).toEqual([
      ['repeatedName', 2, 'a'],
    ]);
  });

  it('warns once about letters that a .properties file cannot have', () => {
    const yaml = '# 주석\na: 1\nb: ~\nc: é\n한: 1';
    expect(warningsOf('yaml2properties', yaml)).toEqual([
      ['outputNotAscii', 4, undefined],
      ['valueChanged', 3, 'b'],
    ]);
    const escaped = run('yaml2properties', yaml, { asciiOnly: true });
    expect(escaped.output).toBe('# 주석\na=1\nb=\nc=\\u00E9\n\\uD55C=1\n');
    expect(escaped.warnings.map(({ code }) => code)).toEqual(['valueChanged']);

    expect(warningsOf('properties2yaml', '# 주석\na=\\u00e9\nb=é\nb=한')).toEqual([
      ['inputNotAscii', 3, undefined],
      ['repeatedName', 4, 'b'],
    ]);
  });

  it('keeps comments with their key', () => {
    const source = [
      '# top',
      'a: # parent',
      '  b: 1 # same line',
      '  # text: "# no comment"',
      '  c: "# no comment"',
      '  d: |',
      '    # text',
      '  e: x',
      '# end',
      '---',
      'f: 1',
    ].join('\n');
    expect(toProperties(source)).toBe(
      [
        '# top',
        '# parent',
        '# same line',
        'a.b=1',
        '# text: "# no comment"',
        'a.c=# no comment',
        'a.d=# text\\n',
        'a.e=x',
        '! end',
        '#---',
        'f=1',
        '',
      ].join('\n')
    );
  });

  it('writes multiple documents and only ASCII on request', () => {
    expect(toProperties('a: 1\n---\n---\na: 2\n...\n')).toBe('a=1\n#---\na=2\n');
    expect(
      run('yaml2properties', '# é\na: 한', { asciiOnly: true }).output
    ).toBe('# é\na=\\uD55C\n');
    expect(toProperties('# only')).toBe('# only\n');
    expect(toProperties('')).toBe('');
    expect(toProperties('{}')).toBe('');
  });

  it('reports errors with their line', () => {
    expect(run('yaml2properties', 'a: 1\nb: [1').problem).toMatchObject({
      code: 'yamlSyntax',
      line: 2,
    });
    expect(run('yaml2properties', '\n- a').problem).toMatchObject({
      code: 'rootNotMap',
      line: 2,
    });
    expect(run('yaml2properties', 'text').problem?.code).toBe('rootNotMap');
  });
});

// https://docs.spring.io/spring-boot/reference/features/external-config.html
describe('examples of the Spring Boot documentation', () => {
  it.each([
    [
      'environments:\n  dev:\n    url: https://dev.example.com\n    name: Developer Setup\n',
      'environments.dev.url=https://dev.example.com\nenvironments.dev.name=Developer Setup\n',
    ],
    [
      'my:\n  servers:\n    - dev.example.com\n    - another.example.com\n',
      'my.servers[0]=dev.example.com\nmy.servers[1]=another.example.com\n',
    ],
    [
      'my:\n  map:\n    "[/key1]": value1\n    "[/key2]": value2\n    /key3: value3\n',
      'my.map[/key1]=value1\nmy.map[/key2]=value2\nmy.map./key3=value3\n',
    ],
  ])('converts %j in both directions', (yaml, properties) => {
    expect(toProperties(yaml)).toBe(properties);
    expect(toYaml(properties)).toBe(yaml);
  });
});
