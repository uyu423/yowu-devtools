import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const RESPONSE_A = '{"id":7,"price":10,"tags":["new"]}';
const RESPONSE_B = '{"price":"10","tags":["sale"],"id":7}';
const PATHS = `price
tags[0]`;
const VALUES_A = `10
"new"`;
const VALUES_B = `"10"
"sale"`;

export const apiDiffHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Sends the same request to two servers and lists the differences between their responses, for example between a test system and production.',
    steps: [
      'Enter the two servers under “Domain A” and “Domain B”. Servers you use often can be stored under “Domain Presets”.',
      'Choose the method and enter the path. “Parameters”, “Headers” and “Body (JSON)” are the same for both servers.',
      'Press “Execute”. The table shows every field that differs. Each server has 10 seconds to answer.',
    ],
    examples: [
      {
        title: 'Two responses with the same fields',
        text: 'The order of the keys does not matter, so id is equal. The number 10 and the text "10" are different.',
        values: [
          ['Domain A', RESPONSE_A],
          ['Domain B', RESPONSE_B],
          ['Path', PATHS],
          ['Value A', VALUES_A],
          ['Value B', VALUES_B],
        ],
      },
    ],
    questions: [
      {
        question: 'What exactly is compared?',
        answer:
          'The status code and the body. JSON is compared field by field; any other text has to be identical. Headers and response times are not compared, but you can look at the headers of both sides.',
      },
      {
        question: 'Why does one new list item cause many differences?',
        answer:
          'Lists are compared by position. If an item is added at the start, all items after it move by one and count as different. “Compare in Text Diff” opens both bodies in the text comparison, which recognizes added lines.',
      },
      {
        question: 'Is it safe to use POST, PUT or DELETE?',
        answer:
          'Both servers really carry out the request. A DELETE removes the data on both sides. Use these methods only on systems where that does no harm.',
      },
      {
        question: 'What can I do about CORS errors?',
        answer:
          'Both servers have to allow requests from this site. If they do not, use the browser extension for desktop Chrome, which you can install from the error message. Then press “Retry with Extension”. From then on, the extension sends the requests to these servers; “Allowed Origins” lists them and removes them again. “Include Cookies” only works for these servers.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} Your browser or the extension sends the requests directly to the two servers you enter. The last 30 requests, with headers, stay in this browser until you press “Clear All” in the history. A link made with “Share State” contains the servers, headers and body, but no responses. ${PRIVACY['en-US'].secrets} ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '같은 요청을 두 서버에 보내고 응답의 차이를 보여 줍니다. 테스트 서버와 운영 서버를 비교할 때 쓸 수 있습니다.',
    steps: [
      '‘도메인 A’와 ‘도메인 B’에 두 서버를 입력합니다. 자주 쓰는 서버는 ‘도메인 프리셋’에 저장할 수 있습니다.',
      '메서드를 선택하고 경로를 입력합니다. ‘파라미터’, ‘헤더’, ‘바디 (JSON)’는 두 서버에 똑같이 적용됩니다.',
      '‘실행’을 누르면 값이 다른 필드가 표에 나타납니다. 서버마다 10초까지 응답을 기다립니다.',
    ],
    examples: [
      {
        title: '필드가 같은 두 응답 비교',
        text: '키 순서는 비교하지 않으므로 id는 같습니다. 숫자 10과 문자열 "10"은 다른 값입니다.',
        values: [
          ['도메인 A', RESPONSE_A],
          ['도메인 B', RESPONSE_B],
          ['경로', PATHS],
          ['A 값', VALUES_A],
          ['B 값', VALUES_B],
        ],
      },
    ],
    questions: [
      {
        question: '무엇을 비교하나요?',
        answer:
          '상태 코드와 바디를 비교합니다. JSON은 필드마다 비교하고, 다른 텍스트는 전체가 똑같아야 같다고 봅니다. 헤더와 응답 시간은 비교하지 않지만 양쪽의 헤더를 직접 볼 수는 있습니다.',
      },
      {
        question: '목록에 하나만 추가됐는데 왜 차이가 많이 나오나요?',
        answer:
          '목록은 같은 위치의 항목끼리 비교합니다. 맨 앞에 항목이 추가되면 뒤의 항목이 모두 한 자리씩 밀려 다르다고 나옵니다. ‘Text Diff로 비교’를 누르면 두 바디를 텍스트 비교 도구에서 열어 추가된 줄을 찾을 수 있습니다.',
      },
      {
        question: 'POST, PUT, DELETE를 써도 안전한가요?',
        answer:
          '두 서버가 요청을 실제로 처리합니다. DELETE를 보내면 양쪽의 데이터가 모두 삭제됩니다. 문제가 되지 않는 시스템에서만 쓰세요.',
      },
      {
        question: 'CORS 오류는 어떻게 해결하나요?',
        answer:
          '두 서버가 모두 이 사이트의 요청을 허용해야 합니다. 허용하지 않으면 데스크톱 Chrome용 확장 프로그램을 쓰세요. 오류 안내에서 설치한 뒤 ‘확장 프로그램으로 재시도’를 누르세요. 그때부터 이 서버로 가는 요청은 확장 프로그램이 보냅니다. ‘허용된 도메인’에서 서버 목록을 보고 지울 수 있습니다. ‘쿠키 포함’은 이 목록의 서버에만 적용됩니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} 요청은 브라우저나 확장 프로그램이 입력한 두 서버로 직접 보냅니다. 최근 요청 30개는 헤더까지 이 브라우저에 저장되며, 히스토리에서 ‘전체 삭제’를 눌러야 지워집니다. ‘상태 공유’로 만든 링크에는 서버, 헤더, 바디가 들어 있고 응답은 들어 있지 않습니다. ${PRIVACY['ko-KR'].secrets} ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      '同じリクエストを2つのサーバーに送り、レスポンスの違いを一覧にします。テスト環境と本番環境を比べるときなどに使えます。',
    steps: [
      '「ドメイン A」と「ドメイン B」に2つのサーバーを入力します。よく使うサーバーは「ドメインプリセット」に保存できます。',
      'メソッドを選び、パスを入力します。「パラメータ」「ヘッダー」「ボディ (JSON)」は両方のサーバーに同じものが使われます。',
      '「実行」を押すと、値の異なるフィールドが表に出ます。サーバーごとに10秒まで応答を待ちます。',
    ],
    examples: [
      {
        title: '同じフィールドを持つ2つのレスポンス',
        text: 'キーの順序は比べないため、idは同じです。数値の10と文字列の"10"は異なる値です。',
        values: [
          ['ドメイン A', RESPONSE_A],
          ['ドメイン B', RESPONSE_B],
          ['パス', PATHS],
          ['値 A', VALUES_A],
          ['値 B', VALUES_B],
        ],
      },
    ],
    questions: [
      {
        question: '何を比較しますか？',
        answer:
          'ステータスコードとボディです。JSONはフィールドごとに比べ、それ以外のテキストは全体が同一のときだけ同じとみなします。ヘッダーと応答時間は比較しませんが、両方のヘッダーを見ることはできます。',
      },
      {
        question: 'リストに1件増えただけで違いが多いのはなぜですか？',
        answer:
          'リストは同じ位置の項目どうしを比べます。先頭に1件増えると、後ろの項目がすべて1つずつずれて違うものになります。「Text Diffで比較」を押すと、両方のボディをテキスト比較で開き、追加された行を確認できます。',
      },
      {
        question: 'POST、PUT、DELETEを使っても安全ですか？',
        answer:
          '両方のサーバーがリクエストを実際に処理します。DELETEなら両方のデータが削除されます。問題のないシステムでだけ使ってください。',
      },
      {
        question: 'CORSエラーはどうすればよいですか？',
        answer:
          '両方のサーバーがこのサイトからのリクエストを許可している必要があります。許可していない場合は、デスクトップ版Chromeの拡張機能を使ってください。エラーの画面からインストールし、「拡張機能で再試行」を押します。その後、これらのサーバーへのリクエストは拡張機能が送ります。「許可されたドメイン」で一覧を確認し、削除できます。「Cookieを含める」はこれらのサーバーにだけ効きます。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}リクエストは、ブラウザまたは拡張機能が入力した2つのサーバーに直接送ります。最近の30件はヘッダーも含めてこのブラウザに保存され、履歴の「すべて削除」を押すまで残ります。「状態を共有」で作ったリンクにはサーバー、ヘッダー、ボディが含まれ、レスポンスは含まれません。${PRIVACY['ja-JP'].secrets}${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '把同一个请求发送到两个服务器，并列出响应之间的差异，例如用来比较测试环境和生产环境。',
    steps: [
      '在“域名 A”和“域名 B”中输入两个服务器。常用的服务器可以保存到“域名预设”。',
      '选择方法并输入路径。“参数”“请求头”“请求体 (JSON)”对两个服务器相同。',
      '点击“执行”，表格会列出所有不同的字段。每个服务器最多等待10秒。',
    ],
    examples: [
      {
        title: '字段相同的两个响应',
        text: '不比较键的顺序，所以id相同。数字10和文本"10"是不同的值。',
        values: [
          ['域名 A', RESPONSE_A],
          ['域名 B', RESPONSE_B],
          ['路径', PATHS],
          ['值 A', VALUES_A],
          ['值 B', VALUES_B],
        ],
      },
    ],
    questions: [
      {
        question: '具体比较什么？',
        answer:
          '比较状态码和响应体。JSON逐个字段比较，其他文本必须完全相同。不比较响应头和响应时间，但可以查看两边的响应头。',
      },
      {
        question: '列表只多了一项，为什么有很多差异？',
        answer:
          '列表按位置比较。如果在开头增加一项，后面的各项都会移动一位，因而都算不同。点击“在文本差异中比较”会用文本对比工具打开两个响应体，可以识别新增的行。',
      },
      {
        question: '使用POST、PUT或DELETE安全吗？',
        answer:
          '两个服务器都会真正执行请求。DELETE会删除两边的数据。请只在不会造成损失的系统上使用这些方法。',
      },
      {
        question: '出现CORS错误怎么办？',
        answer:
          '两个服务器都必须允许来自本网站的请求。如果不允许，请使用桌面版Chrome的扩展程序，可以从错误提示中安装，然后点击“使用扩展重试”。此后，发往这些服务器的请求由扩展程序发送。在“允许的域”中可以查看并移除它们。“包含 Cookie”只对这些服务器有效。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}请求由浏览器或扩展程序直接发送到您输入的两个服务器。最近30个请求连同请求头保存在此浏览器中，直到您在历史记录中点击“全部清除”。用“分享状态”生成的链接包含服务器、请求头和请求体，但不包含响应。${PRIVACY['zh-CN'].secrets}${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Envía la misma solicitud a dos servidores y muestra las diferencias entre sus respuestas, por ejemplo entre un entorno de pruebas y producción.',
    steps: [
      'Escribe los dos servidores en «Dominio A» y «Dominio B». Los que uses a menudo se pueden guardar en «Presets de dominio».',
      'Elige el método y escribe la ruta. «Parámetros», «Encabezados» y «Cuerpo (JSON)» son iguales para los dos servidores.',
      'Pulsa «Ejecutar». La tabla muestra todos los campos que difieren. Cada servidor tiene 10 segundos para responder.',
    ],
    examples: [
      {
        title: 'Dos respuestas con los mismos campos',
        text: 'El orden de las claves no importa, así que id es igual. El número 10 y el texto "10" son distintos.',
        values: [
          ['Dominio A', RESPONSE_A],
          ['Dominio B', RESPONSE_B],
          ['Ruta', PATHS],
          ['Valor A', VALUES_A],
          ['Valor B', VALUES_B],
        ],
      },
    ],
    questions: [
      {
        question: '¿Qué se compara exactamente?',
        answer:
          'El código de estado y el cuerpo. El JSON se compara campo por campo; cualquier otro texto tiene que ser idéntico. Los encabezados y los tiempos de respuesta no se comparan, pero puedes ver los encabezados de ambos lados.',
      },
      {
        question: '¿Por qué un elemento nuevo causa tantas diferencias?',
        answer:
          'Las listas se comparan por posición. Si se añade un elemento al principio, todos los siguientes se desplazan uno y cuentan como distintos. «Comparar en Text Diff» abre los dos cuerpos en el comparador de texto, que reconoce las líneas añadidas.',
      },
      {
        question: '¿Es seguro usar POST, PUT o DELETE?',
        answer:
          'Los dos servidores ejecutan realmente la solicitud. Un DELETE borra los datos en ambos lados. Usa estos métodos solo en sistemas donde no cause daños.',
      },
      {
        question: '¿Qué hago con los errores de CORS?',
        answer:
          'Los dos servidores deben permitir solicitudes desde este sitio. Si no lo hacen, usa la extensión para Chrome de escritorio, que puedes instalar desde el mensaje de error. Después pulsa «Reintentar con extensión». Desde entonces, la extensión envía las solicitudes a estos servidores; «Dominios permitidos» los muestra y permite quitarlos. «Incluir Cookies» solo funciona con estos servidores.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} Tu navegador o la extensión envía las solicitudes directamente a los dos servidores que indiques. Las últimas 30, con encabezados, quedan en este navegador hasta que pulses «Borrar todo» en el historial. Un enlace creado con «Compartir estado» contiene los servidores, los encabezados y el cuerpo, pero no las respuestas. ${PRIVACY['es-ES'].secrets} ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
