import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import { reactRefresh } from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'
import design from './eslint-rules/design.js'
import { EXCEPTIONS } from './eslint-rules/exceptions.js'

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
  {
    // The design system, also for class names kept in .ts files
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/i18n/**'],
    plugins: { design },
    rules: {
      'design/no-palette-class': 'error',
      'design/no-hex-color': 'error',
      'design/no-small-text': 'error',
      'design/no-static-click': 'error',
    },
  },
  {
    // Shared components are where buttons and overlays are built
    files: ['src/**/*.{ts,tsx}'],
    ignores: [
      'src/**/*.test.{ts,tsx}',
      'src/test/**',
      'src/i18n/**',
      'src/components/**',
    ],
    plugins: { design },
    rules: {
      'design/no-raw-element': 'error',
      'design/no-fixed-overlay': 'error',
    },
  },
  {
    // Texts for users. The page with the components is for development only.
    files: ['src/**/*.tsx'],
    ignores: ['src/**/*.test.tsx', 'src/test/**', 'src/components/dev/**'],
    plugins: { design },
    rules: { 'design/no-literal-text': 'error' },
  },
  {
    // Messages for users go through toasts and the page, not the console
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/**/*.test.{ts,tsx}', 'src/test/**'],
    rules: { 'no-console': ['error', { allow: ['warn', 'error'] }] },
  },
  ...EXCEPTIONS.map(({ file, rule, allowed }) => ({
    files: [file],
    rules: { [`design/${rule}`]: ['error', { allowed }] },
  })),
])
