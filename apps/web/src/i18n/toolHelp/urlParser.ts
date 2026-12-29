import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const URL_TEXT =
  'https://shop.example:8443/search?q=red+shoes&size=42&tag=new&tag=50%25#top';
const [PROTOCOL, HOST, PATH, FRAGMENT] = [
  'https',
  'shop.example:8443',
  '/search',
  'top',
];
const PARAMETERS = `q = red shoes
size = 42
tag = new
tag = 50%`;

export const urlParserHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Splits a URL into protocol, host, path and fragment and lists its query parameters in a table, decoded or as they are written.',
    steps: [
      'Paste an address or only its query string under “URL or Query String”.',
      'Use “Show decoded values” and “Show raw values” to choose how the values are shown. “Encoded” marks values that look different in the URL.',
      'Copy single parts and values, or all parameters with “Copy query string”.',
    ],
    examples: [
      {
        title: 'Take a search address apart',
        text: 'The + is read as a space and %25 as a percent sign.',
        values: [
          ['URL or Query String', URL_TEXT],
          ['Protocol', PROTOCOL],
          ['Host', HOST],
          ['Path', PATH],
          ['Parameters', PARAMETERS],
          ['Fragment', FRAGMENT],
        ],
      },
    ],
    questions: [
      {
        question: 'What can I paste?',
        answer:
          'Addresses with http:// or https://, addresses without them such as example.com/?a=1, which are read as https, and query strings such as ?a=1&b=2. The port is shown with the host, except when it is the usual one for the protocol. A user name and password in the address are not shown.',
      },
      {
        question: 'Why is my plus sign shown as a space?',
        answer:
          'In query strings + stands for a space, because HTML forms write it that way. A real plus sign has to be written as %2B. With “Show raw values” you see the value as it is in the URL.',
      },
      {
        question: 'What if a parameter appears twice?',
        answer:
          'Both are valid, and the tool lists each one in its own row. Which one counts is up to the server: some take the first, some the last and some all of them as a list.',
      },
      {
        question: 'Is the part after # sent to the server?',
        answer:
          'No. The browser keeps the fragment for itself, for example to scroll to a heading. Scripts in the page can read it.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} The address is not opened. ${PRIVACY['en-US'].saved} ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      'URL을 프로토콜, 호스트, 경로, 프래그먼트로 나누고 쿼리 파라미터를 표로 보여 줍니다. 값은 디코딩된 형태나 원문 그대로 볼 수 있습니다.',
    steps: [
      '‘URL 또는 Query String’에 주소나 쿼리 스트링을 붙여넣습니다.',
      '‘Decode된 값 표시’와 ‘Raw 값 표시’로 값을 보는 방식을 고릅니다. URL에 적힌 모습과 다른 값에는 ‘인코딩됨’이 붙습니다.',
      '각 부분이나 값을 하나씩 복사하거나 ‘Query String 복사’로 모든 파라미터를 복사합니다.',
    ],
    examples: [
      {
        title: '검색 주소 분석',
        text: '+는 공백으로, %25는 퍼센트 기호로 읽습니다.',
        values: [
          ['URL 또는 Query String', URL_TEXT],
          ['Protocol', PROTOCOL],
          ['Host', HOST],
          ['Path', PATH],
          ['파라미터', PARAMETERS],
          ['Fragment', FRAGMENT],
        ],
      },
    ],
    questions: [
      {
        question: '어떤 형식을 붙여넣을 수 있나요?',
        answer:
          'http://나 https://로 시작하는 주소, example.com/?a=1처럼 프로토콜이 없는 주소(https로 읽음), ?a=1&b=2 같은 쿼리 스트링입니다. 포트는 호스트와 함께 표시되고, 프로토콜의 기본 포트이면 생략됩니다. 주소에 든 사용자 이름과 비밀번호는 표시하지 않습니다.',
      },
      {
        question: '더하기 기호가 왜 공백으로 나오나요?',
        answer:
          'HTML 폼이 공백을 +로 쓰기 때문에 쿼리 스트링에서 +는 공백을 뜻합니다. 실제 더하기 기호는 %2B로 써야 합니다. ‘Raw 값 표시’를 켜면 URL에 적힌 값을 그대로 볼 수 있습니다.',
      },
      {
        question: '같은 파라미터가 2번 나오면 어떻게 되나요?',
        answer:
          '올바른 URL이며, 이 도구는 각각 다른 행에 보여 줍니다. 어느 값을 쓸지는 서버에 달려 있습니다. 첫 값을 쓰는 서버도 있고, 마지막 값을 쓰거나 전부 목록으로 읽는 서버도 있습니다.',
      },
      {
        question: '# 뒤의 내용도 서버로 전송되나요?',
        answer:
          '아니요. 프래그먼트는 브라우저만 쓰는 값입니다. 예를 들어 해당 제목으로 스크롤할 때 씁니다. 페이지의 스크립트는 읽을 수 있습니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} 입력한 주소로 접속하지도 않습니다. ${PRIVACY['ko-KR'].saved} ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'URLをプロトコル、ホスト、パス、フラグメントに分け、クエリパラメータを表にします。値はデコードした形でも、書かれたままの形でも表示できます。',
    steps: [
      '「URLまたはQuery String」にアドレスまたはクエリ文字列を貼り付けます。',
      '「Decodeされた値を表示」と「Raw値を表示」で値の表示方法を選びます。URLでの表記と異なる値には「エンコード済み」と付きます。',
      '各部分や値を1つずつコピーするか、「Query Stringをコピー」ですべてのパラメータをコピーします。',
    ],
    examples: [
      {
        title: '検索のアドレスを分解する',
        text: '+はスペース、%25はパーセント記号として読みます。',
        values: [
          ['URLまたはQuery String', URL_TEXT],
          ['Protocol', PROTOCOL],
          ['Host', HOST],
          ['Path', PATH],
          ['パラメータ', PARAMETERS],
          ['Fragment', FRAGMENT],
        ],
      },
    ],
    questions: [
      {
        question: 'どのような形式を貼り付けられますか？',
        answer:
          'http://やhttps://で始まるアドレス、example.com/?a=1のようにプロトコルのないアドレス（httpsとして読みます）、?a=1&b=2のようなクエリ文字列です。ポートはホストと一緒に表示され、プロトコルの標準ポートなら省かれます。アドレスに含まれるユーザー名とパスワードは表示しません。',
      },
      {
        question: 'プラス記号がスペースになるのはなぜですか？',
        answer:
          'HTMLフォームがスペースを+と書くため、クエリ文字列の+はスペースを表します。本当のプラス記号は%2Bと書く必要があります。「Raw値を表示」をオンにすると、URLに書かれたままの値を確認できます。',
      },
      {
        question: '同じパラメータが2回あるとどうなりますか？',
        answer:
          'URLとして正しく、このツールではそれぞれ別の行に表示します。どの値を使うかはサーバー次第で、最初の値、最後の値、すべてをリストとして読むものがあります。',
      },
      {
        question: '#より後ろもサーバーに送られますか？',
        answer:
          'いいえ。フラグメントはブラウザだけが使います。たとえば該当する見出しまでスクロールするときに使います。ページ内のスクリプトからは読めます。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}入力したアドレスを開くこともありません。${PRIVACY['ja-JP'].saved}${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '将URL拆分为协议、主机、路径和片段，并用表格列出查询参数。参数值可以显示解码后的形式，也可以显示原文。',
    steps: [
      '将地址或查询字符串粘贴到“URL或Query String”。',
      '用“显示Decode值”和“显示Raw值”选择显示方式。与URL中写法不同的值会标上“已编码”。',
      '逐个复制各部分和参数值，或用“复制Query String”复制全部参数。',
    ],
    examples: [
      {
        title: '拆解搜索地址',
        text: '+读作空格，%25读作百分号。',
        values: [
          ['URL或Query String', URL_TEXT],
          ['Protocol', PROTOCOL],
          ['Host', HOST],
          ['Path', PATH],
          ['参数', PARAMETERS],
          ['Fragment', FRAGMENT],
        ],
      },
    ],
    questions: [
      {
        question: '可以粘贴哪些内容？',
        answer:
          '以http://或https://开头的地址、example.com/?a=1这样没有协议的地址（按https读取），以及?a=1&b=2这样的查询字符串。端口与主机一起显示，如果是协议的默认端口则省略。地址中的用户名和密码不会显示。',
      },
      {
        question: '为什么加号显示成空格？',
        answer:
          'HTML表单把空格写成+，所以查询字符串中的+表示空格。真正的加号要写成%2B。勾选“显示Raw值”可以看到URL中的原始写法。',
      },
      {
        question: '同一个参数出现两次会怎样？',
        answer:
          '这是有效的URL，本工具会分行列出。采用哪个值由服务器决定：有的取第一个，有的取最后一个，有的全部读成列表。',
      },
      {
        question: '#后面的内容会发送到服务器吗？',
        answer:
          '不会。片段只由浏览器自己使用，例如滚动到某个标题。页面中的脚本可以读取它。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}本工具也不会打开该地址。${PRIVACY['zh-CN'].saved}${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Divide una URL en protocolo, host, ruta y fragmento y muestra sus parámetros de consulta en una tabla, decodificados o tal como están escritos.',
    steps: [
      'Pega una dirección, o solo su cadena de consulta, en «URL o Query String».',
      'Usa «Mostrar valores decodificados» y «Mostrar valores raw» para elegir cómo se ven los valores. «Codificado» marca los que se escriben de otra forma en la URL.',
      'Copia partes y valores sueltos, o todos los parámetros con «Copiar Query String».',
    ],
    examples: [
      {
        title: 'Analizar la dirección de una búsqueda',
        text: 'El + se lee como un espacio y %25 como un signo de porcentaje.',
        values: [
          ['URL o Query String', URL_TEXT],
          ['Protocol', PROTOCOL],
          ['Host', HOST],
          ['Path', PATH],
          ['Parámetros', PARAMETERS],
          ['Fragment', FRAGMENT],
        ],
      },
    ],
    questions: [
      {
        question: '¿Qué puedo pegar?',
        answer:
          'Direcciones con http:// o https://, direcciones sin protocolo como example.com/?a=1, que se leen como https, y cadenas de consulta como ?a=1&b=2. El puerto se muestra junto al host, salvo si es el habitual del protocolo. El usuario y la contraseña de la dirección no se muestran.',
      },
      {
        question: '¿Por qué el signo más aparece como espacio?',
        answer:
          'En las cadenas de consulta, + representa un espacio, porque así lo escriben los formularios HTML. Un signo más real se escribe %2B. Con «Mostrar valores raw» ves el valor tal como está en la URL.',
      },
      {
        question: '¿Y si un parámetro aparece dos veces?',
        answer:
          'Es válido, y la herramienta muestra cada uno en su propia fila. El servidor decide cuál cuenta: unos toman el primero, otros el último y otros todos como una lista.',
      },
      {
        question: '¿Se envía al servidor lo que va después de #?',
        answer:
          'No. El navegador se guarda el fragmento, por ejemplo para desplazarse hasta un título. Los scripts de la página sí pueden leerlo.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} La dirección no se abre. ${PRIVACY['es-ES'].saved} ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
