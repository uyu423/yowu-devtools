import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const [DIGITS_8, LETTERS_12, ALL_16] = ['27 bits', '71 bits', '104 bits'];

export const passwordHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Generates random passwords with 4 to 128 characters, up to 20 at once. You choose which kinds of characters they may contain.',
    steps: [
      'Set the “Length” and select the “Character Types”.',
      'If you have to read or type the password by hand, turn on “Exclude similar characters (i, l, 1, L, o, 0, O)”.',
      'Copy a password. “Regenerate” creates new ones, and “Count” sets how many.',
    ],
    examples: [
      {
        title: 'How length and characters change the strength',
        text: 'Every additional bit doubles the number of possible passwords. The tool shows “Weak” for the first case and “Very Strong” for the other two.',
        values: [
          ['8 characters, only numbers', DIGITS_8],
          ['12 characters, letters and numbers', LETTERS_12],
          ['16 characters, all types', ALL_16],
        ],
      },
    ],
    questions: [
      {
        question: 'How long should a password be?',
        answer:
          'The default of 16 characters with all types is far beyond what can be guessed. Length helps more than special characters: 20 random lowercase letters are stronger than 12 characters of all types. Use another password for every account and keep them in a password manager.',
      },
      {
        question: 'How is the “Strength” calculated?',
        answer:
          'Only from the length and the number of characters that can appear. This is right for random passwords like these. It says nothing about passwords you made up yourself, because people use patterns that attackers try first.',
      },
      {
        question: 'Why does a site reject my password?',
        answer:
          'Many sites want at least one character of each type. The tool chooses every character at random and does not guarantee that, so press “Regenerate” if one is missing. If the site does not accept certain symbols, turn on “Exclude ambiguous symbols” or turn off “Symbols (!@#$...)”.',
      },
      {
        question: 'What happens to the passwords?',
        answer: `${PRIVACY['en-US'].input} The passwords are not sent anywhere either. They come from the secure random generator of your browser and are gone when you close the page. Only the options are saved in this browser and in links made with “Share State”. ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '4자에서 128자 사이의 무작위 비밀번호를 한 번에 20개까지 생성합니다. 어떤 종류의 문자를 넣을지 고를 수 있습니다.',
    steps: [
      '‘길이’를 정하고 ‘문자 유형’을 선택합니다.',
      '비밀번호를 눈으로 보고 직접 입력해야 하면 ‘유사 문자 제외 (i, l, 1, L, o, 0, O)’를 켭니다.',
      '비밀번호를 복사합니다. ‘재생성’을 누르면 새로 만들고, 한 번에 만들 수는 ‘개수’에서 정합니다.',
    ],
    examples: [
      {
        title: '길이와 문자 종류에 따른 강도',
        text: '1비트가 늘 때마다 가능한 비밀번호 수가 2배가 됩니다. 이 도구는 첫 번째를 ‘약함’으로, 나머지 둘을 ‘매우 강함’으로 표시합니다.',
        values: [
          ['숫자만 8자', DIGITS_8],
          ['영문자와 숫자 12자', LETTERS_12],
          ['모든 유형 16자', ALL_16],
        ],
      },
    ],
    questions: [
      {
        question: '비밀번호는 몇 자가 좋나요?',
        answer:
          '기본값인 모든 유형 16자면 대입해서 알아낼 수 없습니다. 특수 문자보다 길이가 더 효과가 큽니다. 무작위 소문자 20자가 모든 유형을 섞은 12자보다 강합니다. 계정마다 다른 비밀번호를 쓰고 비밀번호 관리자에 보관하세요.',
      },
      {
        question: '‘강도’는 어떻게 계산하나요?',
        answer:
          '길이와 나올 수 있는 문자 수로만 계산합니다. 이 도구가 만든 무작위 비밀번호에는 맞는 방식입니다. 사람이 지은 비밀번호에는 맞지 않습니다. 사람은 공격자가 먼저 대입해 보는 패턴을 쓰기 때문입니다.',
      },
      {
        question: '사이트에서 비밀번호를 왜 거부하나요?',
        answer:
          '유형마다 한 글자 이상을 요구하는 사이트가 많습니다. 이 도구는 모든 글자를 무작위로 고르므로 유형이 빠질 수 있습니다. 그럴 때는 ‘재생성’을 누르세요. 일부 기호를 허용하지 않는 사이트라면 ‘모호한 기호 제외’를 켜거나 ‘기호 (!@#$...)’를 끄세요.',
      },
      {
        question: '생성한 비밀번호는 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} 비밀번호도 전송되지 않습니다. 브라우저의 안전한 난수 생성기로 만들며 페이지를 닫으면 사라집니다. 이 브라우저와 ‘상태 공유’ 링크에는 옵션만 저장됩니다. ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      '4〜128文字のランダムなパスワードを一度に20個まで生成します。使う文字の種類を選べます。',
    steps: [
      '「長さ」を決め、「文字タイプ」を選びます。',
      '目で読んだり手で入力したりする場合は「類似文字を除外 (i, l, 1, L, o, 0, O)」をオンにします。',
      'パスワードをコピーします。「再生成」で作り直し、一度に作る個数は「数」で決めます。',
    ],
    examples: [
      {
        title: '長さと文字の種類による強度の違い',
        text: '1ビット増えるごとに、可能なパスワードの数が2倍になります。このツールは1つ目を「弱い」、残りの2つを「非常に強い」と表示します。',
        values: [
          ['数字だけの8文字', DIGITS_8],
          ['英字と数字の12文字', LETTERS_12],
          ['全種類の16文字', ALL_16],
        ],
      },
    ],
    questions: [
      {
        question: 'パスワードは何文字がよいですか？',
        answer:
          '初期設定の全種類16文字なら、総当たりで当てることはできません。記号を増やすより長くするほうが効果があり、ランダムな小文字20文字は全種類の12文字より強くなります。アカウントごとに別のパスワードを使い、パスワードマネージャーに保管してください。',
      },
      {
        question: '「強度」はどう計算していますか？',
        answer:
          '長さと、使われる可能性のある文字の数だけで計算します。ここで作るランダムなパスワードには合った方法です。自分で考えたパスワードには当てはまりません。人は、攻撃者が最初に試すパターンを使いがちだからです。',
      },
      {
        question: 'サイトでパスワードが拒否されるのはなぜですか？',
        answer:
          '各種類を1文字以上含めるよう求めるサイトが多くあります。このツールはすべての文字をランダムに選ぶため、種類が欠けることがあります。そのときは「再生成」を押してください。一部の記号が使えないサイトでは「曖昧な記号を除外」をオンにするか、「記号 (!@#$...)」をオフにします。',
      },
      {
        question: '作ったパスワードはどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}パスワードも送信されません。ブラウザの安全な乱数生成器で作られ、ページを閉じると消えます。このブラウザと「状態を共有」のリンクに残るのは設定だけです。${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '生成4到128个字符的随机密码，一次最多20个。您可以选择密码中使用哪些类型的字符。',
    steps: [
      '设置“长度”并选择“字符类型”。',
      '如果需要看着密码手动输入，请勾选“排除相似字符 (i, l, 1, L, o, 0, O)”。',
      '复制密码。点击“重新生成”可得到新密码，“数量”决定一次生成几个。',
    ],
    examples: [
      {
        title: '长度和字符类型对强度的影响',
        text: '每增加1位（bit），可能的密码数量就翻一倍。本工具把第一种显示为“弱”，其余两种显示为“非常强”。',
        values: [
          ['8个字符，只有数字', DIGITS_8],
          ['12个字符，字母和数字', LETTERS_12],
          ['16个字符，所有类型', ALL_16],
        ],
      },
    ],
    questions: [
      {
        question: '密码应该多长？',
        answer:
          '默认的16个字符加所有类型，已经无法靠猜测破解。增加长度比增加特殊字符更有效：20个随机小写字母比12个各类字符更强。请为每个账户使用不同的密码，并保存在密码管理器中。',
      },
      {
        question: '“强度”是怎样计算的？',
        answer:
          '只根据长度和可能出现的字符数量计算。这适用于本工具生成的随机密码，不适用于自己想出来的密码，因为人们常用的规律正是攻击者最先尝试的。',
      },
      {
        question: '网站为什么不接受我的密码？',
        answer:
          '许多网站要求每种类型至少有一个字符。本工具随机选择每个字符，不保证各类型都出现，缺少时请点击“重新生成”。如果网站不接受某些符号，请勾选“排除歧义符号”或取消“符号 (!@#$...)”。',
      },
      {
        question: '生成的密码会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}密码同样不会发送。它由浏览器的安全随机数生成器生成，关闭页面后就会消失。此浏览器和“分享状态”的链接中只保存选项。${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Genera contraseñas aleatorias de 4 a 128 caracteres, hasta 20 a la vez. Tú eliges qué tipos de caracteres pueden contener.',
    steps: [
      'Ajusta la «Longitud» y selecciona los «Tipos de caracteres».',
      'Si vas a leer o escribir la contraseña a mano, activa «Excluir caracteres similares (i, l, 1, L, o, 0, O)».',
      'Copia una contraseña. «Regenerar» crea otras nuevas y «Cantidad» indica cuántas.',
    ],
    examples: [
      {
        title: 'Cómo influyen la longitud y los caracteres',
        text: 'Cada bit adicional duplica el número de contraseñas posibles. La herramienta muestra «Débil» en el primer caso y «Muy fuerte» en los otros dos.',
        values: [
          ['8 caracteres, solo números', DIGITS_8],
          ['12 caracteres, letras y números', LETTERS_12],
          ['16 caracteres, todos los tipos', ALL_16],
        ],
      },
    ],
    questions: [
      {
        question: '¿Qué longitud debe tener una contraseña?',
        answer:
          'Los 16 caracteres de todos los tipos que vienen por defecto no se pueden adivinar probando. La longitud ayuda más que los símbolos: 20 minúsculas aleatorias son más fuertes que 12 caracteres de todos los tipos. Usa una contraseña distinta en cada cuenta y guárdalas en un gestor de contraseñas.',
      },
      {
        question: '¿Cómo se calcula la «Fortaleza»?',
        answer:
          'Solo con la longitud y el número de caracteres que pueden aparecer. Es correcto para contraseñas aleatorias como estas. No sirve para las que inventas tú, porque las personas usan patrones que los atacantes prueban primero.',
      },
      {
        question: '¿Por qué un sitio rechaza mi contraseña?',
        answer:
          'Muchos sitios exigen al menos un carácter de cada tipo. La herramienta elige todos los caracteres al azar y no lo garantiza, así que pulsa «Regenerar» si falta alguno. Si el sitio no admite ciertos símbolos, activa «Excluir símbolos ambiguos» o desactiva «Símbolos (!@#$...)».',
      },
      {
        question: '¿Qué pasa con las contraseñas?',
        answer: `${PRIVACY['es-ES'].input} Las contraseñas tampoco se envían. Salen del generador aleatorio seguro de tu navegador y desaparecen al cerrar la página. Solo las opciones se guardan en este navegador y en los enlaces de «Compartir estado». ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
