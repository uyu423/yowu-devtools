// How the JavaScript is divided into files, and what a page needs of it.
// No Node APIs and no `@/` alias here: vite.config.ts and the tests both load it.
import { SUPPORTED_LOCALES, type LocaleCode } from './src/lib/constants';

/** The part of Rolldown's module information that is used here */
export interface ModuleInfo {
  isEntry: boolean;
  importedIds: readonly string[];
  importers: readonly string[];
  dynamicImporters: readonly string[];
}
type GetModuleInfo = (id: string) => ModuleInfo | null;

const EDITOR_PACKAGES =
  /\/node_modules\/(@codemirror|@lezer|@uiw|@marijn|style-mod|w3c-keyname|crelt)\//;

/** From this number of tools on, a module goes into a file for all of them */
const MIN_TOOLS_FOR_SHARED = 3;

/** Everything that can be reached from `id` by following `next`, with `id` */
function reach(id: string, next: (id: string) => readonly string[]) {
  const found = new Set([id]);
  for (const current of found) next(current).forEach((other) => found.add(other));
  return found;
}

/**
 * For Rolldown's `codeSplitting`. The bundler makes a file for each combination
 * of tools that use a module, which gave more than 20 files for one tool, most
 * of them smaller than 1 kB. So there is one file for the app shell and two for
 * the tools together: the code editor, which not every tool has, and everything
 * else they share. The editor imports the shared file and both import the
 * shell, never the other way round.
 */
export function groupSharedModules(
  id: string,
  { getModuleInfo }: { getModuleInfo: GetModuleInfo }
): string | undefined {
  const users = [...reach(id, (user) => getModuleInfo(user)?.importers ?? [])];
  if (users.some((user) => getModuleInfo(user)?.isEntry)) return 'shell';
  const loadedParts = users.filter(
    (user) => getModuleInfo(user)?.dynamicImporters.length
  );
  if (loadedParts.length < MIN_TOOLS_FOR_SHARED) return undefined;
  const needed = [
    ...reach(id, (user) => getModuleInfo(user)?.importedIds ?? []),
  ];
  return needed.some((module) => EDITOR_PACKAGES.test(module))
    ? 'editor'
    : 'tool-shared';
}

/** The part of Rolldown's output that is used here */
export interface Chunk {
  fileName: string;
  isEntry: boolean;
  /** Files that are loaded together with this one */
  imports: readonly string[];
  moduleIds: readonly string[];
}

/** Files by path inside dist/. Only the shell is needed on every page. */
export interface PageAssets {
  shell: readonly string[];
  tools: Readonly<Record<string, readonly string[]>>;
  locales: Readonly<Record<LocaleCode, readonly string[]>>;
}

/** Throws if a tool or a language is part of the shell. */
export function getPageAssets(
  chunks: readonly Chunk[],
  toolIds: readonly string[]
): PageAssets {
  const withImports = (chunk: Chunk) => [
    ...reach(
      chunk.fileName,
      (name) => chunks.find(({ fileName }) => fileName === name)?.imports ?? []
    ),
  ];
  const shell = withImports(chunks.find(({ isEntry }) => isEntry)!);
  const filesFor = (source: string) => {
    const chunk = chunks.find(({ moduleIds }) =>
      moduleIds.some((id) => id.endsWith(source))
    );
    if (!chunk) throw new Error(`The build has no file with ${source}`);
    if (shell.includes(chunk.fileName)) {
      throw new Error(
        `${source} is part of the first load of every page. Load it with import().`
      );
    }
    return withImports(chunk).filter((file) => !shell.includes(file));
  };
  return {
    shell,
    tools: Object.fromEntries(
      toolIds.map((id) => [id, filesFor(`/src/tools/${id}/index.tsx`)])
    ),
    locales: Object.fromEntries(
      SUPPORTED_LOCALES.map(({ code }) => [code, filesFor(`/src/i18n/${code}.ts`)])
    ) as Record<LocaleCode, string[]>,
  };
}

/** Initial JavaScript of the home page, or of a tool with this ID */
export const getInitialFiles = (
  assets: PageAssets,
  locale: LocaleCode,
  toolId?: string
) => [
  ...new Set([
    ...assets.shell,
    ...assets.locales[locale],
    ...(toolId ? assets.tools[toolId] : []),
  ]),
];

/**
 * Limits for the initial JavaScript of a page in bytes, compressed with gzip.
 * 12 to 14 kB above the largest page when they were set: 163 kB for the home
 * page and 341 kB for a tool (YAML Converter), both in Japanese. New texts and
 * small features fit in. A second language (23 kB or more), the code editor
 * (133 kB) or another large library in the shell does not.
 * If a build fails here, look for a new static import before raising a limit.
 */
export const INITIAL_JS_LIMITS = { home: 175_000, tool: 355_000 };

/** One line per kind of page whose largest page is over the limit */
export function findOverLimit(
  assets: PageAssets,
  gzipSize: (file: string) => number,
  limits = INITIAL_JS_LIMITS
): string[] {
  const largest = (toolIds: readonly (string | undefined)[]) =>
    SUPPORTED_LOCALES.flatMap(({ code }) =>
      toolIds.map((id) => ({
        page: `${id ?? 'home page'} (${code})`,
        size: getInitialFiles(assets, code, id).reduce(
          (sum, file) => sum + gzipSize(file),
          0
        ),
      }))
    ).reduce((a, b) => (b.size > a.size ? b : a));
  return [
    { ...largest([undefined]), limit: limits.home },
    { ...largest(Object.keys(assets.tools)), limit: limits.tool },
  ]
    .filter(({ size, limit }) => size > limit)
    .map(
      ({ page, size, limit }) =>
        `Initial JavaScript of ${page}: ${size} bytes with gzip, limit ${limit}`
    );
}

/** Files that would be missing offline, according to the service worker */
export const findNotPrecached = (
  serviceWorker: string,
  files: readonly string[]
) => files.filter((file) => !serviceWorker.includes(`"${file}"`));
