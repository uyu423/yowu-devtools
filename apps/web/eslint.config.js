import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import { reactRefresh } from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const STORAGES = ['localStorage', 'sessionStorage']
const STORAGE_MESSAGE =
  'It throws if the browser blocks it. Use src/lib/safeStorage.ts.'

export default defineConfig([
  globalIgnores(['dist', 'dev-dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite(),
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
  },
  {
    // These files export the definition of a tool: a change reloads the page
    files: ['src/tools/*/index.tsx'],
    // They still turn the rule off with a comment, which would be reported as
    // unused. Remove a name together with its comment.
    ignores: [
      'hash',
      'jwt-decoder',
      'jwt-encoder',
      'password',
      'properties-yaml',
      'sql',
      'uuid',
    ].map((id) => `src/tools/${id}/index.tsx`),
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/lib/safeStorage.ts', 'src/**/*.test.{ts,tsx}', 'src/test/**'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...STORAGES.map((name) => ({ name, message: STORAGE_MESSAGE })),
      ],
      'no-restricted-properties': [
        'error',
        ...['window', 'globalThis', 'self'].flatMap((object) =>
          STORAGES.map((property) => ({
            object,
            property,
            message: STORAGE_MESSAGE,
          }))
        ),
      ],
    },
  },
])
