import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx. The signed token is
// the well-known example of jwt.io; its key is public.
const HEADER = '{"alg":"HS256","typ":"JWT"}';
const PAYLOAD = '{"sub":"1234567890","name":"John Doe","iat":1516239022}';
const SECRET = 'your-256-bit-secret';
const TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
const UNSIGNED_HEADER = '{"alg":"none"}';
const UNSIGNED_PAYLOAD = '{"iss":"joe"}';
const UNSIGNED_TOKEN = 'eyJhbGciOiJub25lIn0.eyJpc3MiOiJqb2UifQ.';

export const jwtEncoderHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Creates a JSON Web Token (JWT) from a header and a payload and signs it with a secret key. This is useful for testing an API that expects a token.',
    steps: [
      'Select the “Algorithm”, for example HS256. The tool also writes it into the header.',
      'Enter your claims as JSON under “Payload (JSON)”. Times such as exp and iat are Unix timestamps in seconds. The tool does not add them for you.',
      'Enter the “Secret Key” and copy the finished token.',
    ],
    examples: [
      {
        title: 'Token signed with HS256',
        text: 'With the same values you get exactly this token. The key is short and publicly known, so use it only to compare.',
        values: [
          ['Header (JSON)', HEADER],
          ['Payload (JSON)', PAYLOAD],
          ['Secret Key', SECRET],
          ['Encoded JWT Token', TOKEN],
        ],
      },
      {
        title: 'Token without a signature',
        text: 'With “None (unsigned)” the token ends with a dot, because the signature after it is empty. A server should reject such a token.',
        values: [
          ['Header (JSON)', UNSIGNED_HEADER],
          ['Payload (JSON)', UNSIGNED_PAYLOAD],
          ['Encoded JWT Token', UNSIGNED_TOKEN],
        ],
      },
    ],
    questions: [
      {
        question: 'Is the content of the token encrypted?',
        answer:
          'No. Header and payload are only Base64URL-encoded, so anyone who has the token can read them. The signature shows that nobody without the key has changed the token. Do not put passwords or other secrets into the payload.',
      },
      {
        question: 'How do I choose a secret key?',
        answer:
          'Use a random key that is at least as long as the hash: 32 bytes for HS256, 48 for HS384 and 64 for HS512. For HS256, 43 random letters and digits are as hard to guess as 32 random bytes. The tool does not check the length. It uses the key as UTF-8 text and does not decode Base64 or hex.',
      },
      {
        question: 'Which algorithms are supported?',
        answer:
          'HS256, HS384 and HS512, and tokens without a signature (none). Algorithms that sign with a private key, such as RS256, PS256 and ES256, are not supported. Our JWT Decoder can verify such tokens with the public key.',
      },
      {
        question: 'Why does my server reject the token?',
        answer:
          'Check that the server uses the same key and algorithm, and that exp is in seconds and in the future. Some servers expect the key in Base64 and decode it first. In that case the signatures differ, because this tool uses the text as you enter it.',
      },
      {
        question: 'What happens to my secret key?',
        answer: `${PRIVACY['en-US'].input} The key is only saved, unencrypted, if you turn on “Remember the key in this browser”. A link made with “Share State” contains it only if you choose “Copy with secrets”. Header and payload are always saved in this browser until you press “Reset Tool”, and links contain them. Use a test key, not the key of a live system. ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '헤더와 페이로드로 JWT(JSON Web Token)를 만들고 비밀 키로 서명합니다. 토큰이 필요한 API를 테스트할 때 쓸 수 있습니다.',
    steps: [
      '‘알고리즘’에서 HS256 등을 선택합니다. 선택한 값은 헤더에도 반영됩니다.',
      '‘Payload (JSON)’에 클레임을 JSON으로 입력합니다. exp와 iat 같은 시각은 초 단위 유닉스 타임스탬프로 씁니다. 도구가 자동으로 넣어 주지는 않습니다.',
      '‘Secret Key’에 비밀 키를 입력하고 완성된 토큰을 복사합니다.',
    ],
    examples: [
      {
        title: 'HS256으로 서명한 토큰',
        text: '같은 값을 입력하면 똑같은 토큰이 나옵니다. 이 키는 짧고 널리 알려져 있으니 결과를 비교할 때만 쓰세요.',
        values: [
          ['Header (JSON)', HEADER],
          ['Payload (JSON)', PAYLOAD],
          ['Secret Key', SECRET],
          ['Encode된 JWT Token', TOKEN],
        ],
      },
      {
        title: '서명 없는 토큰',
        text: '‘None (서명 없음)’을 선택하면 서명이 비어 있어 토큰이 점으로 끝납니다. 서버는 이런 토큰을 거부해야 합니다.',
        values: [
          ['Header (JSON)', UNSIGNED_HEADER],
          ['Payload (JSON)', UNSIGNED_PAYLOAD],
          ['Encode된 JWT Token', UNSIGNED_TOKEN],
        ],
      },
    ],
    questions: [
      {
        question: '토큰 내용은 암호화되나요?',
        answer:
          '아니요. 헤더와 페이로드는 Base64URL로 인코딩만 되므로 토큰을 가진 사람은 누구나 읽을 수 있습니다. 서명은 키가 없는 사람이 토큰을 바꾸지 않았다는 것을 확인해 줍니다. 비밀번호 같은 비밀 정보는 페이로드에 넣지 마세요.',
      },
      {
        question: '비밀 키는 어떻게 정하나요?',
        answer:
          '해시 길이 이상의 무작위 키를 쓰세요. HS256은 32바이트, HS384는 48바이트, HS512는 64바이트입니다. HS256이라면 무작위 영문자와 숫자 43자가 무작위 32바이트만큼 추측하기 어렵습니다. 이 도구는 키 길이를 검사하지 않습니다. 키는 UTF-8 텍스트 그대로 쓰며 Base64나 hex로 디코딩하지 않습니다.',
      },
      {
        question: '어떤 알고리즘을 지원하나요?',
        answer:
          'HS256, HS384, HS512와 서명 없는 토큰(none)을 지원합니다. RS256, PS256, ES256처럼 개인 키로 서명하는 알고리즘은 지원하지 않습니다. 이런 토큰은 이 사이트의 JWT Decoder에서 공개 키로 검증할 수 있습니다.',
      },
      {
        question: '서버가 토큰을 거부하는 이유는 무엇인가요?',
        answer:
          '서버가 같은 키와 알고리즘을 쓰는지, exp가 초 단위이고 미래 시각인지 확인하세요. 키를 Base64로 받아 디코딩한 뒤 쓰는 서버도 있습니다. 이 도구는 입력한 텍스트를 그대로 키로 쓰기 때문에 그런 서버와는 서명이 달라집니다.',
      },
      {
        question: '입력한 비밀 키는 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} 비밀 키는 ‘이 브라우저에 키 저장’을 켰을 때만 암호화되지 않은 채 저장됩니다. ‘상태 공유’로 만든 링크에는 ‘비밀 정보 포함하여 복사’를 선택했을 때만 들어갑니다. 헤더와 페이로드는 ‘도구 초기화’를 누를 때까지 항상 이 브라우저에 저장되고 링크에도 들어갑니다. 운영 중인 시스템의 키 대신 테스트용 키를 쓰세요. ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'ヘッダーとペイロードからJWT（JSON Web Token）を作成し、秘密鍵で署名します。トークンを必要とするAPIのテストに使えます。',
    steps: [
      '「アルゴリズム」でHS256などを選びます。選んだ値はヘッダーにも書き込まれます。',
      '「Payload (JSON)」にクレームをJSONで入力します。expやiatなどの時刻は、秒単位のUNIXタイムスタンプで書きます。自動では追加されません。',
      '「Secret Key」に秘密鍵を入力し、完成したトークンをコピーします。',
    ],
    examples: [
      {
        title: 'HS256で署名したトークン',
        text: '同じ値を入力すると、まったく同じトークンになります。この鍵は短く広く知られているため、結果の比較だけに使ってください。',
        values: [
          ['Header (JSON)', HEADER],
          ['Payload (JSON)', PAYLOAD],
          ['Secret Key', SECRET],
          ['EncodeされたJWT Token', TOKEN],
        ],
      },
      {
        title: '署名なしのトークン',
        text: '「None (署名なし)」を選ぶと、署名が空なのでトークンはドットで終わります。サーバーはこのようなトークンを拒否する必要があります。',
        values: [
          ['Header (JSON)', UNSIGNED_HEADER],
          ['Payload (JSON)', UNSIGNED_PAYLOAD],
          ['EncodeされたJWT Token', UNSIGNED_TOKEN],
        ],
      },
    ],
    questions: [
      {
        question: 'トークンの内容は暗号化されますか？',
        answer:
          'いいえ。ヘッダーとペイロードはBase64URLでエンコードされるだけなので、トークンを持っている人は誰でも読めます。署名で確認できるのは、鍵を持たない人がトークンを書き換えていないことです。パスワードなどの秘密の情報をペイロードに入れないでください。',
      },
      {
        question: '秘密鍵はどう決めればよいですか？',
        answer:
          'ハッシュと同じ長さ以上のランダムな鍵を使ってください。HS256は32バイト、HS384は48バイト、HS512は64バイトです。HS256の場合、ランダムな英数字43文字は、ランダムな32バイトと同じくらい推測されにくくなります。このツールは鍵の長さを確認しません。鍵はUTF-8のテキストとしてそのまま使い、Base64や16進数としてデコードしません。',
      },
      {
        question: 'どのアルゴリズムに対応していますか？',
        answer:
          'HS256、HS384、HS512と、署名なしのトークン（none）に対応しています。RS256、PS256、ES256のように、公開鍵と対になる鍵で署名するアルゴリズムには対応していません。そのようなトークンは、当サイトのJWT Decoderで公開鍵を使って検証できます。',
      },
      {
        question: 'サーバーがトークンを拒否するのはなぜですか？',
        answer:
          'サーバーが同じ鍵とアルゴリズムを使っているか、expが秒単位で未来の時刻になっているかを確認してください。鍵をBase64で受け取り、デコードしてから使うサーバーもあります。このツールは入力したテキストをそのまま鍵にするため、その場合は署名が一致しません。',
      },
      {
        question: '入力した秘密鍵はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}秘密鍵は「このブラウザに鍵を保存」をオンにしたときだけ、暗号化されずに保存されます。「状態を共有」で作ったリンクには、「機密情報を含めてコピー」を選んだときだけ含まれます。ヘッダーとペイロードは「ツールをリセット」を押すまで常にこのブラウザに保存され、リンクにも含まれます。本番システムの鍵ではなく、テスト用の鍵を使ってください。${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '根据Header和Payload生成JWT（JSON Web Token），并用密钥签名。可用于测试需要令牌的API。',
    steps: [
      '在“算法”中选择HS256等算法，所选的值也会写入Header。',
      '在“Payload (JSON)”中以JSON格式输入声明。exp、iat等时间使用以秒为单位的Unix时间戳，工具不会自动添加。',
      '在“Secret Key”中输入密钥，然后复制生成的令牌。',
    ],
    examples: [
      {
        title: '用HS256签名的令牌',
        text: '输入相同的值会得到完全相同的令牌。这个密钥很短，而且是公开的，只能用来核对结果。',
        values: [
          ['Header (JSON)', HEADER],
          ['Payload (JSON)', PAYLOAD],
          ['Secret Key', SECRET],
          ['编码的JWT Token', TOKEN],
        ],
      },
      {
        title: '没有签名的令牌',
        text: '选择“None (无签名)”时签名为空，因此令牌以点结尾。服务器应当拒绝这样的令牌。',
        values: [
          ['Header (JSON)', UNSIGNED_HEADER],
          ['Payload (JSON)', UNSIGNED_PAYLOAD],
          ['编码的JWT Token', UNSIGNED_TOKEN],
        ],
      },
    ],
    questions: [
      {
        question: '令牌的内容是加密的吗？',
        answer:
          '不是。Header和Payload只经过Base64URL编码，任何拿到令牌的人都能读取。签名用来确认没有密钥的人未曾改动令牌。请不要把密码等机密信息放入Payload。',
      },
      {
        question: '密钥应该怎么选？',
        answer:
          '请使用长度不小于哈希长度的随机密钥：HS256为32字节，HS384为48字节，HS512为64字节。对于HS256，43个随机字母和数字与32个随机字节同样难以猜测。本工具不检查密钥长度，会把密钥直接当作UTF-8文本使用，不会按Base64或十六进制解码。',
      },
      {
        question: '支持哪些算法？',
        answer:
          '支持HS256、HS384、HS512，以及没有签名的令牌（none）。不支持RS256、PS256、ES256等用私钥签名的算法。这类令牌可以在本站的JWT Decoder中用公钥验证。',
      },
      {
        question: '为什么服务器拒绝我的令牌？',
        answer:
          '请检查服务器是否使用相同的密钥和算法，以及exp是否以秒为单位并且晚于当前时间。有些服务器要求密钥为Base64格式，并先解码再使用。本工具直接使用您输入的文本，这种情况下签名会不一致。',
      },
      {
        question: '我输入的密钥会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}密钥只有在打开“在此浏览器中保存密钥”时才会以未加密的形式保存。用“分享状态”生成的链接只有在选择“复制（含机密信息）”时才包含密钥。Header和Payload始终保存在此浏览器中，直到您点击“重置工具”，链接也包含它们。请使用测试密钥，不要使用正式系统的密钥。${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Crea un JSON Web Token (JWT) a partir de un header y un payload y lo firma con una clave secreta. Sirve para probar una API que espera un token.',
    steps: [
      'Elige el «Algoritmo», por ejemplo HS256. La herramienta también lo escribe en el header.',
      'Escribe los claims como JSON en «Payload (JSON)». Las horas, como exp e iat, son timestamps Unix en segundos. La herramienta no las añade por ti.',
      'Escribe la clave en «Secret Key» y copia el token terminado.',
    ],
    examples: [
      {
        title: 'Token firmado con HS256',
        text: 'Con los mismos valores obtienes exactamente este token. La clave es corta y pública, así que úsala solo para comparar.',
        values: [
          ['Header (JSON)', HEADER],
          ['Payload (JSON)', PAYLOAD],
          ['Secret Key', SECRET],
          ['Token JWT codificado', TOKEN],
        ],
      },
      {
        title: 'Token sin firma',
        text: 'Con «None (sin firma)» el token termina en un punto, porque la firma está vacía. Un servidor debería rechazar un token así.',
        values: [
          ['Header (JSON)', UNSIGNED_HEADER],
          ['Payload (JSON)', UNSIGNED_PAYLOAD],
          ['Token JWT codificado', UNSIGNED_TOKEN],
        ],
      },
    ],
    questions: [
      {
        question: '¿El contenido del token está cifrado?',
        answer:
          'No. El header y el payload solo están codificados en Base64URL, así que cualquiera que tenga el token puede leerlos. La firma demuestra que nadie sin la clave ha modificado el token. No pongas contraseñas ni otros secretos en el payload.',
      },
      {
        question: '¿Cómo elijo la clave secreta?',
        answer:
          'Usa una clave aleatoria al menos tan larga como el hash: 32 bytes para HS256, 48 para HS384 y 64 para HS512. Para HS256, 43 letras y cifras aleatorias son tan difíciles de adivinar como 32 bytes aleatorios. La herramienta no comprueba la longitud. Usa la clave como texto UTF-8 y no la decodifica de Base64 ni de hexadecimal.',
      },
      {
        question: '¿Qué algoritmos admite?',
        answer:
          'HS256, HS384 y HS512, además de tokens sin firma (none). No admite algoritmos que firman con una clave privada, como RS256, PS256 y ES256. Nuestro JWT Decoder puede verificar esos tokens con la clave pública.',
      },
      {
        question: '¿Por qué mi servidor rechaza el token?',
        answer:
          'Comprueba que el servidor use la misma clave y el mismo algoritmo, y que exp esté en segundos y en el futuro. Algunos servidores esperan la clave en Base64 y la decodifican antes de usarla. En ese caso las firmas no coinciden, porque esta herramienta usa el texto tal como lo escribes.',
      },
      {
        question: '¿Qué pasa con mi clave secreta?',
        answer: `${PRIVACY['es-ES'].input} La clave solo se guarda, sin cifrar, si activas «Recordar la clave en este navegador». Un enlace creado con «Compartir estado» solo la contiene si eliges «Copiar con secretos». El header y el payload siempre se guardan en este navegador hasta que pulses «Restablecer herramienta», y los enlaces los contienen. Usa una clave de prueba, no la de un sistema en producción. ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
