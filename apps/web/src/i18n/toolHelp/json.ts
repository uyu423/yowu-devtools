import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const COMPACT = '{"name":"Widget","price":9.5,"tags":["new","sale"]}';
const PRETTY = `{
  "name": "Widget",
  "price": 9.5,
  "tags": [
    "new",
    "sale"
  ]
}`;
const BROKEN = '{"name":"Widget","price":9.5,}';
const FIXED = '{"name":"Widget","price":9.5}';

export const jsonHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Formats JSON, checks its syntax and shows it as a tree. You can indent it with 2 or 4 spaces or remove all spaces and line breaks that are not needed.',
    steps: [
      'Paste your JSON under “Input JSON”, or open a file of up to 50 MB.',
      'Select “Tree” to explore the structure, “Pretty” for indented text or “Minified” for a single line. “Sort keys” puts the keys of every object in alphabetical order.',
      'Copy the result, or save it with “Download Pretty” or “Download Minified”.',
    ],
    examples: [
      {
        title: 'Format a single line',
        text: 'The data stays the same; “Pretty” only adds spaces and line breaks.',
        values: [
          ['Input JSON', COMPACT],
          ['Pretty', PRETTY],
        ],
      },
      {
        title: 'Find a syntax error',
        text: 'JSON does not allow a comma after the last value, so the tool shows “JSON parsing failed”. Without that comma the text is valid.',
        values: [
          ['With the error', BROKEN],
          ['Corrected', FIXED],
        ],
      },
    ],
    questions: [
      {
        question: 'Which syntax errors are the most common?',
        answer:
          'A comma after the last value, single quotes instead of double quotes, keys without quotes, and comments. JSON does not know undefined or NaN either. The error message comes from your browser, so its wording varies; Chrome and Firefox usually name the position too.',
      },
      {
        question: 'Why do long numbers change?',
        answer:
          'The tool reads numbers as JavaScript does. Whole numbers above 9007199254740991 can lose digits: 9007199254740993 becomes 9007199254740992. The tool does not warn you about this. In your data, write long IDs as text in double quotes to keep every digit.',
      },
      {
        question: 'Does formatting change my data?',
        answer:
          'Normally only spaces and line breaks change. There are a few exceptions: numbers are written in their shortest form, so 1.0 becomes 1; escapes such as \\u00e9 become the character itself; if a key appears twice in an object, only the last value is kept; and keys that are whole numbers, such as "2", move to the front.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} It is saved in this browser for your next visit until you press “Reset Tool”. A link made with “Share State” contains your input, so everyone with the link can read it. ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      'JSON을 보기 좋게 정렬하고 문법을 검사하며 트리로 보여 줍니다. 2칸이나 4칸으로 들여 쓰거나 필요 없는 공백과 줄바꿈을 모두 없앨 수 있습니다.',
    steps: [
      '‘JSON 입력’에 JSON을 붙여넣거나 50MB 이하의 파일을 엽니다.',
      '구조를 살펴보려면 ‘Tree’, 들여 쓴 텍스트가 필요하면 ‘Pretty’, 한 줄로 줄이려면 ‘Minified’를 선택합니다. ‘Key 정렬’을 켜면 모든 객체의 키가 알파벳순으로 정렬됩니다.',
      '결과를 복사하거나 ‘Pretty 다운로드’, ‘Minified 다운로드’로 저장합니다.',
    ],
    examples: [
      {
        title: '한 줄짜리 JSON 정렬',
        text: '데이터는 그대로이고 ‘Pretty’는 공백과 줄바꿈만 더합니다.',
        values: [
          ['JSON 입력', COMPACT],
          ['Pretty', PRETTY],
        ],
      },
      {
        title: '문법 오류 찾기',
        text: 'JSON에서는 마지막 값 뒤에 쉼표를 쓸 수 없어서 ‘JSON 파싱 실패’가 표시됩니다. 그 쉼표를 지우면 올바른 JSON이 됩니다.',
        values: [
          ['오류가 있는 JSON', BROKEN],
          ['고친 JSON', FIXED],
        ],
      },
    ],
    questions: [
      {
        question: '자주 나오는 문법 오류는 무엇인가요?',
        answer:
          '마지막 값 뒤의 쉼표, 큰따옴표 대신 쓴 작은따옴표, 따옴표 없는 키, 주석입니다. undefined와 NaN도 JSON에서 쓸 수 없습니다. 오류 메시지는 브라우저가 만들기 때문에 문구가 브라우저마다 다릅니다. Chrome과 Firefox는 대개 오류 위치도 알려 줍니다.',
      },
      {
        question: '긴 숫자가 왜 바뀌나요?',
        answer:
          '이 도구는 숫자를 JavaScript 방식으로 읽습니다. 9007199254740991보다 큰 정수는 끝자리가 달라질 수 있습니다. 예를 들어 9007199254740993은 9007199254740992가 됩니다. 이때 경고는 표시되지 않습니다. 긴 ID는 원본 데이터에서 큰따옴표로 감싸 문자열로 쓰면 모든 자릿수가 유지됩니다.',
      },
      {
        question: '정렬하면 데이터가 바뀌나요?',
        answer:
          '보통은 공백과 줄바꿈만 바뀝니다. 몇 가지 예외가 있습니다. 숫자는 가장 짧은 형태로 써서 1.0이 1이 됩니다. \\u00e9 같은 이스케이프는 실제 문자로 바뀝니다. 한 객체에 같은 키가 두 번 나오면 마지막 값만 남습니다. "2"처럼 정수로 된 키는 맨 앞으로 옮겨집니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} 다음에 다시 쓸 수 있게 이 브라우저에 저장되며, ‘도구 초기화’를 누르면 지워집니다. ‘상태 공유’로 만든 링크에는 입력한 내용이 들어 있어 링크를 받은 사람은 누구나 읽을 수 있습니다. ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'JSONを整形し、構文をチェックして、ツリーで表示します。2個または4個のスペースで字下げすることも、不要な空白と改行をすべて取り除くこともできます。',
    steps: [
      '「JSON入力」にJSONを貼り付けるか、50MBまでのファイルを開きます。',
      '構造を調べるなら「Tree」、字下げしたテキストなら「Pretty」、1行にまとめるなら「Minified」を選びます。「Keyをソート」をオンにすると、すべてのオブジェクトのキーがアルファベット順に並びます。',
      '結果をコピーするか、「Prettyをダウンロード」「Minifiedをダウンロード」で保存します。',
    ],
    examples: [
      {
        title: '1行のJSONを整形する',
        text: 'データはそのままで、「Pretty」は空白と改行を加えるだけです。',
        values: [
          ['JSON入力', COMPACT],
          ['Pretty', PRETTY],
        ],
      },
      {
        title: '構文エラーを見つける',
        text: 'JSONでは最後の値の後にカンマを置けないため、「JSONパース失敗」と表示されます。そのカンマを消すと正しいJSONになります。',
        values: [
          ['エラーのあるJSON', BROKEN],
          ['修正したJSON', FIXED],
        ],
      },
    ],
    questions: [
      {
        question: 'よくある構文エラーは何ですか？',
        answer:
          '最後の値の後のカンマ、二重引用符の代わりの一重引用符、引用符のないキー、コメントです。undefinedとNaNもJSONでは使えません。エラーメッセージはブラウザが出すため、文面はブラウザによって異なります。ChromeとFirefoxでは、たいてい位置も示されます。',
      },
      {
        question: '長い数値が変わるのはなぜですか？',
        answer:
          'このツールは数値をJavaScriptと同じ方法で読み取ります。9007199254740991より大きい整数は下の桁が変わることがあり、たとえば9007199254740993は9007199254740992になります。このとき警告は表示されません。長いIDは、元のデータで二重引用符で囲んで文字列にすれば、すべての桁が保たれます。',
      },
      {
        question: '整形するとデータは変わりますか？',
        answer:
          '通常は空白と改行だけが変わります。ただし、いくつか例外があります。数値は最も短い形で書かれるため、1.0は1になります。\\u00e9のようなエスケープは文字そのものになります。同じキーが1つのオブジェクトに2回あると、最後の値だけが残ります。"2"のような整数のキーは先頭に移動します。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}次回も使えるようにこのブラウザに保存され、「ツールをリセット」を押すと消去されます。「状態を共有」で作ったリンクには入力内容が含まれるため、リンクを受け取った人は誰でも読めます。${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '格式化JSON、检查语法，并以树形结构显示。可以用2个或4个空格缩进，也可以去掉所有不必要的空格和换行。',
    steps: [
      '将JSON粘贴到“JSON输入”，或打开不超过50 MB的文件。',
      '选择“Tree”查看结构，选择“Pretty”得到带缩进的文本，选择“Minified”压缩成一行。勾选“排序Key”后，所有对象的键按字母顺序排列。',
      '复制结果，或用“下载Pretty”“下载Minified”保存。',
    ],
    examples: [
      {
        title: '格式化单行JSON',
        text: '数据不变，“Pretty”只添加空格和换行。',
        values: [
          ['JSON输入', COMPACT],
          ['Pretty', PRETTY],
        ],
      },
      {
        title: '查找语法错误',
        text: 'JSON不允许在最后一个值后面写逗号，因此会显示“JSON解析失败”。去掉这个逗号就是有效的JSON。',
        values: [
          ['有错误的JSON', BROKEN],
          ['修正后的JSON', FIXED],
        ],
      },
    ],
    questions: [
      {
        question: '常见的语法错误有哪些？',
        answer:
          '最后一个值后面多了逗号、用单引号代替双引号、键没有加引号，以及写了注释。JSON也不支持undefined和NaN。错误信息由浏览器给出，因此不同浏览器的措辞不同；Chrome和Firefox通常还会指出位置。',
      },
      {
        question: '为什么很长的数字会变？',
        answer:
          '本工具按JavaScript的方式读取数字。大于9007199254740991的整数，末尾几位可能改变，例如9007199254740993会变成9007199254740992，而且不会显示警告。请在原始数据中给较长的ID加上双引号，写成字符串，这样每一位都会保留。',
      },
      {
        question: '格式化会改变数据吗？',
        answer:
          '通常只有空格和换行会变。但有几种例外：数字会写成最短的形式，所以1.0变成1；\\u00e9这样的转义会变成字符本身；同一对象中重复出现的键只保留最后一个值；像"2"这样的整数键会移到最前面。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}内容会保存在此浏览器中，方便下次使用，点击“重置工具”即可清除。用“分享状态”生成的链接包含您输入的内容，拿到链接的人都能看到。${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Da formato a JSON, comprueba su sintaxis y lo muestra en forma de árbol. Puedes aplicar una sangría de 2 o 4 espacios o quitar todos los espacios y saltos de línea innecesarios.',
    steps: [
      'Pega el JSON en «Entrada JSON» o abre un archivo de hasta 50 MB.',
      'Elige «Tree» para explorar la estructura, «Pretty» para verlo con sangría o «Minified» para dejarlo en una sola línea. «Ordenar Keys» ordena alfabéticamente las claves de todos los objetos.',
      'Copia el resultado o guárdalo con «Descargar Pretty» o «Descargar Minified».',
    ],
    examples: [
      {
        title: 'Dar formato a una sola línea',
        text: 'Los datos no cambian; «Pretty» solo añade espacios y saltos de línea.',
        values: [
          ['Entrada JSON', COMPACT],
          ['Pretty', PRETTY],
        ],
      },
      {
        title: 'Encontrar un error de sintaxis',
        text: 'JSON no permite una coma después del último valor, así que aparece «Error al analizar JSON». Sin esa coma, el texto es válido.',
        values: [
          ['Con el error', BROKEN],
          ['Corregido', FIXED],
        ],
      },
    ],
    questions: [
      {
        question: '¿Cuáles son los errores de sintaxis más comunes?',
        answer:
          'Una coma después del último valor, comillas simples en lugar de dobles, claves sin comillas y comentarios. JSON tampoco admite undefined ni NaN. El mensaje de error lo genera el navegador, por eso el texto varía; Chrome y Firefox suelen indicar también la posición.',
      },
      {
        question: '¿Por qué cambian los números largos?',
        answer:
          'La herramienta lee los números igual que JavaScript. Los enteros mayores que 9007199254740991 pueden perder cifras: 9007199254740993 se convierte en 9007199254740992. La herramienta no avisa de ello. En tus datos, escribe los ID largos como texto entre comillas dobles para conservar todas las cifras.',
      },
      {
        question: '¿Dar formato cambia mis datos?',
        answer:
          'Normalmente solo cambian los espacios y los saltos de línea. Hay algunas excepciones: los números se escriben en su forma más corta, así que 1.0 pasa a ser 1; los escapes como \\u00e9 se convierten en el propio carácter; si una clave aparece dos veces en un objeto, solo se conserva el último valor; y las claves que son números enteros, como "2", pasan al principio.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} Queda guardado en este navegador para tu próxima visita hasta que pulses «Restablecer herramienta». Un enlace creado con «Compartir estado» contiene lo que has introducido, y cualquiera que tenga el enlace puede leerlo. ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
