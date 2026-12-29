import type { LocaleCode } from '../../lib/constants';

/**
 * Sentences for the answers about privacy. `input` must agree with
 * `homepage.privacyFirstDescription` in the locale files. `saved` is only for
 * tools that keep the input and put it into share links. `secrets` is for tools
 * that ask before a link contains what `src/lib/secrets.ts` finds.
 */
export const PRIVACY: Record<
  LocaleCode,
  { input: string; saved: string; secrets: string; site: string }
> = {
  'en-US': {
    input:
      'Your input is processed in your browser and never sent to our servers.',
    saved:
      'It is saved in this browser for your next visit until you press “Reset Tool”. A link made with “Share State” contains your input, so everyone with the link can read it.',
    secrets:
      'If names such as Authorization, token or password, or well-known token formats such as JWT, show that there are secrets in it, the dialog lists them, and the link leaves their values out unless you choose to include them. Other secrets are not found, so check the rest yourself.',
    site: 'The site uses Google Analytics for aggregate usage statistics, such as which tool was opened, and Google AdSense for ads.',
  },
  'ko-KR': {
    input:
      '입력한 내용은 브라우저에서 처리되며 저희 서버로 전송되지 않습니다.',
    saved:
      '다음에 다시 쓸 수 있게 이 브라우저에 저장되며, ‘도구 초기화’를 누르면 지워집니다. ‘상태 공유’로 만든 링크에는 입력한 내용이 들어 있어 링크를 받은 사람은 누구나 읽을 수 있습니다.',
    secrets:
      'Authorization, token, password 같은 이름이나 JWT처럼 잘 알려진 토큰 형식으로 비밀 정보를 찾으면 공유 창에 목록이 표시되고, 포함하겠다고 선택하지 않는 한 링크에서 값이 빠집니다. 그 밖의 비밀 정보는 찾지 못하니 나머지는 직접 확인하세요.',
    site: '이 사이트는 어떤 도구가 열렸는지 같은 집계된 이용 통계에 Google Analytics를, 광고에 Google AdSense를 사용합니다.',
  },
  'ja-JP': {
    input:
      '入力内容はブラウザ内で処理され、当サイトのサーバーには送信されません。',
    saved:
      '次回も使えるようにこのブラウザに保存され、「ツールをリセット」を押すと消去されます。「状態を共有」で作ったリンクには入力内容が含まれるため、リンクを受け取った人は誰でも読めます。',
    secrets:
      'Authorization、token、passwordなどの名前や、JWTなどのよく知られたトークン形式から機密情報が見つかると、共有画面に一覧が表示され、含めることを選ばない限りリンクに値は入りません。それ以外の機密情報は見つけられないため、残りは自分で確認してください。',
    site: 'このサイトでは、どのツールが開かれたかなどの集計された利用統計にGoogle Analytics、広告にGoogle AdSenseを使用しています。',
  },
  'zh-CN': {
    input: '您输入的内容在浏览器中处理，不会发送到我们的服务器。',
    saved:
      '内容会保存在此浏览器中，方便下次使用，点击“重置工具”即可清除。用“分享状态”生成的链接包含您输入的内容，拿到链接的人都能看到。',
    secrets:
      '如果根据Authorization、token、password等名称或JWT等常见令牌格式发现机密信息，分享窗口会列出它们；除非您选择包含，否则链接中不会有它们的值。其他机密信息无法识别，请自行检查其余内容。',
    site: '本站使用 Google Analytics 进行汇总使用统计（例如打开了哪个工具），并使用 Google AdSense 展示广告。',
  },
  'es-ES': {
    input:
      'Lo que introduces se procesa en tu navegador y nunca se envía a nuestros servidores.',
    saved:
      'Queda guardado en este navegador para tu próxima visita hasta que pulses «Restablecer herramienta». Un enlace creado con «Compartir estado» contiene lo que has introducido, y cualquiera que tenga el enlace puede leerlo.',
    secrets:
      'Si nombres como Authorization, token o password, o formatos de token conocidos como JWT, indican que hay secretos, el diálogo los muestra y el enlace omite sus valores, salvo que elijas incluirlos. Los demás secretos no se detectan, así que revisa tú el resto.',
    site: 'El sitio usa Google Analytics para estadísticas de uso agregadas, como qué herramienta se abrió, y Google AdSense para los anuncios.',
  },
};
