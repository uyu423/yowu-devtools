import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const METHOD = 'POST';
const URL_TEXT = 'https://api.example.com/users?notify=true';
const BODY = '{"name":"Mina"}';
const COMMAND = `curl -X POST 'https://api.example.com/users?notify=true' \\
  -H 'Content-Type: application/json' \\
  -d '{"name":"Mina"}'`;

export const apiTesterHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Sends HTTP requests from your browser and shows status, headers and body of the response. Requests go straight to the server you enter.',
    steps: [
      'Choose the method and enter the address. You can also paste a whole cURL command into the address field.',
      'Add parameters, headers and, except for GET, HEAD and OPTIONS, a body: “raw”, “JSON”, “x-www-form-urlencoded” or “form-data”.',
      'Press “Send” or Ctrl/Cmd+Enter. After 30 seconds without an answer, the request is cancelled. Earlier requests are listed under “History”.',
    ],
    examples: [
      {
        title: 'Send JSON',
        text: 'This request creates a user in an imaginary API. “Copy as cURL” gives you the same request for a terminal.',
        values: [
          ['Method', METHOD],
          ['Address', URL_TEXT],
          ['Body', BODY],
          ['As a cURL command', COMMAND],
        ],
      },
    ],
    questions: [
      {
        question: 'Why do I get a CORS error when cURL works?',
        answer:
          'Browsers only let a page read an answer from another site if that server allows it with CORS headers. cURL has no such rule. If you cannot change the server, use desktop Chrome and choose “Install Chrome Extension”, then “Retry with Extension”. The extension asks for your permission for each server. A blocked request may still have reached the server.',
      },
      {
        question: 'Can I test an API on localhost?',
        answer:
          'Yes, because the request starts on your own computer. The server has to allow this site with CORS, or you use the extension. Other addresses with http:// are blocked by browsers, since this page uses https; the extension can request them.',
      },
      {
        question: 'Are my cookies sent along?',
        answer:
          'Not without the extension. With it you can turn on “Include Cookies” to send the cookies your browser has for that server. Without the extension you also only see those response headers that the server exposes to other sites.',
      },
      {
        question: 'Where are tokens and earlier requests stored?',
        answer:
          'In this browser, unencrypted, including headers and body, but without the files of a form. “History” keeps the last 30 requests and all “Favorites”. “Reset Tool” does not delete them; use “Clear All” in the history. On a shared computer, do that before you leave.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} Your browser or the extension sends each request directly to the server you enter, with everything you put into it. A link made with “Share State” contains the address, parameters, headers and body. ${PRIVACY['en-US'].secrets} ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '브라우저에서 HTTP 요청을 보내고 응답의 상태 코드, 헤더, 바디를 보여 줍니다. 요청은 입력한 서버로 바로 전송됩니다.',
    steps: [
      '메서드를 선택하고 주소를 입력합니다. 주소 입력란에 cURL 명령어를 붙여넣어도 됩니다.',
      '파라미터와 헤더를 추가합니다. GET, HEAD, OPTIONS가 아니면 바디도 ‘raw’, ‘JSON’, ‘x-www-form-urlencoded’, ‘form-data’ 중에서 골라 넣을 수 있습니다.',
      '‘전송’ 버튼이나 Ctrl/Cmd+Enter로 요청을 보냅니다. 30초 동안 응답이 없으면 취소됩니다. 보낸 요청은 ‘히스토리’에 남습니다.',
    ],
    examples: [
      {
        title: 'JSON 보내기',
        text: '가상의 API에 사용자를 만드는 요청입니다. ‘cURL로 복사’를 누르면 터미널에서 쓸 수 있는 같은 요청이 복사됩니다.',
        values: [
          ['메서드', METHOD],
          ['주소', URL_TEXT],
          ['바디', BODY],
          ['cURL 명령어', COMMAND],
        ],
      },
    ],
    questions: [
      {
        question: 'cURL로는 되는데 왜 CORS 오류가 나나요?',
        answer:
          '브라우저는 다른 사이트의 서버가 CORS 헤더로 허용한 응답만 페이지에서 읽게 해 줍니다. cURL에는 이런 규칙이 없습니다. 서버를 바꿀 수 없으면 데스크톱 Chrome에서 ‘Chrome 확장 프로그램 설치’를 누르고, 설치한 뒤 ‘확장 프로그램으로 재시도’를 누르세요. 확장 프로그램은 서버마다 권한을 요청합니다. CORS 오류가 나도 요청은 서버에 도착했을 수 있습니다.',
      },
      {
        question: 'localhost의 API도 테스트할 수 있나요?',
        answer:
          '네, 요청이 사용자의 컴퓨터에서 출발하므로 가능합니다. 서버가 CORS로 이 사이트를 허용하거나 확장 프로그램을 써야 합니다. 이 페이지는 https라서 localhost가 아닌 http:// 주소는 브라우저가 차단합니다. 확장 프로그램으로는 요청할 수 있습니다.',
      },
      {
        question: '쿠키도 함께 전송되나요?',
        answer:
          '확장 프로그램이 없으면 전송되지 않습니다. 확장 프로그램을 연결하고 ‘쿠키 포함’을 켜면 브라우저에 저장된 해당 서버의 쿠키가 전송됩니다. 확장 프로그램이 없으면 응답 헤더도 서버가 다른 사이트에 공개한 것만 보입니다.',
      },
      {
        question: '토큰과 이전 요청은 어디에 저장되나요?',
        answer:
          '헤더와 바디까지 이 브라우저에 암호화되지 않은 채 저장됩니다. form-data에 넣은 파일은 저장되지 않습니다. ‘히스토리’에는 최근 요청 30개와 모든 ‘즐겨찾기’가 남습니다. ‘도구 초기화’로는 지워지지 않으니 히스토리의 ‘전체 삭제’를 누르세요. 여럿이 쓰는 컴퓨터라면 사용을 마친 뒤 꼭 지우세요.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} 요청은 브라우저나 확장 프로그램이 입력한 서버로 직접 보내며, 요청에 넣은 내용이 모두 그 서버로 전송됩니다. ‘상태 공유’로 만든 링크에는 주소, 파라미터, 헤더, 바디가 들어 있습니다. ${PRIVACY['ko-KR'].secrets} ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'ブラウザからHTTPリクエストを送り、レスポンスのステータス、ヘッダー、ボディを表示します。リクエストは入力したサーバーに直接送られます。',
    steps: [
      'メソッドを選び、アドレスを入力します。アドレス欄にcURLコマンドを貼り付けることもできます。',
      'パラメータとヘッダーを追加します。GET、HEAD、OPTIONS以外では、ボディも「raw」「JSON」「x-www-form-urlencoded」「form-data」から選んで入力できます。',
      '「送信」ボタンかCtrl/Cmd+Enterで送ります。30秒間応答がないとキャンセルされます。送ったリクエストは「履歴」に残ります。',
    ],
    examples: [
      {
        title: 'JSONを送る',
        text: '架空のAPIにユーザーを作るリクエストです。「cURLとしてコピー」を押すと、ターミナルで使える同じリクエストがコピーされます。',
        values: [
          ['メソッド', METHOD],
          ['アドレス', URL_TEXT],
          ['ボディ', BODY],
          ['cURLコマンド', COMMAND],
        ],
      },
    ],
    questions: [
      {
        question: 'cURLでは動くのにCORSエラーになるのはなぜですか？',
        answer:
          'ブラウザは、別のサイトのサーバーがCORSヘッダーで許可した応答だけをページに読ませます。cURLにこの規則はありません。サーバーを変更できないときは、デスクトップ版Chromeで「Chrome拡張機能をインストール」を押し、その後「拡張機能で再試行」を押してください。拡張機能はサーバーごとに許可を求めます。エラーになっても、リクエストはサーバーに届いている場合があります。',
      },
      {
        question: 'localhostのAPIもテストできますか？',
        answer:
          'はい。リクエストは自分のコンピューターから送られます。サーバーがCORSでこのサイトを許可しているか、拡張機能を使う必要があります。このページはhttpsなので、localhost以外のhttp://のアドレスはブラウザがブロックします。拡張機能なら送信できます。',
      },
      {
        question: 'クッキーも送られますか？',
        answer:
          '拡張機能がなければ送られません。拡張機能を接続して「クッキーを含める」をオンにすると、ブラウザに保存されたそのサーバーのクッキーが送られます。拡張機能がない場合、レスポンスヘッダーもサーバーがほかのサイトに公開しているものだけが見えます。',
      },
      {
        question: 'トークンや以前のリクエストはどこに保存されますか？',
        answer:
          'ヘッダーとボディも含めて、暗号化されずにこのブラウザに保存されます。form-dataのファイルは保存されません。「履歴」には最近の30件とすべての「お気に入り」が残ります。「ツールをリセット」では消えないので、履歴の「すべて削除」を使ってください。共用のコンピューターでは、使い終わったら必ず消してください。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}リクエストは、ブラウザまたは拡張機能が入力先のサーバーに直接送り、入力した内容はすべてそのサーバーに届きます。「状態を共有」で作ったリンクには、アドレス、パラメータ、ヘッダー、ボディが入ります。${PRIVACY['ja-JP'].secrets}${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '从浏览器发送HTTP请求，并显示响应的状态码、响应头和响应体。请求直接发往您输入的服务器。',
    steps: [
      '选择方法并输入地址。也可以把整条cURL命令粘贴到地址栏。',
      '添加参数和请求头。除GET、HEAD和OPTIONS外，还可以添加请求体：“raw”“JSON”“x-www-form-urlencoded”或“form-data”。',
      '点击“发送”或按Ctrl/Cmd+Enter。30秒内没有响应就会取消。发送过的请求列在“历史”中。',
    ],
    examples: [
      {
        title: '发送JSON',
        text: '这个请求在一个虚构的API中创建用户。点击“复制为cURL”，可以得到能在终端中使用的相同请求。',
        values: [
          ['方法', METHOD],
          ['地址', URL_TEXT],
          ['请求体', BODY],
          ['cURL命令', COMMAND],
        ],
      },
    ],
    questions: [
      {
        question: 'cURL可以，为什么这里出现CORS错误？',
        answer:
          '只有对方服务器用CORS响应头允许时，浏览器才让页面读取其他网站的响应，cURL没有这个限制。如果无法修改服务器，请在桌面版Chrome中点击“安装Chrome扩展程序”，然后点击“使用扩展重试”。扩展程序会针对每个服务器请求权限。即使出现错误，请求也可能已经到达服务器。',
      },
      {
        question: '可以测试localhost上的API吗？',
        answer:
          '可以，因为请求从您自己的电脑发出。服务器需要通过CORS允许本网站，或者使用扩展程序。本页面使用https，所以除localhost外，浏览器会阻止http://地址；扩展程序可以请求这些地址。',
      },
      {
        question: '会一起发送Cookie吗？',
        answer:
          '没有扩展程序时不会。连接扩展程序并勾选“包含Cookie”后，会发送浏览器中保存的该服务器的Cookie。没有扩展程序时，也只能看到服务器向其他网站公开的响应头。',
      },
      {
        question: '令牌和以前的请求保存在哪里？',
        answer:
          '连同请求头和请求体，以未加密的形式保存在此浏览器中，但不保存form-data中的文件。“历史”保留最近30个请求和全部“收藏”。“重置工具”不会删除它们，请使用历史中的“清除全部”。在公用电脑上，用完后请务必清除。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}请求由浏览器或扩展程序直接发送到您输入的服务器，您填写的全部内容都会到达该服务器。用“分享状态”生成的链接包含地址、参数、请求头和请求体。${PRIVACY['zh-CN'].secrets}${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Envía solicitudes HTTP desde tu navegador y muestra el estado, los encabezados y el cuerpo de la respuesta. Las solicitudes van directamente al servidor que indiques.',
    steps: [
      'Elige el método y escribe la dirección. También puedes pegar un comando cURL completo en el campo de la dirección.',
      'Añade parámetros, encabezados y, salvo en GET, HEAD y OPTIONS, un cuerpo: «raw», «JSON», «x-www-form-urlencoded» o «form-data».',
      'Pulsa «Enviar» o Ctrl/Cmd+Enter. Si no hay respuesta en 30 segundos, se cancela. Las solicitudes anteriores aparecen en «Historial».',
    ],
    examples: [
      {
        title: 'Enviar JSON',
        text: 'Esta solicitud crea un usuario en una API imaginaria. «Copiar como cURL» te da la misma solicitud para un terminal.',
        values: [
          ['Método', METHOD],
          ['Dirección', URL_TEXT],
          ['Cuerpo', BODY],
          ['Como comando cURL', COMMAND],
        ],
      },
    ],
    questions: [
      {
        question: '¿Por qué hay un error de CORS si cURL funciona?',
        answer:
          'Los navegadores solo dejan que una página lea la respuesta de otro sitio si ese servidor lo permite con cabeceras CORS. cURL no tiene esa regla. Si no puedes cambiar el servidor, usa Chrome de escritorio y elige «Instalar extensión de Chrome» y después «Reintentar con extensión». La extensión pide permiso para cada servidor. Una solicitud bloqueada puede haber llegado igualmente al servidor.',
      },
      {
        question: '¿Puedo probar una API en localhost?',
        answer:
          'Sí, porque la solicitud sale de tu propio ordenador. El servidor debe permitir este sitio con CORS, o puedes usar la extensión. Los navegadores bloquean las demás direcciones con http://, porque esta página usa https; la extensión sí puede pedirlas.',
      },
      {
        question: '¿Se envían mis cookies?',
        answer:
          'Sin la extensión, no. Con ella puedes activar «Incluir Cookies» para enviar las cookies que tu navegador tiene de ese servidor. Sin la extensión, además, solo ves los encabezados de respuesta que el servidor muestra a otros sitios.',
      },
      {
        question: '¿Dónde se guardan los tokens y las solicitudes?',
        answer:
          'En este navegador, sin cifrar, con encabezados y cuerpo, pero sin los archivos de un formulario. «Historial» conserva las últimas 30 solicitudes y todos los «Favoritos». «Restablecer herramienta» no los borra; usa «Borrar todo» en el historial. En un ordenador compartido, hazlo antes de irte.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} Tu navegador o la extensión envía cada solicitud directamente al servidor que indiques, con todo lo que hayas puesto en ella. Un enlace creado con «Compartir estado» contiene la dirección, los parámetros, los encabezados y el cuerpo. ${PRIVACY['es-ES'].secrets} ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
