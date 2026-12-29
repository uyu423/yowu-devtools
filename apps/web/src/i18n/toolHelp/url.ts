import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const TEXT = 'café & tea?';
const ENCODED = 'caf%C3%A9%20%26%20tea%3F';
const PLUS = 'red+shoes+%2450';
const PLUS_DECODED = 'red shoes $50';

export const urlHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Encodes text so that it can be used as a value in a URL, and decodes it again. Characters with a special meaning or outside ASCII become % followed by two hex digits for each UTF-8 byte.',
    steps: [
      'Choose “Encode” or “Decode” and type or paste the text under “Input”.',
      'Turn on “Use + for spaces” if spaces should be written, or are already written, as a plus sign.',
      'Copy the result, or press “Input/Output Swap” to convert it back.',
    ],
    examples: [
      {
        title: 'Encode a parameter value',
        text: 'Without encoding, the & would start a new parameter.',
        values: [
          ['Input', TEXT],
          ['Result', ENCODED],
        ],
      },
      {
        title: 'Decode a value from a form',
        text: 'Forms write a space as +. Choose “Decode” and turn on “Use + for spaces” to read it.',
        values: [
          ['Input', PLUS],
          ['Result', PLUS_DECODED],
        ],
      },
    ],
    questions: [
      {
        question: 'Does it use encodeURI or encodeURIComponent?',
        answer:
          'encodeURIComponent, which is meant for a single value. It also encodes characters such as : / ? & = and #. encodeURI leaves these alone because it is meant for a complete address. So encode each parameter value here, not the whole URL: https:// would become https%3A%2F%2F.',
      },
      {
        question: 'Is a space written as %20 or as +?',
        answer:
          'HTML forms write + in the query string, and most servers read both there. In the path of a URL, + is an ordinary plus sign, so %20 is the safe choice everywhere. A real plus sign in a query value has to be written as %2B.',
      },
      {
        question: 'Why does decoding fail?',
        answer:
          'A % must be followed by two hex digits, and the bytes must be valid UTF-8. “Decode” therefore reports an error for 100% and for caf%E9, which comes from an older encoding. A literal percent sign is written as %25.',
      },
      {
        question: 'Why do I see %2520 in a URL?',
        answer:
          'It was encoded twice: a space became %20, and then its % became %25. Decode it twice to get the original text.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} ${PRIVACY['en-US'].saved} ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '텍스트를 URL의 값으로 쓸 수 있게 인코딩하고 다시 디코딩합니다. 특별한 뜻이 있는 문자와 ASCII가 아닌 문자는 UTF-8 바이트마다 %와 16진수 2자리로 바뀝니다.',
    steps: [
      '‘Encode’나 ‘Decode’를 선택하고 ‘입력’에 텍스트를 입력하거나 붙여넣습니다.',
      '공백을 더하기 기호로 쓰려고 하거나 이미 그렇게 쓰여 있으면 ‘공백에 + 사용’을 켭니다.',
      '결과를 복사합니다. ‘입력/출력 전환’을 누르면 결과를 다시 원래대로 변환합니다.',
    ],
    examples: [
      {
        title: '파라미터 값 인코딩',
        text: '인코딩하지 않으면 & 뒤가 새 파라미터로 읽힙니다.',
        values: [
          ['입력', TEXT],
          ['결과', ENCODED],
        ],
      },
      {
        title: '폼에서 온 값 디코딩',
        text: '폼은 공백을 +로 씁니다. ‘Decode’를 선택하고 ‘공백에 + 사용’을 켜면 읽을 수 있습니다.',
        values: [
          ['입력', PLUS],
          ['결과', PLUS_DECODED],
        ],
      },
    ],
    questions: [
      {
        question: 'encodeURI와 encodeURIComponent 중 무엇을 쓰나요?',
        answer:
          '값 하나를 인코딩하는 encodeURIComponent를 씁니다. : / ? & = # 같은 문자도 인코딩합니다. encodeURI는 전체 주소에 쓰는 함수라서 이 문자를 그대로 둡니다. 따라서 URL 전체가 아니라 파라미터 값을 하나씩 넣으세요. 전체를 넣으면 https://가 https%3A%2F%2F로 바뀝니다.',
      },
      {
        question: '공백은 %20인가요, +인가요?',
        answer:
          'HTML 폼은 쿼리 스트링에 +를 쓰고, 대부분의 서버는 쿼리 스트링에서 둘 다 공백으로 읽습니다. URL 경로에서 +는 일반 더하기 기호이므로 어디서나 안전한 표기는 %20입니다. 쿼리 값에 실제 더하기 기호를 넣으려면 %2B로 써야 합니다.',
      },
      {
        question: '디코딩이 왜 실패하나요?',
        answer:
          '% 뒤에는 16진수 2자리가 와야 하고 바이트는 올바른 UTF-8이어야 합니다. 그래서 ‘Decode’에서 100%나 예전 인코딩으로 만든 caf%E9를 넣으면 오류가 표시됩니다. 퍼센트 기호 자체는 %25로 씁니다.',
      },
      {
        question: 'URL에 왜 %2520이 보이나요?',
        answer:
          '2번 인코딩된 값입니다. 공백이 %20이 된 뒤 그 %가 다시 %25로 바뀌었습니다. 2번 디코딩하면 원래 텍스트가 나옵니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} ${PRIVACY['ko-KR'].saved} ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'テキストをURLの値として使えるようにエンコードし、元に戻すこともできます。特別な意味を持つ文字とASCII以外の文字は、UTF-8の1バイトごとに%と2桁の16進数になります。',
    steps: [
      '「Encode」か「Decode」を選び、「入力」にテキストを入力するか貼り付けます。',
      'スペースをプラス記号で書きたいとき、またはすでにそう書かれているときは「スペースに+を使用」をオンにします。',
      '結果をコピーします。「入力/出力を交換」を押すと、結果を元に戻せます。',
    ],
    examples: [
      {
        title: 'パラメータの値をエンコードする',
        text: 'エンコードしないと、&の後ろが新しいパラメータとして読まれます。',
        values: [
          ['入力', TEXT],
          ['結果', ENCODED],
        ],
      },
      {
        title: 'フォームの値をデコードする',
        text: 'フォームはスペースを+と書きます。「Decode」を選び、「スペースに+を使用」をオンにすると読めます。',
        values: [
          ['入力', PLUS],
          ['結果', PLUS_DECODED],
        ],
      },
    ],
    questions: [
      {
        question: 'encodeURIとencodeURIComponentのどちらですか？',
        answer:
          '1つの値に使うencodeURIComponentです。: / ? & = # などの文字もエンコードします。encodeURIはアドレス全体に使う関数なので、これらの文字を残します。URL全体ではなく、パラメータの値を1つずつ入れてください。全体を入れるとhttps://がhttps%3A%2F%2Fになります。',
      },
      {
        question: 'スペースは%20と+のどちらで書きますか？',
        answer:
          'HTMLフォームはクエリ文字列に+を書き、ほとんどのサーバーはそこで両方をスペースとして読みます。URLのパスでは+はただのプラス記号なので、どこでも安全なのは%20です。クエリの値に本当のプラス記号を入れるときは%2Bと書きます。',
      },
      {
        question: 'デコードに失敗するのはなぜですか？',
        answer:
          '%の後には2桁の16進数が必要で、バイト列は正しいUTF-8でなければなりません。そのため「Decode」で100%や、古い文字コードで作られたcaf%E9を入れるとエラーになります。パーセント記号そのものは%25と書きます。',
      },
      {
        question: 'URLに%2520が出てくるのはなぜですか？',
        answer:
          '2回エンコードされた値です。スペースが%20になり、その%がさらに%25になっています。2回デコードすると元のテキストに戻ります。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}${PRIVACY['ja-JP'].saved}${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '将文本编码成可以放进URL的值，也可以解码还原。有特殊含义的字符和非ASCII字符，会按UTF-8的每个字节写成%加两位十六进制数。',
    steps: [
      '选择“Encode”或“Decode”，在“输入”中输入或粘贴文本。',
      '如果空格要写成加号，或者原文已经这样写，请勾选“空格使用+”。',
      '复制结果。点击“交换输入/输出”可以把结果再转换回来。',
    ],
    examples: [
      {
        title: '编码参数值',
        text: '如果不编码，&后面的内容会被当成新的参数。',
        values: [
          ['输入', TEXT],
          ['结果', ENCODED],
        ],
      },
      {
        title: '解码表单提交的值',
        text: '表单把空格写成+。选择“Decode”并勾选“空格使用+”即可读取。',
        values: [
          ['输入', PLUS],
          ['结果', PLUS_DECODED],
        ],
      },
    ],
    questions: [
      {
        question: '用的是encodeURI还是encodeURIComponent？',
        answer:
          '用的是encodeURIComponent，它针对单个值，: / ? & = # 等字符也会编码。encodeURI针对完整的地址，会保留这些字符。所以请逐个编码参数值，不要放入整个URL，否则https://会变成https%3A%2F%2F。',
      },
      {
        question: '空格应该写成%20还是+？',
        answer:
          'HTML表单在查询字符串中写+，大多数服务器在查询字符串中两种都能识别。在URL路径中，+只是普通的加号，所以%20在任何位置都可靠。如果查询值中要写真正的加号，请写成%2B。',
      },
      {
        question: '为什么解码失败？',
        answer:
          '%后面必须是两位十六进制数，而且字节必须是有效的UTF-8。因此用“Decode”处理100%或由旧编码生成的caf%E9时会报错。百分号本身要写成%25。',
      },
      {
        question: '为什么URL中会出现%2520？',
        answer:
          '说明编码了两次：空格先变成%20，其中的%又变成%25。解码两次就能得到原文。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}${PRIVACY['zh-CN'].saved}${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Codifica texto para usarlo como valor en una URL y lo decodifica de nuevo. Los caracteres con un significado especial o fuera de ASCII se escriben como % y dos cifras hexadecimales por cada byte UTF-8.',
    steps: [
      'Elige «Encode» o «Decode» y escribe o pega el texto en «Entrada».',
      'Activa «Usar + para espacios» si los espacios deben escribirse, o ya están escritos, con el signo más.',
      'Copia el resultado o pulsa «Intercambiar entrada/salida» para convertirlo de vuelta.',
    ],
    examples: [
      {
        title: 'Codificar el valor de un parámetro',
        text: 'Sin codificar, el & empezaría un parámetro nuevo.',
        values: [
          ['Entrada', TEXT],
          ['Resultado', ENCODED],
        ],
      },
      {
        title: 'Decodificar un valor de un formulario',
        text: 'Los formularios escriben el espacio como +. Elige «Decode» y activa «Usar + para espacios» para leerlo.',
        values: [
          ['Entrada', PLUS],
          ['Resultado', PLUS_DECODED],
        ],
      },
    ],
    questions: [
      {
        question: '¿Usa encodeURI o encodeURIComponent?',
        answer:
          'encodeURIComponent, pensado para un solo valor. También codifica caracteres como : / ? & = y #. encodeURI los deja igual porque está pensado para una dirección completa. Por eso conviene codificar aquí cada valor y no la URL entera: https:// se convertiría en https%3A%2F%2F.',
      },
      {
        question: '¿El espacio se escribe %20 o +?',
        answer:
          'Los formularios HTML escriben + en la cadena de consulta, y la mayoría de los servidores entienden ambos ahí. En la ruta de una URL, + es un signo más normal, así que %20 es la opción segura en todas partes. Un signo más real en un valor de consulta se escribe %2B.',
      },
      {
        question: '¿Por qué falla la decodificación?',
        answer:
          'Después de % debe haber dos cifras hexadecimales, y los bytes deben ser UTF-8 válido. Por eso «Decode» da un error con 100% y con caf%E9, que procede de una codificación antigua. El signo de porcentaje se escribe %25.',
      },
      {
        question: '¿Por qué aparece %2520 en una URL?',
        answer:
          'Se codificó dos veces: el espacio pasó a ser %20 y luego su % pasó a ser %25. Decodifícalo dos veces para obtener el texto original.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} ${PRIVACY['es-ES'].saved} ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
