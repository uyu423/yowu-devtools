import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const COMMAND = `curl 'https://api.example.com/users?page=2' \\
  -H 'Accept: application/json' \\
  -u demo:secret`;
const METHOD = 'GET';
const PARAMS = 'page: 2';
const HEADERS = `Accept: application/json
Authorization: Basic ZGVtbzpzZWNyZXQ=`;

export const curlHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Takes a cURL command apart and shows its method, URL, parameters, headers, cookies and body in a readable form. It does not send the request.',
    steps: [
      'Paste the command under “Paste cURL command”. Commands for bash and for the Windows command prompt both work.',
      'Read the parts from “Request Summary” down. “URL Decode in display” shows encoded values as text.',
      'Press “Open in API Tester” if you want to change or send the request.',
    ],
    examples: [
      {
        title: 'A request with a user name and password',
        text: 'The option -u becomes an Authorization header. Its value is only Base64, so everyone who sees it can read the password.',
        values: [
          ['Paste cURL command', COMMAND],
          ['Method', METHOD],
          ['Query Parameters', PARAMS],
          ['Headers', HEADERS],
        ],
      },
    ],
    questions: [
      {
        question: 'How do I get the cURL command of a request?',
        answer:
          'Open the developer tools of your browser, go to the network tab, right-click the request and choose to copy it as cURL. The command contains the cookies and tokens of your session, so treat it like a password.',
      },
      {
        question: 'Why is the method POST although there is no -X?',
        answer:
          'cURL sends POST as soon as there is data, for example with -d, --json or -F. With -G the data goes into the query string instead, and the method stays GET.',
      },
      {
        question: 'Why is a part of my command missing?',
        answer:
          'Only the first request is read; everything after a pipe or semicolon is ignored. Files such as -d @data.json are not opened, and shell variables such as $TOKEN keep their name. “Warnings” points these out. Options without a meaning for the request, such as --retry, are skipped without a message.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} ${PRIVACY['en-US'].saved} Remove passwords and tokens before you share it. ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      'cURL 명령어를 분석해 메서드, URL, 파라미터, 헤더, 쿠키, 바디를 읽기 쉽게 보여 줍니다. 요청을 보내지는 않습니다.',
    steps: [
      '‘cURL 명령어 붙여넣기’에 명령어를 붙여넣습니다. bash용과 Windows 명령 프롬프트용을 모두 읽습니다.',
      '‘요청 요약’부터 차례로 확인합니다. ‘표시에서 URL 디코드’를 켜면 인코딩된 값이 텍스트로 표시됩니다.',
      '요청을 고치거나 보내려면 ‘API Tester에서 열기’를 누릅니다.',
    ],
    examples: [
      {
        title: '사용자 이름과 비밀번호가 있는 요청',
        text: '-u 옵션은 Authorization 헤더로 바뀝니다. 값은 Base64일 뿐이라 이 헤더를 본 사람은 누구나 비밀번호를 읽을 수 있습니다.',
        values: [
          ['cURL 명령어 붙여넣기', COMMAND],
          ['메서드', METHOD],
          ['쿼리 파라미터', PARAMS],
          ['헤더', HEADERS],
        ],
      },
    ],
    questions: [
      {
        question: '요청의 cURL 명령어는 어떻게 구하나요?',
        answer:
          '브라우저의 개발자 도구에서 네트워크 탭을 열고 요청을 마우스 오른쪽 버튼으로 클릭한 뒤 cURL로 복사하는 메뉴를 선택하세요. 명령어에는 세션의 쿠키와 토큰이 들어 있으니 비밀번호처럼 다루세요.',
      },
      {
        question: '-X가 없는데 왜 메서드가 POST인가요?',
        answer:
          'cURL은 -d, --json, -F처럼 데이터를 보내는 옵션이 있으면 POST로 요청합니다. -G를 쓰면 데이터가 쿼리 스트링으로 들어가고 메서드는 GET으로 유지됩니다.',
      },
      {
        question: '명령어의 일부가 왜 보이지 않나요?',
        answer:
          '첫 번째 요청만 읽으므로 파이프나 세미콜론 뒤는 무시됩니다. -d @data.json 같은 파일은 열지 않고, $TOKEN 같은 셸 변수는 이름 그대로 남습니다. 이런 부분은 ‘경고’에 표시됩니다. --retry처럼 요청 내용과 관계없는 옵션은 안내 없이 건너뜁니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} ${PRIVACY['ko-KR'].saved} 공유하기 전에 비밀번호와 토큰을 지우세요. ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'cURLコマンドを解析し、メソッド、URL、パラメータ、ヘッダー、クッキー、ボディを読みやすく表示します。リクエストは送信しません。',
    steps: [
      '「cURLコマンドを貼り付け」にコマンドを貼り付けます。bash用とWindowsのコマンドプロンプト用のどちらも読み取れます。',
      '「リクエスト概要」から順に確認します。「表示でURLデコード」をオンにすると、エンコードされた値がテキストで表示されます。',
      'リクエストを変更したり送信したりするには「API Testerで開く」を押します。',
    ],
    examples: [
      {
        title: 'ユーザー名とパスワードを含むリクエスト',
        text: '-uオプションはAuthorizationヘッダーになります。値はBase64にすぎないため、見た人は誰でもパスワードを読めます。',
        values: [
          ['cURLコマンドを貼り付け', COMMAND],
          ['メソッド', METHOD],
          ['クエリパラメータ', PARAMS],
          ['ヘッダー', HEADERS],
        ],
      },
    ],
    questions: [
      {
        question: 'リクエストのcURLコマンドはどう取得しますか？',
        answer:
          'ブラウザの開発者ツールでネットワークタブを開き、リクエストを右クリックしてcURLとしてコピーするメニューを選びます。コマンドにはセッションのクッキーやトークンが含まれるので、パスワードと同じように扱ってください。',
      },
      {
        question: '-XがないのにメソッドがPOSTになるのはなぜですか？',
        answer:
          'cURLは-d、--json、-Fなどデータを送るオプションがあるとPOSTで送ります。-Gを付けるとデータはクエリ文字列に入り、メソッドはGETのままです。',
      },
      {
        question: 'コマンドの一部が表示されないのはなぜですか？',
        answer:
          '読み取るのは最初のリクエストだけで、パイプやセミコロンの後は無視されます。-d @data.jsonのようなファイルは開かず、$TOKENのようなシェル変数は名前のまま残ります。これらは「警告」に表示されます。--retryのようにリクエストの内容に関係しないオプションは、何も表示せずに読み飛ばします。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}${PRIVACY['ja-JP'].saved}共有する前にパスワードとトークンを消してください。${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '解析cURL命令，以易读的形式显示方法、URL、参数、请求头、Cookie和请求体。本工具不会发送请求。',
    steps: [
      '将命令粘贴到“粘贴cURL命令”。bash和Windows命令提示符的写法都支持。',
      '从“请求摘要”开始逐项查看。勾选“显示时URL解码”后，编码过的值会显示为文本。',
      '如果要修改或发送请求，请点击“在API Tester中打开”。',
    ],
    examples: [
      {
        title: '带用户名和密码的请求',
        text: '选项-u会变成Authorization请求头。它的值只是Base64，任何看到的人都能读出密码。',
        values: [
          ['粘贴cURL命令', COMMAND],
          ['方法', METHOD],
          ['查询参数', PARAMS],
          ['请求头', HEADERS],
        ],
      },
    ],
    questions: [
      {
        question: '怎样得到某个请求的cURL命令？',
        answer:
          '打开浏览器的开发者工具，进入网络标签页，右键点击请求并选择复制为cURL。命令中包含您会话的Cookie和令牌，请像对待密码一样保管。',
      },
      {
        question: '没有-X，方法为什么是POST？',
        answer:
          '只要有-d、--json或-F等发送数据的选项，cURL就会使用POST。加上-G后，数据会放进查询字符串，方法仍是GET。',
      },
      {
        question: '为什么命令的一部分没有显示？',
        answer:
          '只读取第一个请求，管道符或分号之后的内容会被忽略。不会打开-d @data.json这样的文件，$TOKEN这样的shell变量会保留原名。这些情况会显示在“警告”中。--retry等与请求内容无关的选项会直接跳过，不作提示。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}${PRIVACY['zh-CN'].saved}分享前请删除密码和令牌。${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Analiza un comando cURL y muestra de forma legible su método, URL, parámetros, encabezados, cookies y cuerpo. No envía la solicitud.',
    steps: [
      'Pega el comando en «Pegar comando cURL». Funcionan tanto los de bash como los del símbolo del sistema de Windows.',
      'Consulta las partes a partir de «Resumen de solicitud». «Decodificar URL en visualización» muestra como texto los valores codificados.',
      'Pulsa «Abrir en API Tester» si quieres cambiar o enviar la solicitud.',
    ],
    examples: [
      {
        title: 'Una solicitud con usuario y contraseña',
        text: 'La opción -u se convierte en un encabezado Authorization. Su valor es solo Base64, así que cualquiera que lo vea puede leer la contraseña.',
        values: [
          ['Pegar comando cURL', COMMAND],
          ['Método', METHOD],
          ['Parámetros de consulta', PARAMS],
          ['Encabezados', HEADERS],
        ],
      },
    ],
    questions: [
      {
        question: '¿Cómo obtengo el comando cURL de una solicitud?',
        answer:
          'Abre las herramientas de desarrollo del navegador, ve a la pestaña de red, haz clic derecho en la solicitud y elige copiarla como cURL. El comando contiene las cookies y los tokens de tu sesión, así que trátalo como una contraseña.',
      },
      {
        question: '¿Por qué el método es POST si no hay -X?',
        answer:
          'cURL usa POST en cuanto hay datos, por ejemplo con -d, --json o -F. Con -G los datos pasan a la cadena de consulta y el método sigue siendo GET.',
      },
      {
        question: '¿Por qué falta una parte de mi comando?',
        answer:
          'Solo se lee la primera solicitud; lo que va después de una tubería o un punto y coma se ignora. Los archivos como -d @data.json no se abren, y las variables de shell como $TOKEN conservan su nombre. «Advertencias» lo indica. Las opciones que no afectan a la solicitud, como --retry, se omiten sin aviso.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} ${PRIVACY['es-ES'].saved} Quita las contraseñas y los tokens antes de compartirlo. ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
