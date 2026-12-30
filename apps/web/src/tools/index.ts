import {
  Binary,
  Clock,
  Database,
  Eye,
  FileCode2,
  FileCog,
  FileDiff,
  FileJson,
  Flame,
  GitCompare,
  Globe,
  Hash,
  Image,
  Key,
  KeyRound,
  Link,
  Lock,
  Regex,
  Search,
  Terminal,
  TextCursorInput,
  Timer,
  Video,
} from 'lucide-react';
import type { ToolDefinition } from './types';

const NARROW = 'max-w-3xl mx-auto';
const MEDIUM = 'max-w-5xl mx-auto';
const WIDE = 'max-w-[90rem] mx-auto';

// Part of the first load: only what the sidebar, the command palette and the
// page around a tool need. Never import a tool here other than with import().
export const tools: ToolDefinition[] = [
  {
    id: 'json',
    title: 'JSON Viewer',
    description: 'Pretty print and traverse JSON',
    path: '/json',
    icon: FileJson,
    keywords: [
      'json', 'viewer', 'formatter', 'prettify', 'parse', 'tree', 'beautify',
      '정렬', '포맷', '뷰어', '整形', 'ビューア', '格式化', '查看', 'formatear', 'visor',
    ],
    width: WIDE,
    load: () => import('./json').then((module) => module.jsonTool),
  },
  {
    id: 'url',
    title: 'URL Encoder',
    description: 'Encode/Decode URL strings',
    path: '/url',
    icon: Link,
    keywords: [
      'url', 'encode', 'decode', 'percent', 'uri', 'query', 'parameter',
      '인코딩', '디코딩', 'エンコード', 'デコード', '编码', '解码', 'codificar', 'decodificar',
    ],
    width: MEDIUM,
    load: () => import('./url').then((module) => module.urlTool),
  },
  {
    id: 'base64',
    title: 'Base64 Converter',
    description: 'Base64 Encode/Decode',
    path: '/base64',
    icon: Binary,
    keywords: [
      'base64', 'encode', 'decode', 'base64url', 'urlsafe',
      '인코딩', '디코딩', 'エンコード', 'デコード', '编码', '解码', 'codificar', 'decodificar',
    ],
    width: MEDIUM,
    load: () => import('./base64').then((module) => module.base64Tool),
  },
  {
    id: 'time',
    title: 'Time Converter',
    description: 'Epoch <-> ISO converter',
    path: '/time',
    icon: Clock,
    keywords: [
      'time', 'epoch', 'timestamp', 'iso', 'date', 'convert', 'utc', 'kst',
      '시간', '날짜', '타임스탬프', '日時', 'タイムスタンプ', '时间戳', '日期', 'fecha', 'hora',
    ],
    width: NARROW,
    load: () => import('./time').then((module) => module.timeTool),
  },
  {
    id: 'yaml',
    title: 'YAML Converter',
    description: 'YAML <-> JSON converter',
    path: '/yaml',
    icon: FileCode2,
    keywords: [
      'yaml', 'yml', 'json', 'convert', 'transform', 'parser',
      '변환', '変換', '转换', 'convertir',
    ],
    width: WIDE,
    load: () => import('./yaml').then((module) => module.yamlTool),
  },
  {
    id: 'diff',
    title: 'Text Diff',
    description: 'Compare two texts',
    path: '/diff',
    icon: FileDiff,
    keywords: [
      'diff', 'compare', 'difference', 'text', 'unified', 'side',
      '비교', '차이', '比較', '差分', '比较', '对比', 'comparar', 'diferencia',
    ],
    width: WIDE,
    load: () => import('./diff').then((module) => module.diffTool),
  },
  {
    id: 'cron',
    title: 'Cron Parser',
    description: 'Cron expression explainer',
    path: '/cron',
    icon: Timer,
    keywords: [
      'cron', 'schedule', 'expression', 'parser', 'explain', 'next', 'quartz', 'aws', 'jenkins', 'kubernetes',
      '크론', '스케줄', '예약', 'スケジュール', '定时任务', 'programar', 'horario',
    ],
    width: NARROW,
    load: () => import('./cron').then((module) => module.cronTool),
  },
  {
    id: 'jwt-decoder',
    title: 'JWT Decoder',
    description: 'Decode JSON Web Tokens',
    path: '/jwt-decoder',
    icon: Eye,
    keywords: [
      'jwt', 'token', 'decode', 'json', 'web', 'verify', 'decoder',
      '토큰', '디코딩', '서명', 'トークン', 'デコード', '署名', '令牌', '解码', '签名', 'firma',
    ],
    width: MEDIUM,
    load: () => import('./jwt-decoder').then((module) => module.jwtDecoderTool),
  },
  {
    id: 'jwt-encoder',
    title: 'JWT Encoder',
    description: 'Encode JSON Web Tokens',
    path: '/jwt-encoder',
    icon: Key,
    keywords: [
      'jwt', 'token', 'encode', 'json', 'web', 'encoder', 'sign',
      '토큰', '생성', '서명', 'トークン', '生成', '署名', '令牌', '签名', 'firma',
    ],
    width: MEDIUM,
    load: () => import('./jwt-encoder').then((module) => module.jwtEncoderTool),
  },
  {
    id: 'hash',
    title: 'Hash Generator',
    description: 'Calculate hash values and HMAC signatures',
    path: '/hash',
    icon: Hash,
    keywords: [
      'hash', 'checksum', 'sha256', 'sha512', 'hmac', 'cryptographic hash', 'digest', 'fingerprint', 'file hash',
      '해시', '체크섬', 'ハッシュ', 'チェックサム', '哈希', '散列', '校验和', 'suma de verificación',
    ],
    width: MEDIUM,
    load: () => import('./hash').then((module) => module.hashTool),
  },
  {
    id: 'uuid',
    title: 'UUID Generator',
    description: 'Generate UUID v4, UUID v7, and ULID identifiers',
    path: '/uuid',
    icon: KeyRound,
    keywords: [
      'uuid', 'ulid', 'uuid generator', 'uuid v4', 'uuid v7', 'ulid generator', 'unique identifier', 'guid', 'random id', 'timestamp id',
      '생성', '고유 식별자', '生成', '識別子', '标识符', 'generar', 'identificador',
    ],
    width: MEDIUM,
    load: () => import('./uuid').then((module) => module.uuidTool),
  },
  {
    id: 'password',
    title: 'Password Generator',
    description: 'Generate secure passwords with customizable options',
    path: '/password',
    icon: Lock,
    keywords: [
      'password', 'password generator', 'secure password', 'random password', 'password creator', 'strong password', 'password maker', 'password tool', 'password strength', 'password checker',
      '비밀번호', '패스워드', '암호', 'パスワード', '密码', 'contraseña', 'clave',
    ],
    width: MEDIUM,
    load: () => import('./password').then((module) => module.passwordTool),
  },
  {
    id: 'url-parser',
    title: 'URL Parser',
    description: 'Parse and visualize URL components',
    path: '/url-parser',
    icon: Search,
    keywords: [
      'url parser', 'query string parser', 'url analyzer', 'query params', 'url parameters', 'url decoder', 'url components',
      '쿼리', '파라미터', 'クエリ', 'パラメータ', '查询参数', 'parámetros', 'consulta',
    ],
    width: MEDIUM,
    load: () => import('./url-parser').then((module) => module.urlParserTool),
  },
  {
    id: 'regex',
    title: 'Regex Tester',
    description: 'Test and visualize regular expressions',
    path: '/regex',
    icon: Regex,
    keywords: [
      'regex', 'regular expression', 'pattern matching', 'regexp', 'regex tester', 'pattern test', 'regex validator', 'regex debugger',
      '정규식', '정규표현식', '正規表現', '正则表达式', 'expresión regular',
    ],
    width: WIDE,
    load: () => import('./regex').then((module) => module.regexTool),
  },
  {
    id: 'string-length',
    title: 'String Length',
    description: 'Count characters, words, lines, and bytes',
    path: '/string-length',
    icon: TextCursorInput,
    keywords: [
      'string', 'length', 'count', 'character', 'word', 'line', 'byte', 'text', 'counter',
      '글자수', '글자 수', '단어', '바이트', '文字数', '单词', '字数', '字节', 'caracteres', 'palabras', 'contar',
    ],
    width: MEDIUM,
    load: () =>
      import('./string-length').then((module) => module.stringLengthTool),
  },
  {
    id: 'api-tester',
    title: 'API Tester',
    description: 'Test REST APIs with request builder and CORS bypass',
    path: '/api-tester',
    icon: Globe,
    i18nKey: 'apiTester',
    keywords: [
      'api', 'rest', 'http', 'request', 'postman', 'fetch', 'curl', 'cors',
      '요청', '테스트', 'リクエスト', 'テスト', '请求', '接口', 'solicitud', 'probar',
    ],
    width: WIDE,
    load: () => import('./api-tester').then((module) => module.apiTesterTool),
  },
  {
    id: 'curl-parser',
    title: 'cURL Parser',
    description: 'Parse and visualize cURL commands',
    path: '/curl',
    icon: Terminal,
    i18nKey: 'curl',
    keywords: [
      'curl', 'command', 'http', 'headers',
      '명령어', 'コマンド', '命令', 'comando',
    ],
    width: MEDIUM,
    load: () => import('./curl-parser').then((module) => module.curlParserTool),
  },
  {
    id: 'api-diff',
    title: 'API Response Diff',
    description: 'Compare API responses from two domains',
    path: '/api-diff',
    icon: GitCompare,
    i18nKey: 'apiDiff',
    keywords: [
      'api', 'diff', 'compare', 'response', 'json', 'endpoint', 'request', 'test',
      '응답', '비교', 'レスポンス', '比較', '响应', '比较', 'comparar', 'respuesta',
    ],
    width: WIDE,
    load: () => import('./api-diff').then((module) => module.apiDiffTool),
  },
  {
    id: 'image-studio',
    title: 'Image Studio',
    description: 'Crop, resize, rotate, and convert images',
    path: '/image-studio',
    icon: Image,
    keywords: [
      'image', 'photo', 'crop', 'resize', 'rotate', 'flip', 'convert', 'png', 'jpeg', 'webp', 'editor', 'compress',
      '이미지', '사진', '자르기', '압축', '画像', '写真', '图片', '图像', '裁剪', '压缩', 'imagen', 'foto', 'recortar',
    ],
    width: '',
    load: () =>
      import('./image-studio').then((module) => module.imageStudioTool),
  },
  {
    id: 'video-studio',
    title: 'Video Studio',
    description: 'Trim, cut, crop, resize, and convert videos',
    path: '/video-studio',
    icon: Video,
    keywords: [
      'video', 'trim', 'cut', 'crop', 'resize', 'convert', 'mp4', 'webm', 'editor', 'thumbnail', 'ffmpeg', 'compress',
      '비디오', '동영상', '영상', '자르기', '動画', 'ビデオ', '视频', '剪辑', 'recortar',
    ],
    beta: true,
    width: '',
    load: () =>
      import('./video-studio').then((module) => module.videoStudioTool),
  },
  {
    id: 'api-burst-test',
    title: 'API Burst Test',
    description: 'HTTP load testing with latency distribution and RPS metrics',
    path: '/api-burst-test',
    icon: Flame,
    i18nKey: 'apiBurstTest',
    keywords: [
      'api', 'load', 'test', 'performance', 'benchmark', 'stress', 'burst', 'hey', 'http',
      '부하', '성능', '負荷', '性能', '负载', '压力测试', 'carga', 'rendimiento',
    ],
    beta: true,
    width: WIDE,
    load: () =>
      import('./api-burst-test').then((module) => module.apiBurstTestTool),
  },
  {
    id: 'sql',
    title: 'SQL Formatter',
    description: 'Format SQL and restore it from MyBatis and JPA logs',
    path: '/sql',
    icon: Database,
    keywords: [
      'sql', 'formatter', 'beautify', 'minify', 'mybatis', 'ibatis', 'hibernate', 'jpa', 'p6spy', 'log','preparing', 'parameters', 'query', 'mysql', 'mariadb', 'postgresql', 'oracle', 'plsql', 'mssql', 'sqlite',
      '쿼리', '정렬', '마이바티스', 'クエリ', '整形', '查询', '格式化', 'consulta', 'formatear',
    ],
    width: WIDE,
    load: () => import('./sql').then((module) => module.sqlTool),
  },
  {
    id: 'properties-yaml',
    title: 'Properties to YAML',
    description: 'Convert .properties and YAML for Spring Boot',
    path: '/properties-yaml',
    icon: FileCog,
    keywords: [
      'properties', 'yaml', 'yml', 'spring', 'spring boot', 'application.properties', 'application.yml', 'java', 'config', 'convert', 'unicode', 'native2ascii',
      '스프링', '설정', '변환', '設定', '変換', '配置', '转换', 'configuración', 'convertir',
    ],
    width: WIDE,
    load: () =>
      import('./properties-yaml').then((module) => module.propertiesYamlTool),
  },
];

export const getToolById = (id: string) => tools.find((t) => t.id === id);
export const getToolByPath = (path: string) =>
  tools.find((t) => t.path === path);

/**
 * Get the i18n key for a tool.
 * If i18nKey is explicitly defined, use that; otherwise convert id to camelCase.
 * @param tool - The tool definition or tool id string
 * @returns The i18n key (e.g., 'jwtDecoder' for tool.jwtDecoder.*)
 */
export const getToolI18nKey = (tool: ToolDefinition | string): string => {
  if (typeof tool === 'string') {
    const foundTool = getToolById(tool);
    if (foundTool?.i18nKey) return foundTool.i18nKey;
    // Convert kebab-case to camelCase (e.g., 'jwt-decoder' → 'jwtDecoder')
    return tool.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  }
  if (tool.i18nKey) return tool.i18nKey;
  return tool.id.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
};
