import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const TEXT = 'Café 한글 👍🏽';
const [CHARACTERS, NO_SPACES, WORDS, LINES, BYTES] = [
  '9',
  '7',
  '3',
  '1',
  '21',
];

export const stringLengthHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Counts the characters, words, lines and UTF-8 bytes of a text while you type.',
    steps: [
      'Type or paste text under “Input”. You can also press “Upload File” for a text file of up to 10 MB, or “Load from URL”.',
      'Read the counts under “Statistics”. “Without Spaces” leaves out spaces, tabs and line breaks.',
    ],
    examples: [
      {
        title: 'Characters and bytes differ',
        text: 'In UTF-8 the é takes 2 bytes, each Korean letter 3 and the emoji with its skin tone 8. All others take 1.',
        values: [
          ['Input', TEXT],
          ['Characters', CHARACTERS],
          ['Without Spaces', NO_SPACES],
          ['Words', WORDS],
          ['Lines', LINES],
          ['Bytes (UTF-8)', BYTES],
        ],
      },
    ],
    questions: [
      {
        question: 'Do I need characters or bytes?',
        answer:
          'Limits for people, such as those of forms and posts, are usually given in characters. Limits of storage and protocols are often given in bytes. English letters take 1 byte in UTF-8, letters with accents usually 2, most Chinese, Japanese and Korean characters 3 and emoji 4 or more.',
      },
      {
        question: 'Why does my program report another length?',
        answer:
          'This tool counts what a reader sees as one character. Many programming languages count smaller units: in JavaScript, "👍🏽".length is 4, but here it is 1 character. Some services also count emoji or Chinese characters as 2, so check their own rules.',
      },
      {
        question: 'How are words and lines counted?',
        answer:
          'A word is everything between spaces or line breaks. Chinese and Japanese text is written without spaces, so a whole sentence can count as one word. A line break at the end adds one more, empty line.',
      },
      {
        question: 'Why does loading from a URL fail?',
        answer:
          'Your browser only lets this page read a file if its server allows that with CORS headers, and many servers do not. Download the file instead and open it with “Upload File”.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} With “Load from URL”, your browser requests the address from that server directly. The text is saved in this browser until you press “Reset Tool”, and a link made with “Share State” contains it. ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '입력하는 동안 텍스트의 문자, 단어, 줄, UTF-8 바이트 수를 계산합니다.',
    steps: [
      '‘입력’에 텍스트를 입력하거나 붙여넣습니다. ‘파일 업로드’로 10MB 이하의 텍스트 파일을 열거나 ‘URL에서 로드’를 쓸 수도 있습니다.',
      '‘통계’에서 결과를 확인합니다. ‘공백 제외’는 공백, 탭, 줄바꿈을 뺀 문자 수입니다.',
    ],
    examples: [
      {
        title: '문자 수와 바이트 수의 차이',
        text: 'UTF-8에서 é는 2바이트, 한글은 한 글자에 3바이트, 피부색이 있는 이모지는 8바이트입니다. 나머지는 1바이트입니다.',
        values: [
          ['입력', TEXT],
          ['문자 수', CHARACTERS],
          ['공백 제외', NO_SPACES],
          ['단어 수', WORDS],
          ['줄 수', LINES],
          ['바이트 (UTF-8)', BYTES],
        ],
      },
    ],
    questions: [
      {
        question: '글자 수와 바이트 수 중 무엇을 봐야 하나요?',
        answer:
          '입력 양식이나 게시글처럼 사람이 쓰는 글의 제한은 보통 글자 수로, 저장 공간이나 통신 규격의 제한은 바이트로 정하는 경우가 많습니다. UTF-8에서 영문자는 1바이트, 악센트가 있는 문자는 대개 2바이트, 한글과 대부분의 한자, 일본어 문자는 3바이트, 이모지는 4바이트 이상입니다.',
      },
      {
        question: '프로그램에서 구한 길이와 왜 다른가요?',
        answer:
          '이 도구는 눈에 보이는 글자를 하나로 셉니다. 많은 프로그래밍 언어는 더 작은 단위로 셉니다. JavaScript에서 "👍🏽".length는 4이지만 여기서는 1글자입니다. 한글이나 이모지를 2글자로 계산하는 서비스도 있으니 해당 서비스의 기준을 확인하세요.',
      },
      {
        question: '단어 수와 줄 수는 어떻게 세나요?',
        answer:
          '공백이나 줄바꿈으로 나뉜 부분을 단어 하나로 셉니다. 한국어는 어절 수와 같습니다. 띄어 쓰지 않는 중국어나 일본어는 문장 전체가 1단어로 나올 수 있습니다. 끝에 줄바꿈이 있으면 빈 줄 하나가 더해집니다.',
      },
      {
        question: 'URL에서 왜 불러오지 못하나요?',
        answer:
          '파일이 있는 서버가 CORS 헤더로 허용해야 브라우저가 이 페이지에서 그 파일을 읽게 해 주는데, 허용하지 않는 서버가 많습니다. 파일을 내려받은 뒤 ‘파일 업로드’로 여세요.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} ‘URL에서 로드’를 쓰면 브라우저가 그 주소의 서버에 직접 요청합니다. 텍스트는 ‘도구 초기화’를 누를 때까지 이 브라우저에 저장되고, ‘상태 공유’로 만든 링크에도 들어갑니다. ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      '入力中のテキストの文字数、単語数、行数、UTF-8のバイト数を数えます。',
    steps: [
      '「入力」にテキストを入力するか貼り付けます。「ファイルをアップロード」で10MBまでのテキストファイルを開くことも、「URLから読み込み」を使うこともできます。',
      '「統計」で結果を確認します。「文字数（空白除く）」はスペース、タブ、改行を除いた数です。',
    ],
    examples: [
      {
        title: '文字数とバイト数の違い',
        text: 'UTF-8では、éは2バイト、ハングルは1文字3バイト、肌の色が付いた絵文字は8バイトです。ほかは1バイトです。',
        values: [
          ['入力', TEXT],
          ['文字数', CHARACTERS],
          ['文字数（空白除く）', NO_SPACES],
          ['単語数', WORDS],
          ['行数', LINES],
          ['バイト数（UTF-8）', BYTES],
        ],
      },
    ],
    questions: [
      {
        question: '文字数とバイト数のどちらを見ればよいですか？',
        answer:
          'フォームや投稿のように人が書く文章の上限は文字数、保存領域や通信規格の上限はバイト数で決まっていることが多いです。UTF-8では英字が1バイト、アクセント付きの文字がたいてい2バイト、ひらがな、カタカナ、ほとんどの漢字が3バイト、絵文字が4バイト以上です。',
      },
      {
        question: 'プログラムで調べた長さと違うのはなぜですか？',
        answer:
          'このツールは、目に見える1文字を1と数えます。多くのプログラミング言語はもっと小さい単位で数えます。JavaScriptでは"👍🏽".lengthは4ですが、ここでは1文字です。全角文字や絵文字を2文字と数えるサービスもあるので、そのサービスの基準を確認してください。',
      },
      {
        question: '単語数と行数はどう数えますか？',
        answer:
          'スペースや改行で区切られた部分を1単語とします。日本語や中国語はスペースで区切らないため、1つの文全体が1単語になることがあります。末尾に改行があると、空の行が1行増えます。',
      },
      {
        question: 'URLから読み込めないのはなぜですか？',
        answer:
          'ファイルのあるサーバーがCORSヘッダーで許可していないと、ブラウザはこのページにファイルを読ませません。許可していないサーバーは多くあります。ファイルをダウンロードして「ファイルをアップロード」で開いてください。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}「URLから読み込み」では、ブラウザがそのアドレスのサーバーに直接リクエストします。テキストは「ツールをリセット」を押すまでこのブラウザに保存され、「状態を共有」で作ったリンクにも含まれます。${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about: '在您输入时统计文本的字符数、单词数、行数和UTF-8字节数。',
    steps: [
      '在“输入”中输入或粘贴文本。也可以用“上传文件”打开不超过10 MB的文本文件，或使用“从URL加载”。',
      '在“统计”中查看结果。“字符数（不含空格）”不计空格、制表符和换行。',
    ],
    examples: [
      {
        title: '字符数与字节数的区别',
        text: '在UTF-8中，é占2个字节，每个韩文字占3个字节，带肤色的表情符号占8个字节，其余各占1个字节。',
        values: [
          ['输入', TEXT],
          ['字符数', CHARACTERS],
          ['字符数（不含空格）', NO_SPACES],
          ['单词数', WORDS],
          ['行数', LINES],
          ['字节数（UTF-8）', BYTES],
        ],
      },
    ],
    questions: [
      {
        question: '应该看字符数还是字节数？',
        answer:
          '表单、帖子等给人写的内容，限制通常按字符数计算；存储和协议的限制常常按字节数计算。在UTF-8中，英文字母占1个字节，带重音的字母一般占2个，大多数汉字、日文和韩文字符占3个，表情符号占4个或更多。',
      },
      {
        question: '为什么和程序得到的长度不同？',
        answer:
          '本工具把读者看到的一个字符算作1。许多编程语言按更小的单位计算：在JavaScript中"👍🏽".length是4，在这里是1个字符。有些服务把汉字或表情符号算作2个字符，请以该服务的规则为准。',
      },
      {
        question: '单词数和行数怎样计算？',
        answer:
          '用空格或换行隔开的部分算作一个单词。中文和日文不用空格分词，所以整句话可能只算1个单词。末尾有换行时，会多算一个空行。',
      },
      {
        question: '为什么无法从URL加载？',
        answer:
          '只有文件所在的服务器通过CORS响应头允许时，浏览器才让本页面读取该文件，而许多服务器并不允许。请先下载文件，再用“上传文件”打开。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}使用“从URL加载”时，浏览器会直接向该地址的服务器发送请求。文本会保存在此浏览器中，直到您点击“重置工具”；用“分享状态”生成的链接也包含该文本。${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Cuenta los caracteres, palabras, líneas y bytes UTF-8 de un texto mientras escribes.',
    steps: [
      'Escribe o pega el texto en «Entrada». También puedes usar «Subir archivo» para un archivo de texto de hasta 10 MB, o «Cargar desde URL».',
      'Consulta los totales en «Estadísticas». «Caracteres (sin espacios)» no cuenta espacios, tabuladores ni saltos de línea.',
    ],
    examples: [
      {
        title: 'Caracteres y bytes no son lo mismo',
        text: 'En UTF-8, la é ocupa 2 bytes, cada letra coreana 3 y el emoji con tono de piel 8. Los demás ocupan 1.',
        values: [
          ['Entrada', TEXT],
          ['Caracteres', CHARACTERS],
          ['Caracteres (sin espacios)', NO_SPACES],
          ['Palabras', WORDS],
          ['Líneas', LINES],
          ['Bytes (UTF-8)', BYTES],
        ],
      },
    ],
    questions: [
      {
        question: '¿Necesito los caracteres o los bytes?',
        answer:
          'Los límites de textos para personas, como formularios y publicaciones, suelen darse en caracteres. Los de almacenamiento y protocolos se dan a menudo en bytes. En UTF-8, las letras inglesas ocupan 1 byte, la ñ y las vocales con tilde 2, la mayoría de los caracteres chinos, japoneses y coreanos 3 y los emojis 4 o más.',
      },
      {
        question: '¿Por qué mi programa da otra longitud?',
        answer:
          'Esta herramienta cuenta lo que el lector ve como un carácter. Muchos lenguajes de programación cuentan unidades más pequeñas: en JavaScript, "👍🏽".length es 4, pero aquí es 1 carácter. Algunos servicios cuentan los emojis como 2, así que consulta sus reglas.',
      },
      {
        question: '¿Cómo se cuentan las palabras y las líneas?',
        answer:
          'Una palabra es todo lo que hay entre espacios o saltos de línea. El chino y el japonés se escriben sin espacios, así que una frase entera puede contar como una sola palabra. Un salto de línea al final añade una línea vacía más.',
      },
      {
        question: '¿Por qué falla la carga desde una URL?',
        answer:
          'El navegador solo deja que esta página lea un archivo si su servidor lo permite con cabeceras CORS, y muchos no lo hacen. Descarga el archivo y ábrelo con «Subir archivo».',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} Con «Cargar desde URL», el navegador pide la dirección directamente a ese servidor. El texto queda guardado en este navegador hasta que pulses «Restablecer herramienta», y un enlace creado con «Compartir estado» lo contiene. ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
