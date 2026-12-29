import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const TEXT = 'Hello, World!';
const ENCODED = 'SGVsbG8sIFdvcmxkIQ==';
const SYMBOLS = '???>>>?';
const URL_SAFE = 'Pz8_Pj4-Pw';

export const base64Help: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Converts text to Base64 and Base64 back to text. Text is read and written as UTF-8, so accents, Korean, Chinese and emoji work too.',
    steps: [
      'Choose “Encode” and type under “Text Input”, or choose “Decode” and paste under “Base64 Input”.',
      'Turn on “URL Safe” if the result is for a URL or a file name, or if the Base64 text contains - or _.',
      'Copy the result, or press “Input/Output Swap” to convert it back.',
    ],
    examples: [
      {
        title: 'Encode a text',
        text: 'The = signs at the end fill the last group of four characters.',
        values: [
          ['Text Input', TEXT],
          ['Result', ENCODED],
        ],
      },
      {
        title: 'Encode for a URL',
        text: 'With “URL Safe”, + becomes -, / becomes _ and the = signs are left out. Without it the result would be Pz8/Pj4+Pw==.',
        values: [
          ['Text Input', SYMBOLS],
          ['Result', URL_SAFE],
        ],
      },
    ],
    questions: [
      {
        question: 'Is Base64 encryption?',
        answer:
          'No. It has no key, and everyone can decode it, as this tool does. Base64 only writes data with 64 harmless characters so that it survives in places meant for text, such as email or JSON. Do not use it to hide passwords or tokens.',
      },
      {
        question: 'How much longer does the text get?',
        answer:
          'About a third. Every 3 bytes become 4 characters, and an incomplete last group is filled up with =.',
      },
      {
        question: 'Can I convert images or other files?',
        answer:
          'No, this tool only handles text. If the decoded data is not UTF-8 text, for example an image, the tool says so and shows � in place of the bytes it cannot read.',
      },
      {
        question: 'Why does decoding fail?',
        answer:
          'Usually because the text contains characters that Base64 does not use, or because part of it is missing. If it contains - or _, turn on “URL Safe”. Line breaks are no problem.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} ${PRIVACY['en-US'].saved} ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '텍스트를 Base64로, Base64를 텍스트로 변환합니다. 텍스트를 UTF-8로 읽고 쓰기 때문에 한글, 한자, 이모지도 변환됩니다.',
    steps: [
      '‘Encode’를 선택하고 ‘텍스트 입력’에 입력하거나, ‘Decode’를 선택하고 ‘Base64 입력’에 붙여넣습니다.',
      '결과를 URL이나 파일 이름에 쓰거나 Base64 텍스트에 -나 _가 들어 있으면 ‘URL Safe’를 켭니다.',
      '결과를 복사합니다. ‘입력/출력 전환’을 누르면 결과를 다시 원래대로 변환합니다.',
    ],
    examples: [
      {
        title: '텍스트 인코딩',
        text: '끝의 =는 마지막 4글자 자리를 채우는 문자입니다.',
        values: [
          ['텍스트 입력', TEXT],
          ['결과', ENCODED],
        ],
      },
      {
        title: 'URL에 넣을 값 인코딩',
        text: '‘URL Safe’를 켜면 +는 -로, /는 _로 바뀌고 =는 생략됩니다. 끄면 결과는 Pz8/Pj4+Pw==입니다.',
        values: [
          ['텍스트 입력', SYMBOLS],
          ['결과', URL_SAFE],
        ],
      },
    ],
    questions: [
      {
        question: 'Base64는 암호화인가요?',
        answer:
          '아닙니다. 키가 없어서 이 도구처럼 누구나 디코딩할 수 있습니다. Base64는 이메일이나 JSON처럼 텍스트만 담는 곳에 데이터를 넣을 수 있게 64개 문자로 바꿔 쓰는 방식입니다. 비밀번호나 토큰을 숨기는 데 쓰지 마세요.',
      },
      {
        question: '길이가 얼마나 늘어나나요?',
        answer:
          '약 3분의 1이 늘어납니다. 3바이트가 4글자로 바뀌고, 마지막에 모자란 자리는 =로 채웁니다.',
      },
      {
        question: '이미지나 다른 파일도 변환할 수 있나요?',
        answer:
          '아니요, 텍스트만 변환합니다. 이미지처럼 UTF-8 텍스트가 아닌 데이터를 디코딩하면 안내가 표시되고, 읽을 수 없는 바이트 자리에 �가 나옵니다.',
      },
      {
        question: '디코딩이 왜 실패하나요?',
        answer:
          'Base64에 없는 문자가 들어 있거나 일부가 잘린 경우가 많습니다. -나 _가 들어 있으면 ‘URL Safe’를 켜세요. 줄바꿈은 있어도 됩니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} ${PRIVACY['ko-KR'].saved} ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'テキストをBase64に、Base64をテキストに変換します。テキストはUTF-8として読み書きするため、日本語や絵文字も変換できます。',
    steps: [
      '「Encode」を選んで「テキスト入力」に入力するか、「Decode」を選んで「Base64入力」に貼り付けます。',
      '結果をURLやファイル名に使うとき、またはBase64のテキストに-や_が含まれるときは「URL Safe」をオンにします。',
      '結果をコピーします。「入力/出力を交換」を押すと、結果を元に戻せます。',
    ],
    examples: [
      {
        title: 'テキストをエンコードする',
        text: '末尾の=は、最後の4文字に足りない分を埋める文字です。',
        values: [
          ['テキスト入力', TEXT],
          ['結果', ENCODED],
        ],
      },
      {
        title: 'URL用にエンコードする',
        text: '「URL Safe」をオンにすると、+は-に、/は_になり、=は省かれます。オフのときの結果はPz8/Pj4+Pw==です。',
        values: [
          ['テキスト入力', SYMBOLS],
          ['結果', URL_SAFE],
        ],
      },
    ],
    questions: [
      {
        question: 'Base64は暗号化ですか？',
        answer:
          'いいえ。鍵がなく、このツールのように誰でもデコードできます。Base64は、メールやJSONのようなテキスト用の場所にデータを入れられるよう、64種類の文字で書き表す方式です。パスワードやトークンを隠す目的には使わないでください。',
      },
      {
        question: 'どのくらい長くなりますか？',
        answer:
          '約3分の1長くなります。3バイトが4文字になり、最後に足りない分は=で埋めます。',
      },
      {
        question: '画像などのファイルも変換できますか？',
        answer:
          'いいえ、扱えるのはテキストだけです。画像のようにUTF-8のテキストではないデータをデコードすると、その旨が表示され、読めないバイトは�になります。',
      },
      {
        question: 'デコードに失敗するのはなぜですか？',
        answer:
          'Base64で使わない文字が含まれているか、一部が欠けている場合がほとんどです。-や_が含まれるときは「URL Safe」をオンにしてください。改行はあってもかまいません。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}${PRIVACY['ja-JP'].saved}${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '将文本转换为Base64，也可以将Base64转换回文本。文本按UTF-8读写，因此中文和表情符号也能转换。',
    steps: [
      '选择“Encode”并在“文本输入”中输入，或选择“Decode”并在“Base64输入”中粘贴。',
      '如果结果用于URL或文件名，或者Base64文本中含有-或_，请勾选“URL Safe”。',
      '复制结果。点击“交换输入/输出”可以把结果再转换回来。',
    ],
    examples: [
      {
        title: '编码文本',
        text: '末尾的=用来补足最后一组的4个字符。',
        values: [
          ['文本输入', TEXT],
          ['结果', ENCODED],
        ],
      },
      {
        title: '编码用于URL的值',
        text: '勾选“URL Safe”后，+变成-，/变成_，并省略=。不勾选时结果是Pz8/Pj4+Pw==。',
        values: [
          ['文本输入', SYMBOLS],
          ['结果', URL_SAFE],
        ],
      },
    ],
    questions: [
      {
        question: 'Base64是加密吗？',
        answer:
          '不是。它没有密钥，任何人都能像本工具这样解码。Base64只是用64个普通字符来表示数据，以便放进电子邮件、JSON等只适合文本的地方。请不要用它来隐藏密码或令牌。',
      },
      {
        question: '编码后会变长多少？',
        answer: '大约增加三分之一。每3个字节变成4个字符，最后不足的部分用=补齐。',
      },
      {
        question: '可以转换图片或其他文件吗？',
        answer:
          '不可以，本工具只处理文本。如果解码后的数据不是UTF-8文本（例如图片），工具会给出提示，并用�代替无法读取的字节。',
      },
      {
        question: '为什么解码失败？',
        answer:
          '通常是因为文本中有Base64不使用的字符，或者缺少了一部分。如果含有-或_，请勾选“URL Safe”。有换行也没关系。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}${PRIVACY['zh-CN'].saved}${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Convierte texto a Base64 y Base64 a texto. El texto se lee y se escribe en UTF-8, así que también funcionan los acentos, la ñ y los emojis.',
    steps: [
      'Elige «Encode» y escribe en «Entrada de texto», o elige «Decode» y pega el contenido en «Entrada Base64».',
      'Activa «URL Safe» si el resultado es para una URL o un nombre de archivo, o si el texto Base64 contiene - o _.',
      'Copia el resultado o pulsa «Intercambiar entrada/salida» para convertirlo de vuelta.',
    ],
    examples: [
      {
        title: 'Codificar un texto',
        text: 'Los signos = del final completan el último grupo de cuatro caracteres.',
        values: [
          ['Entrada de texto', TEXT],
          ['Resultado', ENCODED],
        ],
      },
      {
        title: 'Codificar para una URL',
        text: 'Con «URL Safe», + pasa a ser -, / pasa a ser _ y los signos = se omiten. Sin esa opción, el resultado sería Pz8/Pj4+Pw==.',
        values: [
          ['Entrada de texto', SYMBOLS],
          ['Resultado', URL_SAFE],
        ],
      },
    ],
    questions: [
      {
        question: '¿Base64 es un cifrado?',
        answer:
          'No. No tiene clave y cualquiera puede decodificarlo, como hace esta herramienta. Base64 solo escribe los datos con 64 caracteres inofensivos para poder incluirlos donde se espera texto, como un correo o un JSON. No lo uses para ocultar contraseñas ni tokens.',
      },
      {
        question: '¿Cuánto aumenta la longitud?',
        answer:
          'Alrededor de un tercio. Cada 3 bytes se convierten en 4 caracteres, y el último grupo incompleto se rellena con =.',
      },
      {
        question: '¿Puedo convertir imágenes u otros archivos?',
        answer:
          'No, la herramienta solo trabaja con texto. Si los datos decodificados no son texto UTF-8, por ejemplo una imagen, la herramienta lo indica y muestra � en lugar de los bytes que no puede leer.',
      },
      {
        question: '¿Por qué falla la decodificación?',
        answer:
          'Casi siempre porque el texto contiene caracteres que Base64 no usa o porque falta una parte. Si contiene - o _, activa «URL Safe». Los saltos de línea no son un problema.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} ${PRIVACY['es-ES'].saved} ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
