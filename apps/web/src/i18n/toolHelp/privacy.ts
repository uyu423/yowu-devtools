import type { LocaleCode } from '../../lib/constants';

/** Must agree with `homepage.privacyFirstDescription` in the locale files */
export const PRIVACY: Record<LocaleCode, { input: string; site: string }> = {
  'en-US': {
    input:
      'Your input is processed in your browser and never sent to our servers.',
    site: 'The site uses Google Analytics for aggregate usage statistics, such as which tool was opened, and Google AdSense for ads.',
  },
  'ko-KR': {
    input:
      '입력한 내용은 브라우저에서 처리되며 저희 서버로 전송되지 않습니다.',
    site: '이 사이트는 어떤 도구가 열렸는지 같은 집계된 이용 통계에 Google Analytics를, 광고에 Google AdSense를 사용합니다.',
  },
  'ja-JP': {
    input:
      '入力内容はブラウザ内で処理され、当サイトのサーバーには送信されません。',
    site: 'このサイトでは、どのツールが開かれたかなどの集計された利用統計にGoogle Analytics、広告にGoogle AdSenseを使用しています。',
  },
  'zh-CN': {
    input: '您输入的内容在浏览器中处理，不会发送到我们的服务器。',
    site: '本站使用 Google Analytics 进行汇总使用统计（例如打开了哪个工具），并使用 Google AdSense 展示广告。',
  },
  'es-ES': {
    input:
      'Lo que introduces se procesa en tu navegador y nunca se envía a nuestros servidores.',
    site: 'El sitio usa Google Analytics para estadísticas de uso agregadas, como qué herramienta se abrió, y Google AdSense para los anuncios.',
  },
};
