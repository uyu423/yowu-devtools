import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const ALGORITHM = 'SHA-256';
const TEXT = 'hello';
const HASH = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';
const MESSAGE = 'The quick brown fox jumps over the lazy dog';
const KEY = 'key';
const MAC = 'f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8';

export const hashHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Calculates the MD5, SHA-1, SHA-256 or SHA-512 hash of a text or a file, and HMAC values with a secret key.',
    steps: [
      'Enter the text under “Text”, or open a file with “Choose File” or by dropping it there. Files can have up to 100 MB.',
      'Choose “Hash”, or “HMAC” if you have a key. Select the “Algorithm” and, under “Output Encoding”, hex, Base64 or Base64URL.',
      'Copy the value under “Hash Result”. In HMAC mode you can paste an expected value under “Verification” to compare it.',
    ],
    examples: [
      {
        title: 'SHA-256 of a word',
        text: 'The same text always gives the same hash. A single changed letter gives a completely different one.',
        values: [
          ['Text', TEXT],
          ['Algorithm', ALGORITHM],
          ['Hash Result', HASH],
        ],
      },
      {
        title: 'HMAC with a key',
        text: 'Choose “HMAC” and leave the key encoding at “Raw Text (UTF-8)”.',
        values: [
          ['Text', MESSAGE],
          ['HMAC Key', KEY],
          ['Algorithm', ALGORITHM],
          ['Hash Result', MAC],
        ],
      },
    ],
    questions: [
      {
        question: 'Can a hash be turned back into the text?',
        answer:
          'No, a hash cannot be decrypted. But short or common texts can be found by hashing many guesses and comparing the results. So a plain hash does not hide a phone number or a simple password.',
      },
      {
        question: 'Can I use MD5 or SHA-256 for passwords?',
        answer:
          'Not for storing them. All four hashes are made to be fast, so an attacker can try huge numbers of passwords. Use a function made for passwords, such as Argon2, scrypt or bcrypt; this tool does not offer them. MD5 and SHA-1 are also unsafe for signatures, because different data with the same hash can be created. They are still fine for finding accidental changes in a file.',
      },
      {
        question: 'Why does my terminal show another hash?',
        answer:
          'Often because of an invisible line break: echo adds one, printf does not. Another reason is a different encoding; this tool uses UTF-8. Every byte counts, also spaces at the end and Windows line breaks.',
      },
      {
        question: 'What is HMAC for?',
        answer:
          'It combines the hash with a secret key. Whoever knows the key can check that a message was not changed and comes from someone with the same key. Webhooks and tokens with HS256 are signed in this way.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} The text is saved unencrypted in this browser until you press “Reset Tool”; the content of files is not. The key is only saved if you turn on “Remember the key in this browser”. A link made with “Share State” contains the text, but the key only if you choose “Copy with secrets”. ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '텍스트나 파일의 MD5, SHA-1, SHA-256, SHA-512 해시를 계산합니다. 비밀 키를 쓰는 HMAC 값도 계산할 수 있습니다.',
    steps: [
      '‘텍스트’에 내용을 입력합니다. 파일은 ‘파일 선택’으로 열거나 그 자리에 끌어다 놓습니다. 100MB까지 열 수 있습니다.',
      '‘Hash’를 선택합니다. 키가 있으면 ‘HMAC’을 선택합니다. ‘알고리즘’을 선택하고 ‘출력 인코딩’에서 Hex, Base64, Base64URL 중 하나를 고릅니다.',
      '‘Hash 결과’의 값을 복사합니다. HMAC 모드에서는 ‘검증’에 예상 값을 붙여넣어 비교할 수 있습니다.',
    ],
    examples: [
      {
        title: '단어의 SHA-256',
        text: '같은 텍스트는 항상 같은 해시가 됩니다. 한 글자만 달라도 전혀 다른 값이 나옵니다.',
        values: [
          ['텍스트', TEXT],
          ['알고리즘', ALGORITHM],
          ['Hash 결과', HASH],
        ],
      },
      {
        title: '키를 쓰는 HMAC',
        text: '‘HMAC’을 선택하고 Key 인코딩은 ‘Raw Text (UTF-8)’로 둡니다.',
        values: [
          ['텍스트', MESSAGE],
          ['HMAC Key', KEY],
          ['알고리즘', ALGORITHM],
          ['Hash 결과', MAC],
        ],
      },
    ],
    questions: [
      {
        question: '해시를 원래 텍스트로 되돌릴 수 있나요?',
        answer:
          '아니요, 해시는 복호화할 수 없습니다. 하지만 짧거나 흔한 텍스트는 여러 후보의 해시를 구해 비교하는 방법으로 알아낼 수 있습니다. 그래서 전화번호나 단순한 비밀번호는 해시로 바꿔도 숨겨지지 않습니다.',
      },
      {
        question: 'MD5나 SHA-256으로 비밀번호를 저장해도 되나요?',
        answer:
          '저장용으로는 쓰지 마세요. 4개 해시 모두 빠르게 계산되도록 만들어져서 공격자가 엄청난 수의 비밀번호를 대입해 볼 수 있습니다. Argon2, scrypt, bcrypt처럼 비밀번호용으로 만든 함수를 쓰세요. 이 도구는 이런 함수를 지원하지 않습니다. MD5와 SHA-1은 해시가 같은 서로 다른 데이터를 만들 수 있어 서명에도 안전하지 않습니다. 파일이 실수로 바뀌었는지 확인하는 용도로는 쓸 수 있습니다.',
      },
      {
        question: '터미널에서 구한 해시와 왜 다른가요?',
        answer:
          '보이지 않는 줄바꿈 때문인 경우가 많습니다. echo는 끝에 줄바꿈을 붙이고 printf는 붙이지 않습니다. 인코딩이 달라도 값이 달라지며, 이 도구는 UTF-8을 씁니다. 끝에 있는 공백과 Windows 줄바꿈까지 모든 바이트가 결과에 영향을 줍니다.',
      },
      {
        question: 'HMAC은 언제 쓰나요?',
        answer:
          '해시에 비밀 키를 더한 값입니다. 키를 아는 사람은 메시지가 바뀌지 않았고 같은 키를 가진 쪽에서 보냈다는 사실을 확인할 수 있습니다. 웹훅과 HS256 토큰을 이 방식으로 서명합니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} 텍스트는 ‘도구 초기화’를 누를 때까지 이 브라우저에 암호화되지 않은 채 저장되고 파일 내용은 저장되지 않습니다. 키는 ‘이 브라우저에 키 저장’을 켰을 때만 저장됩니다. ‘상태 공유’로 만든 링크에는 텍스트가 들어가고, 키는 ‘비밀 정보 포함하여 복사’를 선택했을 때만 들어갑니다. ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'テキストやファイルのMD5、SHA-1、SHA-256、SHA-512ハッシュを計算します。秘密鍵を使うHMACの値も計算できます。',
    steps: [
      '「テキスト」に入力するか、「ファイルを選択」またはドラッグ＆ドロップでファイルを開きます。ファイルは100MBまでです。',
      '「Hash」を選びます。鍵があるときは「HMAC」を選びます。「アルゴリズム」を選び、「出力エンコーディング」でHex、Base64、Base64URLのいずれかを選びます。',
      '「Hash結果」の値をコピーします。HMACモードでは「検証」に期待する値を貼り付けて比較できます。',
    ],
    examples: [
      {
        title: '単語のSHA-256',
        text: '同じテキストからは必ず同じハッシュが得られます。1文字でも違うと、まったく別の値になります。',
        values: [
          ['テキスト', TEXT],
          ['アルゴリズム', ALGORITHM],
          ['Hash結果', HASH],
        ],
      },
      {
        title: '鍵を使うHMAC',
        text: '「HMAC」を選び、鍵のエンコーディングは「Raw Text (UTF-8)」のままにします。',
        values: [
          ['テキスト', MESSAGE],
          ['HMAC Key', KEY],
          ['アルゴリズム', ALGORITHM],
          ['Hash結果', MAC],
        ],
      },
    ],
    questions: [
      {
        question: 'ハッシュを元のテキストに戻せますか？',
        answer:
          'いいえ、ハッシュは復号できません。ただし、短いテキストやよくあるテキストは、多くの候補のハッシュを計算して比べれば見つけられます。電話番号や単純なパスワードは、ハッシュにしても隠せません。',
      },
      {
        question: 'MD5やSHA-256でパスワードを保存できますか？',
        answer:
          '保存には使わないでください。4つのハッシュはどれも高速に計算できるため、攻撃者が膨大な数のパスワードを試せます。Argon2、scrypt、bcryptなど、パスワード用の関数を使ってください。このツールは対応していません。MD5とSHA-1は、同じハッシュになる別のデータを作れるため、署名にも安全ではありません。ファイルの偶然の変化を見つける用途には使えます。',
      },
      {
        question: 'ターミナルのハッシュと違うのはなぜですか？',
        answer:
          '見えない改行が原因であることが多いです。echoは末尾に改行を付け、printfは付けません。文字コードが違う場合も値が変わります。このツールはUTF-8を使います。末尾のスペースやWindowsの改行も含め、すべてのバイトが結果に影響します。',
      },
      {
        question: 'HMACは何に使いますか？',
        answer:
          'ハッシュに秘密鍵を組み合わせた値です。鍵を知っている人は、メッセージが変更されておらず、同じ鍵を持つ相手から届いたことを確認できます。WebhookやHS256のトークンはこの方法で署名されています。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}テキストは「ツールをリセット」を押すまで、暗号化されずにこのブラウザに保存されます。ファイルの中身は保存されません。鍵は「このブラウザに鍵を保存」をオンにしたときだけ保存されます。「状態を共有」で作ったリンクにはテキストが含まれ、鍵は「機密情報を含めてコピー」を選んだときだけ含まれます。${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '计算文本或文件的MD5、SHA-1、SHA-256或SHA-512哈希值，也可以用密钥计算HMAC。',
    steps: [
      '在“文本”中输入内容，或者用“选择文件”打开文件，也可以把文件拖放到此处。文件不超过100 MB。',
      '选择“Hash”，如果有密钥则选择“HMAC”。选择“算法”，并在“输出编码”中选择Hex、Base64或Base64URL。',
      '复制“Hash结果”中的值。在HMAC模式下，可以把预期值粘贴到“验证”中进行比较。',
    ],
    examples: [
      {
        title: '一个单词的SHA-256',
        text: '相同的文本总是得到相同的哈希值。只要改动一个字母，结果就完全不同。',
        values: [
          ['文本', TEXT],
          ['算法', ALGORITHM],
          ['Hash结果', HASH],
        ],
      },
      {
        title: '使用密钥的HMAC',
        text: '选择“HMAC”，密钥编码保持为“Raw Text (UTF-8)”。',
        values: [
          ['文本', MESSAGE],
          ['HMAC Key', KEY],
          ['算法', ALGORITHM],
          ['Hash结果', MAC],
        ],
      },
    ],
    questions: [
      {
        question: '哈希值可以还原成文本吗？',
        answer:
          '不可以，哈希值无法解密。但是，对大量猜测的内容计算哈希再比较，就能找出较短或常见的文本。所以电话号码或简单的密码即使做了哈希也藏不住。',
      },
      {
        question: '可以用MD5或SHA-256保存密码吗？',
        answer:
          '不要用来保存密码。这四种哈希的计算速度都很快，攻击者可以尝试极多的密码。请使用专为密码设计的函数，例如Argon2、scrypt或bcrypt，本工具不提供这些函数。MD5和SHA-1还可以构造出哈希值相同的不同数据，因此也不能安全地用于签名，但仍可用来发现文件的意外改动。',
      },
      {
        question: '为什么和终端里的哈希值不同？',
        answer:
          '常见原因是看不见的换行：echo会在末尾添加换行，printf不会。编码不同也会导致结果不同，本工具使用UTF-8。每个字节都会影响结果，包括末尾的空格和Windows换行符。',
      },
      {
        question: 'HMAC有什么用？',
        answer:
          '它把哈希和密钥结合起来。知道密钥的人可以确认消息没有被改动，并且来自拥有同一密钥的一方。Webhook和HS256令牌就是这样签名的。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}文本会以未加密的形式保存在此浏览器中，直到您点击“重置工具”；文件内容不会保存。密钥只有在打开“在此浏览器中保存密钥”时才会保存。用“分享状态”生成的链接包含文本，只有选择“复制（含机密信息）”时才包含密钥。${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Calcula el hash MD5, SHA-1, SHA-256 o SHA-512 de un texto o un archivo, y valores HMAC con una clave secreta.',
    steps: [
      'Escribe el texto en «Texto», o abre un archivo con «Elegir archivo» o arrastrándolo hasta ahí. Los archivos pueden tener hasta 100 MB.',
      'Elige «Hash», o «HMAC» si tienes una clave. Selecciona el «Algoritmo» y, en «Codificación de salida», hex, Base64 o Base64URL.',
      'Copia el valor de «Resultado Hash». En el modo HMAC puedes pegar un valor esperado en «Verificación» para compararlo.',
    ],
    examples: [
      {
        title: 'SHA-256 de una palabra',
        text: 'El mismo texto siempre da el mismo hash. Si cambia una sola letra, el resultado es totalmente distinto.',
        values: [
          ['Texto', TEXT],
          ['Algoritmo', ALGORITHM],
          ['Resultado Hash', HASH],
        ],
      },
      {
        title: 'HMAC con una clave',
        text: 'Elige «HMAC» y deja la codificación de la clave en «Texto Raw (UTF-8)».',
        values: [
          ['Texto', MESSAGE],
          ['Key HMAC', KEY],
          ['Algoritmo', ALGORITHM],
          ['Resultado Hash', MAC],
        ],
      },
    ],
    questions: [
      {
        question: '¿Se puede recuperar el texto a partir del hash?',
        answer:
          'No, un hash no se puede descifrar. Pero los textos cortos o comunes se pueden encontrar calculando el hash de muchas posibilidades y comparando. Por eso un hash no oculta un número de teléfono ni una contraseña sencilla.',
      },
      {
        question: '¿Puedo usar MD5 o SHA-256 para contraseñas?',
        answer:
          'No para guardarlas. Los cuatro hashes están hechos para ser rápidos, así que un atacante puede probar cantidades enormes de contraseñas. Usa una función pensada para contraseñas, como Argon2, scrypt o bcrypt; esta herramienta no las ofrece. MD5 y SHA-1 tampoco son seguros para firmas, porque se pueden crear datos distintos con el mismo hash. Siguen sirviendo para detectar cambios accidentales en un archivo.',
      },
      {
        question: '¿Por qué mi terminal muestra otro hash?',
        answer:
          'A menudo por un salto de línea invisible: echo añade uno y printf no. Otra causa es una codificación distinta; esta herramienta usa UTF-8. Cuenta cada byte, también los espacios al final y los saltos de línea de Windows.',
      },
      {
        question: '¿Para qué sirve HMAC?',
        answer:
          'Combina el hash con una clave secreta. Quien conoce la clave puede comprobar que un mensaje no ha cambiado y que viene de alguien con la misma clave. Así se firman los webhooks y los tokens con HS256.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} El texto queda guardado sin cifrar en este navegador hasta que pulses «Restablecer herramienta»; el contenido de los archivos, no. La clave solo se guarda si activas «Recordar la clave en este navegador». Un enlace creado con «Compartir estado» contiene el texto, pero la clave solo si eliges «Copiar con secretos». ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
