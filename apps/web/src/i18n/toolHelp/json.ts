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
      'Paste your JSON under “Input JSON”, or open a file of up to 20 MB.',
      'Select “Tree” to explore the structure, “Pretty” for indented text or “Minified” for a single line. “Sort keys” puts the keys of every object in alphabetical order. The search works in all three and also finds text in closed parts of the tree.',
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
        question: 'Do long numbers keep all their digits?',
        answer:
          'Yes. JavaScript cannot store every whole number above 9007199254740991 and would turn 9007199254740993 into 9007199254740992. This tool keeps such numbers as you wrote them in every view, in copies and in downloads. The same applies to decimals with many digits and to very large numbers such as 1e400. Other programs may still round them, so in your data, long IDs are safer as text in double quotes.',
      },
      {
        question: 'Does formatting change my data?',
        answer:
          'Normally only spaces and line breaks change. There are a few exceptions: a number can be written differently if its value stays the same, so 1.0 becomes 1; escapes such as \\u00e9 become the character itself; if a key appears twice in an object, only the last value is kept; and keys that are whole numbers, such as "2", move to the front.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} Up to a length of 1 million characters, it is saved in this browser for your next visit until you press “Reset Tool”. A link made with “Share State” contains your input, so everyone with the link can read it. ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      'JSON을 보기 좋게 정렬하고 문법을 검사하며 트리로 보여 줍니다. 2칸이나 4칸으로 들여 쓰거나 필요 없는 공백과 줄바꿈을 모두 없앨 수 있습니다.',
    steps: [
      '‘JSON 입력’에 JSON을 붙여넣거나 20MB 이하의 파일을 엽니다.',
      '구조를 살펴보려면 ‘Tree’, 들여 쓴 텍스트가 필요하면 ‘Pretty’, 한 줄로 줄이려면 ‘Minified’를 선택합니다. ‘Key 정렬’을 켜면 모든 객체의 키가 알파벳순으로 정렬됩니다. 검색은 세 보기에서 모두 쓸 수 있고 트리에서 닫아 둔 부분의 텍스트도 찾습니다.',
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
        question: '긴 숫자도 모든 자릿수가 유지되나요?',
        answer:
          '네. JavaScript는 9007199254740991보다 큰 정수를 모두 저장하지는 못해서 9007199254740993을 9007199254740992로 바꿉니다. 이 도구는 이런 숫자를 모든 보기와 복사, 다운로드에서 입력한 그대로 유지합니다. 자릿수가 많은 소수와 1e400처럼 아주 큰 수도 마찬가지입니다. 다른 프로그램에서는 반올림될 수 있으므로 긴 ID는 원본 데이터에서 큰따옴표로 감싸 문자열로 쓰는 편이 안전합니다.',
      },
      {
        question: '정렬하면 데이터가 바뀌나요?',
        answer:
          '보통은 공백과 줄바꿈만 바뀝니다. 몇 가지 예외가 있습니다. 숫자는 값이 같으면 표기가 달라질 수 있어 1.0이 1이 됩니다. \\u00e9 같은 이스케이프는 실제 문자로 바뀝니다. 한 객체에 같은 키가 두 번 나오면 마지막 값만 남습니다. "2"처럼 정수로 된 키는 맨 앞으로 옮겨집니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} 100만 자까지는 다음에 다시 쓸 수 있게 이 브라우저에 저장되며, ‘도구 초기화’를 누르면 지워집니다. ‘상태 공유’로 만든 링크에는 입력한 내용이 들어 있어 링크를 받은 사람은 누구나 읽을 수 있습니다. ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'JSONを整形し、構文をチェックして、ツリーで表示します。2個または4個のスペースで字下げすることも、不要な空白と改行をすべて取り除くこともできます。',
    steps: [
      '「JSON入力」にJSONを貼り付けるか、20MBまでのファイルを開きます。',
      '構造を調べるなら「Tree」、字下げしたテキストなら「Pretty」、1行にまとめるなら「Minified」を選びます。「Keyをソート」をオンにすると、すべてのオブジェクトのキーがアルファベット順に並びます。検索は3つの表示すべてで使え、ツリーの閉じた部分にあるテキストも見つけます。',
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
        question: '長い数値の桁はすべて保たれますか？',
        answer:
          'はい。JavaScriptは9007199254740991より大きい整数をすべて正しく保存できるわけではなく、9007199254740993を9007199254740992に変えてしまいます。このツールでは、どの表示でも、コピーやダウンロードでも、こうした数値を入力どおりに保ちます。桁数の多い小数や、1e400のような非常に大きい数も同じです。ほかのプログラムでは丸められることがあるため、長いIDは元のデータで二重引用符で囲んで文字列にしておくと安全です。',
      },
      {
        question: '整形するとデータは変わりますか？',
        answer:
          '通常は空白と改行だけが変わります。ただし、いくつか例外があります。数値は値が同じなら書き方が変わることがあり、1.0は1になります。\\u00e9のようなエスケープは文字そのものになります。同じキーが1つのオブジェクトに2回あると、最後の値だけが残ります。"2"のような整数のキーは先頭に移動します。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}100万文字までは、次回も使えるようにこのブラウザに保存され、「ツールをリセット」を押すと消去されます。「状態を共有」で作ったリンクには入力内容が含まれるため、リンクを受け取った人は誰でも読めます。${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '格式化JSON、检查语法，并以树形结构显示。可以用2个或4个空格缩进，也可以去掉所有不必要的空格和换行。',
    steps: [
      '将JSON粘贴到“JSON输入”，或打开不超过20 MB的文件。',
      '选择“Tree”查看结构，选择“Pretty”得到带缩进的文本，选择“Minified”压缩成一行。勾选“排序Key”后，所有对象的键按字母顺序排列。三种视图都可以搜索，树中已折叠部分的文本也能找到。',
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
        question: '很长的数字会保留所有位数吗？',
        answer:
          '会。JavaScript无法准确保存所有大于9007199254740991的整数，会把9007199254740993变成9007199254740992。本工具在各种视图、复制和下载中都按您输入的原样保留这类数字。位数很多的小数和1e400这样非常大的数也一样。其他程序仍可能对它们取舍，因此在原始数据中给较长的ID加上双引号、写成字符串会更稳妥。',
      },
      {
        question: '格式化会改变数据吗？',
        answer:
          '通常只有空格和换行会变。但有几种例外：数值不变时，数字的写法可能改变，所以1.0变成1；\\u00e9这样的转义会变成字符本身；同一对象中重复出现的键只保留最后一个值；像"2"这样的整数键会移到最前面。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}不超过100万个字符的内容会保存在此浏览器中，方便下次使用，点击“重置工具”即可清除。用“分享状态”生成的链接包含您输入的内容，拿到链接的人都能看到。${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Da formato a JSON, comprueba su sintaxis y lo muestra en forma de árbol. Puedes aplicar una sangría de 2 o 4 espacios o quitar todos los espacios y saltos de línea innecesarios.',
    steps: [
      'Pega el JSON en «Entrada JSON» o abre un archivo de hasta 20 MB.',
      'Elige «Tree» para explorar la estructura, «Pretty» para verlo con sangría o «Minified» para dejarlo en una sola línea. «Ordenar Keys» ordena alfabéticamente las claves de todos los objetos. La búsqueda funciona en las tres vistas y también encuentra texto en las partes cerradas del árbol.',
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
        question: '¿Los números largos conservan todas sus cifras?',
        answer:
          'Sí. JavaScript no puede guardar todos los enteros mayores que 9007199254740991 y convertiría 9007199254740993 en 9007199254740992. Esta herramienta conserva esos números tal como los escribiste en todas las vistas, al copiar y al descargar. Lo mismo ocurre con los decimales de muchas cifras y con números muy grandes como 1e400. Otros programas pueden redondearlos, así que en tus datos es más seguro escribir los ID largos como texto entre comillas dobles.',
      },
      {
        question: '¿Dar formato cambia mis datos?',
        answer:
          'Normalmente solo cambian los espacios y los saltos de línea. Hay algunas excepciones: un número puede escribirse de otra forma si su valor no cambia, así que 1.0 pasa a ser 1; los escapes como \\u00e9 se convierten en el propio carácter; si una clave aparece dos veces en un objeto, solo se conserva el último valor; y las claves que son números enteros, como "2", pasan al principio.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} Si no supera un millón de caracteres, queda guardado en este navegador para tu próxima visita hasta que pulses «Restablecer herramienta». Un enlace creado con «Compartir estado» contiene lo que has introducido, y cualquiera que tenga el enlace puede leerlo. ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
