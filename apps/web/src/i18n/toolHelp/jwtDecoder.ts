import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx. The token is the
// well-known example of jwt.io; its key is public.
const TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
const HEADER = '{"alg":"HS256","typ":"JWT"}';
const PAYLOAD = '{"sub":"1234567890","name":"John Doe","iat":1516239022}';
const KEY = 'your-256-bit-secret';

export const jwtDecoderHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Shows the header and payload of a JSON Web Token (JWT) in readable form and, if you have the key, checks its signature.',
    steps: [
      'Paste the token under “JWT Token”. Header and payload appear at once.',
      'Look at “Validation Status” to see if the token has expired.',
      'To check the signature, enter the secret or the public key under “Verification Key”.',
    ],
    examples: [
      {
        title: 'Decode a token and check it',
        text: 'This is a widely used sample token. With the key below, the tool shows “Verified”.',
        values: [
          ['JWT Token', TOKEN],
          ['Header', HEADER],
          ['Payload', PAYLOAD],
          ['Verification Key', KEY],
        ],
      },
    ],
    questions: [
      {
        question: 'Is a decoded token genuine?',
        answer:
          'Not necessarily. Everyone can write a token with any content; only the signature shows who made it. “Valid” under “Validation Status” only means that the times in exp and nbf fit the current time. Your server has to check the signature of every token.',
      },
      {
        question: 'Why can the token be read without a key?',
        answer:
          'Header and payload are only encoded as Base64URL, not encrypted. The key is for the signature. So do not put passwords or other secrets in a payload. Encrypted tokens (JWE), which have five parts, cannot be read here.',
      },
      {
        question: 'Which keys can I use?',
        answer:
          'For HS256, HS384 and HS512, enter the secret. For RS, PS and ES with 256, 384 or 512, paste the public key as PEM text that starts with BEGIN PUBLIC KEY. Certificates, JWK keys and EdDSA are not supported.',
      },
      {
        question: 'Why does the check fail with the right secret?',
        answer:
          'The tool uses the secret as it is written. Some services show it encoded as Base64 and sign with the decoded bytes, and then the check fails here. Also make sure that the token is complete.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} The token is saved unencrypted in this browser until you press “Reset Tool”. The key is only saved if you turn on “Remember the key in this browser”. A link made with “Share State” contains the token, but the key only if you choose “Copy with secrets”. Whoever has a valid token can often act as you, so do not share such links. ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      'JSON Web Token(JWT)의 헤더와 페이로드를 읽을 수 있게 보여 줍니다. 키가 있으면 서명도 검증합니다.',
    steps: [
      '‘JWT Token’에 토큰을 붙여넣으면 헤더와 페이로드가 바로 나타납니다.',
      '‘검증 상태’에서 토큰이 만료되었는지 확인합니다.',
      '서명을 검증하려면 ‘검증 Key’에 비밀 키나 공개 키를 입력합니다.',
    ],
    examples: [
      {
        title: '토큰 디코딩과 서명 검증',
        text: '널리 쓰이는 예제 토큰입니다. 아래 키를 입력하면 ‘검증됨’이 표시됩니다.',
        values: [
          ['JWT Token', TOKEN],
          ['Header', HEADER],
          ['Payload', PAYLOAD],
          ['검증 Key', KEY],
        ],
      },
    ],
    questions: [
      {
        question: '디코딩되면 믿을 수 있는 토큰인가요?',
        answer:
          '그렇지 않습니다. 토큰은 누구나 아무 내용으로 만들 수 있고, 누가 만들었는지는 서명으로만 알 수 있습니다. ‘검증 상태’의 ‘유효함’은 exp와 nbf의 시각이 현재 시각에 맞는다는 뜻입니다. 서버에서는 모든 토큰의 서명을 검증해야 합니다.',
      },
      {
        question: '키가 없는데 왜 내용이 보이나요?',
        answer:
          '헤더와 페이로드는 암호화되지 않고 Base64URL로 인코딩만 되어 있습니다. 키는 서명에 쓰입니다. 그래서 페이로드에 비밀번호 같은 비밀 정보를 넣으면 안 됩니다. 5개 부분으로 된 암호화 토큰(JWE)은 여기서 읽을 수 없습니다.',
      },
      {
        question: '어떤 키를 쓸 수 있나요?',
        answer:
          'HS256, HS384, HS512에는 비밀 키를 입력합니다. RS, PS, ES의 256, 384, 512에는 BEGIN PUBLIC KEY로 시작하는 PEM 형식의 공개 키를 붙여넣습니다. 인증서, JWK 키, EdDSA는 지원하지 않습니다.',
      },
      {
        question: '비밀 키가 맞는데 왜 검증에 실패하나요?',
        answer:
          '이 도구는 비밀 키를 적힌 그대로 씁니다. 비밀 키를 Base64로 보여 주고 서명할 때는 디코딩한 바이트를 쓰는 서비스가 있는데, 이 경우 여기서는 검증에 실패합니다. 토큰이 끝까지 복사되었는지도 확인하세요.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} 토큰은 ‘도구 초기화’를 누를 때까지 이 브라우저에 암호화되지 않은 채 저장됩니다. 키는 ‘이 브라우저에 키 저장’을 켰을 때만 저장됩니다. ‘상태 공유’로 만든 링크에는 토큰이 들어가고, 키는 ‘비밀 정보 포함하여 복사’를 선택했을 때만 들어갑니다. 유효한 토큰을 가진 사람은 그 계정으로 요청할 수 있는 경우가 많으니 이런 링크는 공유하지 마세요. ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'JSON Web Token（JWT）のヘッダーとペイロードを読める形で表示します。鍵があれば署名も検証します。',
    steps: [
      '「JWT Token」にトークンを貼り付けると、ヘッダーとペイロードがすぐに表示されます。',
      '「検証ステータス」で、トークンの期限が切れていないか確認します。',
      '署名を検証するには、「検証Key」に秘密鍵または公開鍵を入力します。',
    ],
    examples: [
      {
        title: 'トークンをデコードして検証する',
        text: '広く使われているサンプルのトークンです。下の鍵を入力すると「検証済み」と表示されます。',
        values: [
          ['JWT Token', TOKEN],
          ['Header', HEADER],
          ['Payload', PAYLOAD],
          ['検証Key', KEY],
        ],
      },
    ],
    questions: [
      {
        question: 'デコードできれば本物のトークンですか？',
        answer:
          'そうとは限りません。トークンは誰でも好きな内容で作れ、誰が作ったかは署名でしかわかりません。「検証ステータス」の「有効」は、expとnbfの時刻が現在時刻に合っているという意味です。サーバーでは、すべてのトークンの署名を検証する必要があります。',
      },
      {
        question: '鍵がないのに内容が読めるのはなぜですか？',
        answer:
          'ヘッダーとペイロードは暗号化されておらず、Base64URLでエンコードされているだけです。鍵は署名に使われます。ペイロードにパスワードなどの秘密を入れないでください。5つの部分からなる暗号化トークン（JWE）は、ここでは読めません。',
      },
      {
        question: 'どの鍵を使えますか？',
        answer:
          'HS256、HS384、HS512では秘密鍵を入力します。RS、PS、ESの256、384、512では、BEGIN PUBLIC KEYで始まるPEM形式の公開鍵を貼り付けます。証明書、JWKの鍵、EdDSAには対応していません。',
      },
      {
        question: '鍵は正しいのに検証に失敗するのはなぜですか？',
        answer:
          'このツールは秘密鍵を書かれたとおりに使います。秘密鍵をBase64で表示し、署名にはデコードしたバイト列を使うサービスもあり、その場合はここでの検証に失敗します。トークンが最後までコピーされているかも確認してください。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}トークンは「ツールをリセット」を押すまで、暗号化されずにこのブラウザに保存されます。鍵は「このブラウザに鍵を保存」をオンにしたときだけ保存されます。「状態を共有」で作ったリンクにはトークンが含まれ、鍵は「機密情報を含めてコピー」を選んだときだけ含まれます。有効なトークンを持つ人は本人として操作できることが多いため、そのようなリンクは共有しないでください。${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '以可读的形式显示JSON Web Token（JWT）的头部和载荷。如果有密钥，还可以验证签名。',
    steps: [
      '将令牌粘贴到“JWT Token”，头部和载荷会立即显示。',
      '在“验证状态”中查看令牌是否过期。',
      '要验证签名，请在“验证Key”中输入密钥或公钥。',
    ],
    examples: [
      {
        title: '解码并验证令牌',
        text: '这是广泛使用的示例令牌。输入下面的密钥后会显示“已验证”。',
        values: [
          ['JWT Token', TOKEN],
          ['Header', HEADER],
          ['Payload', PAYLOAD],
          ['验证Key', KEY],
        ],
      },
    ],
    questions: [
      {
        question: '能解码就说明令牌是真的吗？',
        answer:
          '不一定。任何人都能写出任意内容的令牌，只有签名能说明是谁签发的。“验证状态”中的“有效”只表示exp和nbf的时间与当前时间相符。服务器必须验证每个令牌的签名。',
      },
      {
        question: '没有密钥为什么也能看到内容？',
        answer:
          '头部和载荷只是用Base64URL编码，并没有加密。密钥用于签名。因此不要在载荷中放密码等机密信息。由五个部分组成的加密令牌（JWE）无法在这里读取。',
      },
      {
        question: '可以使用哪些密钥？',
        answer:
          'HS256、HS384和HS512请输入密钥。RS、PS、ES的256、384、512请粘贴以BEGIN PUBLIC KEY开头的PEM格式公钥。不支持证书、JWK密钥和EdDSA。',
      },
      {
        question: '密钥正确，为什么验证失败？',
        answer:
          '本工具按原样使用密钥。有些服务以Base64形式显示密钥，签名时却使用解码后的字节，这种情况在这里会验证失败。也请确认令牌复制完整。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}令牌会以未加密的形式保存在此浏览器中，直到您点击“重置工具”；密钥只有在打开“在此浏览器中保存密钥”时才会保存。用“分享状态”生成的链接包含令牌，只有选择“复制（含机密信息）”时才包含密钥。持有有效令牌的人往往可以冒用您的身份，请不要分享这样的链接。${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Muestra de forma legible el header y el payload de un JSON Web Token (JWT) y, si tienes la clave, comprueba su firma.',
    steps: [
      'Pega el token en «Token JWT». El header y el payload aparecen al instante.',
      'Mira «Estado de validación» para saber si el token ha caducado.',
      'Para comprobar la firma, introduce la clave secreta o la pública en «Key de verificación».',
    ],
    examples: [
      {
        title: 'Decodificar un token y comprobarlo',
        text: 'Es un token de ejemplo muy conocido. Con la clave de abajo, la herramienta muestra «Verificado».',
        values: [
          ['Token JWT', TOKEN],
          ['Header', HEADER],
          ['Payload', PAYLOAD],
          ['Key de verificación', KEY],
        ],
      },
    ],
    questions: [
      {
        question: '¿Es auténtico un token que se decodifica?',
        answer:
          'No necesariamente. Cualquiera puede escribir un token con cualquier contenido; solo la firma indica quién lo creó. «Válido» en «Estado de validación» solo significa que las horas de exp y nbf encajan con la actual. Tu servidor debe comprobar la firma de cada token.',
      },
      {
        question: '¿Por qué se puede leer sin la clave?',
        answer:
          'El header y el payload solo están codificados en Base64URL, no cifrados. La clave es para la firma. Por eso no debes poner contraseñas ni otros secretos en el payload. Los tokens cifrados (JWE), que tienen cinco partes, no se pueden leer aquí.',
      },
      {
        question: '¿Qué claves puedo usar?',
        answer:
          'Para HS256, HS384 y HS512, introduce la clave secreta. Para RS, PS y ES con 256, 384 o 512, pega la clave pública como texto PEM que empieza por BEGIN PUBLIC KEY. No se admiten certificados, claves JWK ni EdDSA.',
      },
      {
        question: '¿Por qué falla la comprobación con la clave correcta?',
        answer:
          'La herramienta usa la clave tal como está escrita. Algunos servicios la muestran en Base64 y firman con los bytes decodificados; en ese caso, la comprobación falla aquí. Asegúrate también de que el token está completo.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} El token queda guardado sin cifrar en este navegador hasta que pulses «Restablecer herramienta». La clave solo se guarda si activas «Recordar la clave en este navegador». Un enlace creado con «Compartir estado» contiene el token, pero la clave solo si eliges «Copiar con secretos». Quien tiene un token válido puede actuar a menudo en tu nombre, así que no compartas esos enlaces. ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
