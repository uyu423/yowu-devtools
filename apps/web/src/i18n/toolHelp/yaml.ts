import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const YAML = `name: web
ports:
  - 80
  - 443
debug: no # text`;
const JSON_TEXT = `{
  "name": "web",
  "ports": [
    80,
    443
  ],
  "debug": "no"
}`;

export const yamlHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Converts YAML to JSON and JSON to YAML. YAML is read by the rules of version 1.2, and errors are shown with the line where the parser found them.',
    steps: [
      'Paste your text under “YAML Input”, or open a file of up to 50 MB. For the other way, press “Switch Direction”.',
      'Choose an indent of “2 spaces” or “4 spaces”.',
      'Copy the result under “JSON Output” or download it as a file.',
    ],
    examples: [
      {
        title: 'Convert a configuration to JSON',
        text: 'The comment is lost, because JSON has no comments. The word no stays text.',
        values: [
          ['YAML Input', YAML],
          ['JSON Output', JSON_TEXT],
        ],
      },
    ],
    questions: [
      {
        question: 'Are yes, no, on and off booleans?',
        answer:
          'Not here. In YAML 1.2 only true and false are booleans, so no becomes the text "no". Programs that follow YAML 1.1, such as PyYAML, read the same words as true or false. Write true or false if you mean a boolean, and put quotes around the word if you mean text.',
      },
      {
        question: 'Why does my version number change?',
        answer:
          'Without quotes, 1.10 is a number and becomes 1.1, and 007 becomes 7. Write "1.10" in quotes to keep it as it is. Dates such as 2024-01-01 stay text.',
      },
      {
        question: 'What gets lost in the conversion?',
        answer:
          'Comments are removed. Anchors (&) and aliases (*) are replaced by the data they stand for. Merge keys (<<) are not merged; << appears as an ordinary key.',
      },
      {
        question: 'Why do I get an error?',
        answer:
          'Common reasons are tabs used for indentation, items that are not aligned, and a colon followed by a space inside text without quotes. A file with several documents separated by --- cannot be converted at once either; paste one document at a time.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} ${PRIVACY['en-US'].saved} ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      'YAML을 JSON으로, JSON을 YAML로 변환합니다. YAML은 1.2 버전의 규칙으로 읽으며 오류가 있으면 파서가 찾은 줄 번호를 함께 보여 줍니다.',
    steps: [
      '‘YAML 입력’에 텍스트를 붙여넣거나 50MB 이하의 파일을 엽니다. 반대로 변환하려면 ‘방향 전환’을 누릅니다.',
      '들여쓰기를 ‘2칸’이나 ‘4칸’으로 선택합니다.',
      '‘JSON 출력’의 결과를 복사하거나 파일로 다운로드합니다.',
    ],
    examples: [
      {
        title: '설정 파일을 JSON으로 변환',
        text: 'JSON에는 주석이 없어서 주석은 사라집니다. no는 문자열로 남습니다.',
        values: [
          ['YAML 입력', YAML],
          ['JSON 출력', JSON_TEXT],
        ],
      },
    ],
    questions: [
      {
        question: 'yes, no, on, off는 불리언인가요?',
        answer:
          '이 도구에서는 아닙니다. YAML 1.2에서는 true와 false만 불리언이라서 no는 문자열 "no"가 됩니다. PyYAML처럼 YAML 1.1을 따르는 프로그램은 같은 단어를 true나 false로 읽습니다. 불리언이면 true나 false로 쓰고, 문자열이면 따옴표로 감싸세요.',
      },
      {
        question: '버전 번호가 왜 바뀌나요?',
        answer:
          '따옴표가 없으면 1.10은 숫자라서 1.1이 되고 007은 7이 됩니다. 그대로 두려면 "1.10"처럼 따옴표로 감싸세요. 2024-01-01 같은 날짜는 문자열로 남습니다.',
      },
      {
        question: '변환하면 사라지는 내용이 있나요?',
        answer:
          '주석이 사라집니다. 앵커(&)와 별칭(*)은 가리키는 데이터로 바뀝니다. 병합 키(<<)는 병합되지 않고 <<라는 일반 키로 나옵니다.',
      },
      {
        question: '왜 오류가 나나요?',
        answer:
          '들여쓰기에 탭을 썼거나, 항목의 줄이 맞지 않거나, 따옴표 없는 텍스트 안에 콜론과 공백이 이어서 나오는 경우가 많습니다. ---로 구분한 문서 여러 개도 한 번에 변환할 수 없으니 문서를 하나씩 붙여넣으세요.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} ${PRIVACY['ko-KR'].saved} ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'YAMLをJSONに、JSONをYAMLに変換します。YAMLはバージョン1.2の規則で読み取り、エラーがあればパーサーが見つけた行も表示します。',
    steps: [
      '「YAML入力」にテキストを貼り付けるか、50MBまでのファイルを開きます。逆に変換するときは「方向を切り替え」を押します。',
      'インデントを「2スペース」か「4スペース」から選びます。',
      '「JSON出力」の結果をコピーするか、ファイルとしてダウンロードします。',
    ],
    examples: [
      {
        title: '設定ファイルをJSONに変換する',
        text: 'JSONにはコメントがないため、コメントは失われます。noは文字列のままです。',
        values: [
          ['YAML入力', YAML],
          ['JSON出力', JSON_TEXT],
        ],
      },
    ],
    questions: [
      {
        question: 'yes、no、on、offは真偽値ですか？',
        answer:
          'このツールでは違います。YAML 1.2で真偽値になるのはtrueとfalseだけなので、noは文字列"no"になります。PyYAMLのようにYAML 1.1に従うプログラムは、同じ語をtrueやfalseとして読みます。真偽値ならtrueかfalseと書き、文字列なら引用符で囲んでください。',
      },
      {
        question: 'バージョン番号が変わるのはなぜですか？',
        answer:
          '引用符がないと1.10は数値なので1.1になり、007は7になります。そのまま残すには"1.10"のように引用符で囲みます。2024-01-01のような日付は文字列のままです。',
      },
      {
        question: '変換で失われるものはありますか？',
        answer:
          'コメントが失われます。アンカー(&)とエイリアス(*)は、指しているデータに置き換わります。マージキー(<<)はマージされず、<<という普通のキーになります。',
      },
      {
        question: 'エラーになるのはなぜですか？',
        answer:
          'インデントにタブを使っている、項目の位置がそろっていない、引用符のないテキストの中にコロンとスペースが続いている、といった原因がよくあります。---で区切った複数のドキュメントも一度には変換できないため、1つずつ貼り付けてください。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}${PRIVACY['ja-JP'].saved}${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '在YAML和JSON之间互相转换。YAML按1.2版的规则读取，出错时会显示解析器发现错误的行号。',
    steps: [
      '将文本粘贴到“YAML输入”，或打开不超过50 MB的文件。要反向转换，请点击“切换方向”。',
      '选择缩进“2个空格”或“4个空格”。',
      '复制“JSON输出”中的结果，或下载为文件。',
    ],
    examples: [
      {
        title: '将配置转换为JSON',
        text: 'JSON没有注释，因此注释会丢失。no仍是文本。',
        values: [
          ['YAML输入', YAML],
          ['JSON输出', JSON_TEXT],
        ],
      },
    ],
    questions: [
      {
        question: 'yes、no、on、off是布尔值吗？',
        answer:
          '在本工具中不是。YAML 1.2只有true和false是布尔值，所以no会变成文本"no"。遵循YAML 1.1的程序（例如PyYAML）会把这些词读成true或false。需要布尔值时请写true或false，需要文本时请加上引号。',
      },
      {
        question: '为什么版本号变了？',
        answer:
          '没有引号时，1.10是数字，会变成1.1；007会变成7。请写成带引号的"1.10"来保持原样。2024-01-01这样的日期仍是文本。',
      },
      {
        question: '转换时会丢失什么？',
        answer:
          '注释会被去掉。锚点(&)和别名(*)会替换为它们所指的数据。合并键(<<)不会合并，而是作为名为<<的普通键出现。',
      },
      {
        question: '为什么会报错？',
        answer:
          '常见原因有：用制表符缩进、各项没有对齐、没加引号的文本中出现冒号加空格。用---分隔的多个文档也不能一次转换，请每次粘贴一个文档。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}${PRIVACY['zh-CN'].saved}${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Convierte YAML a JSON y JSON a YAML. El YAML se lee con las reglas de la versión 1.2, y los errores se muestran con la línea en la que los encontró el analizador.',
    steps: [
      'Pega el texto en «Entrada YAML» o abre un archivo de hasta 50 MB. Para convertir en el otro sentido, pulsa «Cambiar dirección».',
      'Elige una sangría de «2 espacios» o «4 espacios».',
      'Copia el resultado de «Salida JSON» o descárgalo como archivo.',
    ],
    examples: [
      {
        title: 'Convertir una configuración a JSON',
        text: 'El comentario se pierde, porque JSON no tiene comentarios. El valor "no" sigue siendo texto.',
        values: [
          ['Entrada YAML', YAML],
          ['Salida JSON', JSON_TEXT],
        ],
      },
    ],
    questions: [
      {
        question: '¿Son booleanos yes, no, on y off?',
        answer:
          'Aquí no. En YAML 1.2 solo true y false son booleanos, así que off se convierte en el texto "off". Los programas que siguen YAML 1.1, como PyYAML, leen esas palabras como true o false. Escribe true o false si quieres un booleano, y pon la palabra entre comillas si quieres texto.',
      },
      {
        question: '¿Por qué cambia mi número de versión?',
        answer:
          'Sin comillas, 1.10 es un número y pasa a ser 1.1, y 007 pasa a ser 7. Escribe "1.10" entre comillas para conservarlo tal cual. Las fechas como 2024-01-01 siguen siendo texto.',
      },
      {
        question: '¿Qué se pierde en la conversión?',
        answer:
          'Los comentarios se eliminan. Las anclas (&) y los alias (*) se sustituyen por los datos que representan. Las claves de fusión (<<) no se fusionan; << aparece como una clave normal.',
      },
      {
        question: '¿Por qué aparece un error?',
        answer:
          'Suele deberse a tabuladores en la sangría, a elementos sin alinear o a dos puntos seguidos de un espacio dentro de un texto sin comillas. Tampoco se pueden convertir a la vez varios documentos separados por ---; pega un documento cada vez.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} ${PRIVACY['es-ES'].saved} ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
