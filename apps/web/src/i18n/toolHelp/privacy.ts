import type { LocaleCode } from '../../lib/constants';

/**
 * Sentences for the answers about privacy. `input` must agree with
 * `homepage.privacyFirstDescription` in the locale files. `saved` is only for
 * tools that keep the input and put it into share links.
 */
export const PRIVACY: Record<
  LocaleCode,
  { input: string; saved: string; site: string }
> = {
  'en-US': {
    input:
      'Your input is processed in your browser and never sent to our servers.',
    saved:
      'It is saved in this browser for your next visit until you press “Reset Tool”. A link made with “Share State” contains your input, so everyone with the link can read it.',
    site: 'The site uses Google Analytics for aggregate usage statistics, such as which tool was opened, and Google AdSense for ads.',
  },
  'ko-KR': {
    input:
      '입력한 내용은 브라우저에서 처리되며 저희 서버로 전송되지 않습니다.',
    saved:
      '다음에 다시 쓸 수 있게 이 브라우저에 저장되며, ‘도구 초기화’를 누르면 지워집니다. ‘상태 공유’로 만든 링크에는 입력한 내용이 들어 있어 링크를 받은 사람은 누구나 읽을 수 있습니다.',
    site: '이 사이트는 어떤 도구가 열렸는지 같은 집계된 이용 통계에 Google Analytics를, 광고에 Google AdSense를 사용합니다.',
  },
  'ja-JP': {
    input:
      '入力内容はブラウザ内で処理され、当サイトのサーバーには送信されません。',
    saved:
      '次回も使えるようにこのブラウザに保存され、「ツールをリセット」を押すと消去されます。「状態を共有」で作ったリンクには入力内容が含まれるため、リンクを受け取った人は誰でも読めます。',
    site: 'このサイトでは、どのツールが開かれたかなどの集計された利用統計にGoogle Analytics、広告にGoogle AdSenseを使用しています。',
  },
  'zh-CN': {
    input: '您输入的内容在浏览器中处理，不会发送到我们的服务器。',
    saved:
      '内容会保存在此浏览器中，方便下次使用，点击“重置工具”即可清除。用“分享状态”生成的链接包含您输入的内容，拿到链接的人都能看到。',
    site: '本站使用 Google Analytics 进行汇总使用统计（例如打开了哪个工具），并使用 Google AdSense 展示广告。',
  },
  'es-ES': {
    input:
      'Lo que introduces se procesa en tu navegador y nunca se envía a nuestros servidores.',
    saved:
      'Queda guardado en este navegador para tu próxima visita hasta que pulses «Restablecer herramienta». Un enlace creado con «Compartir estado» contiene lo que has introducido, y cualquiera que tenga el enlace puede leerlo.',
    site: 'El sitio usa Google Analytics para estadísticas de uso agregadas, como qué herramienta se abrió, y Google AdSense para los anuncios.',
  },
};
