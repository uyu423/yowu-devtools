# Yowu's DevTools Companion

[tools.yowu.dev](https://tools.yowu.dev)의 API 도구가 CORS 제한 없이 요청을 보내도록 돕는 Chrome 확장 프로그램입니다. 사용자가 허용한 도메인에만 요청합니다.

- 변경 이력: [CHANGELOG.md](./CHANGELOG.md)
- 개인정보처리방침: [PRIVACY_POLICY.md](./PRIVACY_POLICY.md). 이 파일의 주소가 Chrome Web Store에 등록되어 있으므로 옮기거나 이름을 바꾸지 않습니다.

## 확장 프로그램 ID

웹앱은 ID로 확장 프로그램을 찾습니다. ID는 공개 정보입니다.

| 대상 | ID |
| --- | --- |
| Chrome Web Store 버전 | `jmkojnlpffcdelhhefnnjgbgffiaigce` (`apps/web/src/lib/extension.ts`의 기본값) |
| 직접 로드한 빌드 | `chrome://extensions`에 표시되는 값. `manifest.json`에 `key`가 없어 폴더 경로에 따라 달라집니다. |

환경 변수 `VITE_EXTENSION_ID`가 기본값보다 우선합니다.

- 로컬: `apps/web/.env.local`에 `VITE_EXTENSION_ID=<ID>`를 적고 개발 서버를 다시 시작합니다. 이 파일은 git에서 제외됩니다.
- 배포: `deploy.yml`이 같은 이름의 GitHub secret을 웹 빌드에 전달합니다. secret이 비어 있으면 기본값을 씁니다.

## 빌드와 실제 브라우저 테스트

테스트 코드의 `chrome`은 가짜 객체이므로 업로드하기 전에 실제 Chrome에서 확인합니다.

1. 저장소 루트에서 `pnpm build:extension`을 실행합니다. 결과는 `apps/extension/dist/`에 생깁니다. 개발 중에는 `pnpm dev:extension`이 변경할 때마다 다시 빌드합니다.
2. `chrome://extensions`에서 개발자 모드를 켜고 `dist/`를 "압축해제된 확장 프로그램을 로드합니다"로 엽니다.
3. 표시된 ID를 `.env.local`에 적고 `pnpm dev:web`을 실행합니다. 주소는 `http://localhost:5173`이어야 합니다. 다른 포트의 메시지는 확장 프로그램이 거부합니다.
4. API Tester에서 CORS를 허용하지 않는 API로 요청해 권한 요청, 응답, 취소를 확인합니다.
5. 툴바 아이콘으로 옵션 페이지를 열어 허용한 도메인이 보이고 삭제되는지 확인합니다.

## 릴리스

`main`에 push해도 확장 프로그램은 배포되지 않습니다. ZIP을 Chrome Web Store 대시보드에 직접 업로드합니다.

1. `manifest.json`과 `package.json`의 `version`을 같은 값으로 올립니다. 스토어는 이미 올린 버전보다 높은 버전만 허용합니다.
2. `CHANGELOG.md`에 변경 내용을 적습니다. 권한이나 데이터 처리가 달라졌으면 개인정보처리방침도 확인합니다.
3. `pnpm lint`, `pnpm --filter @yowu-devtools/extension test:coverage`, `pnpm build:extension`을 실행하고 실제 브라우저에서 확인합니다.
4. `apps/extension/dist`에서 `zip -r ../extension.zip .`을 실행합니다. `manifest.json`이 ZIP의 최상위에 있어야 합니다. ZIP은 git에서 제외됩니다.
5. [대시보드](https://chrome.google.com/webstore/devconsole)에서 새 패키지로 업로드하고 심사를 요청합니다.
6. 게시된 뒤 스토어 버전으로 tools.yowu.dev에서 다시 확인합니다.

웹앱은 확장 프로그램보다 먼저 배포될 수 있고 사용자의 확장 프로그램은 나중에 업데이트됩니다. 그래서 메시지를 바꿀 때는 웹앱이 이전 버전과도 동작해야 합니다.

## 소유자만 할 수 있는 일

- Chrome Web Store 계정으로 업로드, 심사 요청, 스토어 정보 수정
- GitHub secret `VITE_EXTENSION_ID` 변경

`.github/workflows/deploy-extension.yml.disabled`는 꺼 둔 자동 업로드 워크플로입니다. 그대로 켜면 동작하지 않습니다.
