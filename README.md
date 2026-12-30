# tools.yowu.dev

An open toolbox for developers who would rather keep sensitive snippets on their own machines. Many free web converters send what you paste to servers you know nothing about. The tools on [tools.yowu.dev](https://tools.yowu.dev) work inside your browser, and all of their code is here to read.

## Tools

- **Convert:** JSON Viewer, YAML Converter, Properties to YAML, SQL Formatter, URL Encoder, Base64 Converter, Time Converter
- **Text:** Text Diff, Regex Tester, String Length, Cron Parser
- **Security:** JWT Decoder, JWT Encoder, Hash/HMAC, UUID, Password Generator
- **API:** API Tester, API Response Diff, API Burst Test, cURL Parser, URL Parser
- **Media:** Image Studio, Video Studio

Everything is available in English, Korean, Japanese, Chinese and Spanish, in light and dark mode, and can be installed as an app that works offline. [RELEASE_NOTES.md](./RELEASE_NOTES.md) tells what changed in each version.

## Privacy

- Your input is processed in the browser. The project has no server that could receive it.
- Requests leave the browser only when you start them, for example with the API tools. They go directly to the address you entered.
- What you enter, including tokens, and the history of the API tools are saved unencrypted in your browser until you delete them there. The secret keys of JWT Decoder, JWT Encoder and Hash/HMAC are only saved if you turn that on.
- Nothing is shared until you create a share link. It has your input in the URL fragment, which browsers do not send to a server, but anyone with the link can read it.
- The hosted site uses Google Analytics for aggregate statistics (tool opened, tool used, UI language) and shows ads by Google AdSense. Neither receives your input.

The API tools can only read answers of servers that allow it (CORS). The optional [Chrome extension](./apps/extension/README.md) sends requests to the domains you permit without this limit.

## Getting started

You need Node 24.15 or a later 24.x and [pnpm](https://pnpm.io). Run all commands from the root of the repository.

```bash
pnpm install
pnpm dev:web      # http://localhost:5173
pnpm lint
pnpm test
pnpm build        # web app and extension
pnpm --filter @yowu-devtools/web preview   # the built site
```

## Layout

```
apps/web/          Web app: Vite, React, Tailwind CSS, CodeMirror
  src/tools/       One folder per tool, loaded when it is opened
  src/i18n/        Texts in five languages
  site-files.ts    HTML of every page, sitemap and robots.txt
apps/extension/    Chrome extension for the API tools
packages/shared/   Messages and types used by both
docs/design/       Design system
```

The build writes an HTML file for every tool and language (`/json/`, `/ko-KR/json/`), so that search engines and direct links get the finished page. A push to `main` that changes the web app is tested, built and published on GitHub Pages by `.github/workflows/deploy.yml`.

## Contributing

Report bugs and suggest features in the [issues](https://github.com/uyu423/yowu-devtools/issues). Errors are not reported automatically, so please describe the steps, what you expected and your browser. Issues are public: remove tokens and private data.

Read [AGENTS.md](./AGENTS.md) before you change code. It has the rules for people and AI agents.

## License

[GPL-3.0-or-later](./LICENSE). You may use, change and distribute this software, also commercially. If you distribute a modified version, it must have the same license and its source code must be available. There is no warranty.

The fonts NanumSquareNeo and Pretendard are not under this license: they have the [SIL Open Font License](./apps/web/src/assets/fonts/OFL.txt).
