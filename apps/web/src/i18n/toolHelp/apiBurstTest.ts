import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const TIMES = '100, 100, 100, 100, 1100 ms';
const [AVERAGE, P50, P95] = ['300 ms', '100 ms', '900 ms'];

export const apiBurstTestHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Sends many requests to an HTTP address from your browser and measures how fast they are answered and how many fail. Use it for a quick check of your own API.',
    steps: [
      'Enter the address and the method. Add parameters, headers and a body if you need them.',
      'Under “Load Configuration”, set “Concurrency” and either a number of requests or a duration. “Rate Limit” slows the test down.',
      'Press “Run” and confirm that you may test this server. “Stop” ends the test early. Save the results as JSON or CSV.',
    ],
    examples: [
      {
        title: 'Why the average is not enough',
        text: 'One slow request out of five triples the average, although most are fast. p50 is the middle value, and p95 is the time within which about 95% of the requests are answered.',
        values: [
          ['Response times', TIMES],
          ['Average', AVERAGE],
          ['p50', P50],
          ['p95', P95],
        ],
      },
    ],
    questions: [
      {
        question: 'Which servers may I test?',
        answer:
          'Only your own, or those whose owner has given you permission. A load test without permission can disturb the service, break its terms of use and be illegal. The requests come from your IP address, which the server can see. Hosting providers may have rules for load tests too.',
      },
      {
        question: 'What are the limits of a test?',
        answer:
          'At most 10,000 requests or 60 seconds, and 1,000 requests per second. The body may have 1 MB. “Concurrency” goes up to 6, because browsers open no more HTTP/1.1 connections to one server. “HTTP/2 Mode” raises this to 50, but only helps if the server supports HTTP/2.',
      },
      {
        question: 'Why do hey or wrk show better numbers?',
        answer:
          'The browser adds work of its own, and requests may wait in its queue, which counts as response time here. Tabs in the background are slowed down, so keep this one visible. For capacity planning, use a command-line tool; “Copy hey CLI Command” gives you a matching command.',
      },
      {
        question: 'Why are all requests blocked by CORS?',
        answer:
          'Without the browser extension, the server has to allow requests from this site. Blocked requests can still reach the server and cause load. Some headers and methods also make the browser send an extra OPTIONS request; the tool warns you about that.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} Your browser or the extension sends the requests directly to the server you enter. The settings are saved in this browser until you press “Reset Tool”. A link made with “Share State” contains the address, parameters and body, but not the headers. ${PRIVACY['en-US'].secrets} ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '브라우저에서 한 HTTP 주소로 요청을 여러 번 보내 응답 속도와 실패 비율을 측정합니다. 직접 운영하는 API를 간단히 점검할 때 쓰세요.',
    steps: [
      '주소와 메서드를 입력합니다. 필요하면 파라미터, 헤더, 바디를 추가합니다.',
      '‘부하 설정’에서 ‘동시 요청 수’를 정하고, 요청 수나 지속 시간 중 하나를 정합니다. ‘속도 제한’으로 요청 속도를 낮출 수 있습니다.',
      '‘실행’을 누르고 이 서버를 테스트할 권한이 있다고 확인합니다. ‘중지’를 누르면 바로 끝납니다. 결과는 JSON이나 CSV로 저장합니다.',
    ],
    examples: [
      {
        title: '평균만 보면 안 되는 이유',
        text: '대부분 빠른데도 5개 중 느린 요청 1개 때문에 평균이 3배가 됩니다. p50은 가운데 값이고, p95는 요청의 약 95%가 응답을 받은 시간입니다.',
        values: [
          ['응답 시간', TIMES],
          ['평균', AVERAGE],
          ['p50', P50],
          ['p95', P95],
        ],
      },
    ],
    questions: [
      {
        question: '어떤 서버를 테스트해도 되나요?',
        answer:
          '직접 운영하는 서버나 소유자가 허락한 서버만 테스트하세요. 허락 없는 부하 테스트는 서비스를 방해하고 이용 약관이나 법을 어길 수 있습니다. 요청은 사용자의 IP 주소에서 나가며 서버가 그 주소를 볼 수 있습니다. 호스팅 업체에 부하 테스트 규정이 있는지도 확인하세요.',
      },
      {
        question: '테스트에 어떤 제한이 있나요?',
        answer:
          '최대 요청 10,000개 또는 60초이고, 초당 1,000개까지 보낼 수 있습니다. 바디는 1MB까지입니다. 브라우저가 서버 하나에 HTTP/1.1 연결을 6개까지만 열기 때문에 ‘동시 요청 수’도 6이 최대입니다. ‘HTTP/2 모드’를 켜면 50까지 늘어나지만 서버가 HTTP/2를 지원해야 효과가 있습니다.',
      },
      {
        question: 'hey나 wrk에서는 왜 더 좋은 수치가 나오나요?',
        answer:
          '브라우저가 처리하는 시간이 더해지고, 브라우저 대기열에서 기다린 시간도 응답 시간에 들어갑니다. 백그라운드 탭은 느려지니 이 탭을 계속 띄워 두세요. 용량을 계획할 때는 명령줄 도구를 쓰세요. ‘hey CLI 명령어 복사’를 누르면 같은 조건의 명령어를 얻을 수 있습니다.',
      },
      {
        question: '모든 요청이 왜 CORS로 차단되나요?',
        answer:
          '확장 프로그램이 없으면 서버가 이 사이트의 요청을 허용해야 합니다. 차단된 요청도 서버에 도착해 부하를 줄 수 있습니다. 일부 헤더와 메서드를 쓰면 브라우저가 OPTIONS 요청을 추가로 보내며, 이때 도구에 경고가 표시됩니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} 요청은 브라우저나 확장 프로그램이 입력한 서버로 직접 보냅니다. 설정은 ‘도구 초기화’를 누를 때까지 이 브라우저에 저장됩니다. ‘상태 공유’로 만든 링크에는 주소, 파라미터, 바디가 들어 있고 헤더는 들어 있지 않습니다. ${PRIVACY['ko-KR'].secrets} ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'ブラウザから1つのHTTPアドレスに多数のリクエストを送り、応答の速さと失敗の割合を測ります。自分のAPIを手早く確認するときに使ってください。',
    steps: [
      'アドレスとメソッドを入力します。必要ならパラメータ、ヘッダー、ボディを追加します。',
      '「負荷設定」で「同時接続数」と、リクエスト数または期間を決めます。「レート制限」で送る速さを抑えられます。',
      '「実行」を押し、このサーバーをテストする許可があることを確認します。「停止」で途中終了できます。結果はJSONかCSVで保存します。',
    ],
    examples: [
      {
        title: '平均だけでは不十分な理由',
        text: 'ほとんどが速くても、5件のうち1件が遅いだけで平均は3倍になります。p50は中央の値、p95は約95%のリクエストが応答を受け取った時間です。',
        values: [
          ['応答時間', TIMES],
          ['平均', AVERAGE],
          ['p50', P50],
          ['p95', P95],
        ],
      },
    ],
    questions: [
      {
        question: 'どのサーバーをテストしてもよいですか？',
        answer:
          '自分のサーバーか、所有者が許可したサーバーだけです。無許可の負荷テストはサービスを妨げ、利用規約や法律に違反するおそれがあります。リクエストは自分のIPアドレスから送られ、サーバーからそのアドレスが見えます。ホスティング業者の負荷テストに関する規定も確認してください。',
      },
      {
        question: 'テストの上限はどのくらいですか？',
        answer:
          '最大で10,000リクエストまたは60秒、毎秒1,000リクエストまでです。ボディは1MBまでです。ブラウザが1つのサーバーに開くHTTP/1.1接続は6本までなので、「同時接続数」も6が上限です。「HTTP/2モード」をオンにすると50まで増やせますが、サーバーがHTTP/2に対応している必要があります。',
      },
      {
        question: 'heyやwrkのほうが良い数値になるのはなぜですか？',
        answer:
          'ブラウザ自体の処理が加わり、ブラウザの待ち行列で待った時間もここでは応答時間に含まれるためです。バックグラウンドのタブは遅くなるので、このタブを表示したままにしてください。容量の計画にはコマンドラインツールを使います。「hey CLIコマンドをコピー」で同じ条件のコマンドを得られます。',
      },
      {
        question: 'すべてCORSでブロックされるのはなぜですか？',
        answer:
          '拡張機能がない場合、サーバーがこのサイトからのリクエストを許可している必要があります。ブロックされたリクエストもサーバーに届き、負荷になることがあります。一部のヘッダーやメソッドでは、ブラウザがOPTIONSリクエストを余分に送ります。その場合はツールが警告を表示します。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}リクエストは、ブラウザまたは拡張機能が入力先のサーバーに直接送ります。設定は「ツールをリセット」を押すまでこのブラウザに保存されます。「状態を共有」で作ったリンクにはアドレス、パラメータ、ボディが含まれ、ヘッダーは含まれません。${PRIVACY['ja-JP'].secrets}${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '从浏览器向一个HTTP地址发送大量请求，测量响应速度和失败比例。适合快速检查您自己的API。',
    steps: [
      '输入地址和方法。需要时添加参数、请求头和请求体。',
      '在“负载配置”中设置“并发数”，再设置请求数或持续时间。“速率限制”可以降低发送速度。',
      '点击“运行”，并确认您有权测试该服务器。点击“停止”可提前结束。结果可保存为JSON或CSV。',
    ],
    examples: [
      {
        title: '为什么只看平均值不够',
        text: '虽然大多数请求很快，但5个中有1个慢，平均值就变成3倍。p50是中间值，p95是约95%的请求得到响应所用的时间。',
        values: [
          ['响应时间', TIMES],
          ['平均', AVERAGE],
          ['p50', P50],
          ['p95', P95],
        ],
      },
    ],
    questions: [
      {
        question: '可以测试哪些服务器？',
        answer:
          '只能测试您自己的服务器，或所有者已允许测试的服务器。未经许可的负载测试可能干扰服务，违反使用条款甚至法律。请求从您的IP地址发出，服务器可以看到该地址。也请查看托管服务商对负载测试的规定。',
      },
      {
        question: '测试有哪些限制？',
        answer:
          '最多10,000个请求或60秒，每秒最多1,000个请求。请求体最大1MB。浏览器对同一服务器最多打开6个HTTP/1.1连接，所以“并发数”最大为6。打开“HTTP/2模式”后可达50，但只有服务器支持HTTP/2才有效果。',
      },
      {
        question: '为什么hey或wrk的数据更好？',
        answer:
          '浏览器本身有额外开销，而且请求在浏览器队列中等待的时间在这里也算作响应时间。后台标签页会变慢，请保持本标签页可见。做容量规划时请使用命令行工具，“复制 hey CLI 命令”可以得到条件相同的命令。',
      },
      {
        question: '为什么所有请求都被CORS阻止？',
        answer:
          '没有浏览器扩展程序时，服务器必须允许来自本网站的请求。被阻止的请求仍可能到达服务器并产生负载。使用某些请求头和方法时，浏览器还会额外发送OPTIONS请求，这时工具会显示警告。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}请求由浏览器或扩展程序直接发送到您输入的服务器。设置会保存在此浏览器中，直到您点击“重置工具”。用“分享状态”生成的链接包含地址、参数和请求体，但不包含请求头。${PRIVACY['zh-CN'].secrets}${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Envía muchas solicitudes a una dirección HTTP desde tu navegador y mide la rapidez de las respuestas y cuántas fallan. Sirve para una comprobación rápida de tu propia API.',
    steps: [
      'Escribe la dirección y el método. Añade parámetros, encabezados y un cuerpo si los necesitas.',
      'En «Configuración de carga», ajusta la «Concurrencia» y un número de solicitudes o una duración. «Límite de tasa» reduce la velocidad.',
      'Pulsa «Ejecutar» y confirma que puedes probar este servidor. «Detener» termina la prueba antes. Guarda los resultados como JSON o CSV.',
    ],
    examples: [
      {
        title: 'Por qué no basta con el promedio',
        text: 'Una solicitud lenta de cada cinco triplica el promedio, aunque la mayoría sean rápidas. p50 es el valor central y p95 es el tiempo en el que se responde alrededor del 95 % de las solicitudes.',
        values: [
          ['Tiempos de respuesta', TIMES],
          ['Promedio', AVERAGE],
          ['p50', P50],
          ['p95', P95],
        ],
      },
    ],
    questions: [
      {
        question: '¿Qué servidores puedo probar?',
        answer:
          'Solo los tuyos o aquellos cuyo propietario te haya dado permiso. Una prueba de carga sin permiso puede perturbar el servicio, incumplir sus condiciones y ser ilegal. Las solicitudes salen de tu dirección IP, que el servidor puede ver. Tu proveedor de alojamiento también puede tener normas al respecto.',
      },
      {
        question: '¿Qué límites tiene una prueba?',
        answer:
          'Como máximo 10 000 solicitudes o 60 segundos, y 1000 solicitudes por segundo. El cuerpo puede tener 1 MB. La «Concurrencia» llega a 6, porque los navegadores no abren más conexiones HTTP/1.1 con un servidor. «Modo HTTP/2» la sube a 50, pero solo ayuda si el servidor admite HTTP/2.',
      },
      {
        question: '¿Por qué hey o wrk dan cifras más favorables?',
        answer:
          'El navegador añade su propio trabajo, y las solicitudes pueden esperar en su cola, lo que aquí cuenta como tiempo de respuesta. Las pestañas en segundo plano van más lentas, así que mantén esta visible. Para planificar la capacidad, usa una herramienta de línea de comandos; «Copiar comando hey CLI» te da un comando equivalente.',
      },
      {
        question: '¿Por qué CORS bloquea todas las solicitudes?',
        answer:
          'Sin la extensión del navegador, el servidor debe permitir solicitudes desde este sitio. Las bloqueadas pueden llegar igualmente al servidor y causar carga. Algunos encabezados y métodos hacen además que el navegador envíe una solicitud OPTIONS adicional; la herramienta te avisa de ello.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} Tu navegador o la extensión envía las solicitudes directamente al servidor que indiques. La configuración queda guardada en este navegador hasta que pulses «Restablecer herramienta». Un enlace creado con «Compartir estado» contiene la dirección, los parámetros y el cuerpo, pero no los encabezados. ${PRIVACY['es-ES'].secrets} ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
