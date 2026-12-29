import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx. This is the example
// of RFC 9562, appendix A.6.
const UUID_V7 = '017f22e2-79b0-7cc3-98c4-dc0c0c07398f';
const TIME = '2022-02-22T19:22:22.000Z';

export const uuidHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Generates random UUIDs (version 4), UUIDs that start with the current time (version 7) and ULIDs, up to 100 at once.',
    steps: [
      'Choose the “Type”: “UUID v4 (random)”, “UUID v7 (timestamp-based)” or “ULID (shorter timestamp-based)”.',
      'Set “Count” and the letter case under “Format”.',
      'Copy one ID, or all of them with “Copy All”. “Regenerate” creates new ones.',
    ],
    examples: [
      {
        title: 'What a UUID v7 contains',
        text: 'The first 12 hex digits are the time of creation in milliseconds. The 7 after them is the version, and nearly all the rest is random.',
        values: [
          ['UUID v7 (timestamp-based)', UUID_V7],
          ['Time in the first 12 digits', TIME],
        ],
      },
    ],
    questions: [
      {
        question: 'Should I use UUID v4 or v7?',
        answer:
          'v7 suits primary keys in databases: new values sort after older ones, which keeps the index compact. v4 is random and shows nothing about when it was created. Use it if the creation time should stay private.',
      },
      {
        question: 'Can the same UUID be created twice?',
        answer:
          'It is possible but so unlikely that it is normally ignored. A UUID v4 has 122 random bits, and this tool takes them from the secure random generator of your browser.',
      },
      {
        question: 'What is the difference between ULID and UUID v7?',
        answer:
          'Both start with 48 bits of time in milliseconds. A ULID has 26 letters and digits without hyphens and leaves out I, L, O and U, which are easy to confuse. It is usually written in capital letters, so choose “UPPERCASE”. If a database column has the type UUID, use v7.',
      },
      {
        question: 'Are IDs from the same millisecond in order?',
        answer:
          'No. In this tool, UUID v7 and ULID sort by millisecond. Several IDs created at once usually share the same millisecond, and their order is then random.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} The IDs are created in your browser too and are not saved. Only the options are kept in this browser and in links made with “Share State”. ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '무작위 UUID(버전 4), 현재 시각으로 시작하는 UUID(버전 7), ULID를 한 번에 100개까지 생성합니다.',
    steps: [
      '‘유형’에서 ‘UUID v4 (랜덤)’, ‘UUID v7 (Timestamp 기반)’, ‘ULID (짧은 Timestamp 기반)’ 중 하나를 선택합니다.',
      '‘개수’를 정하고 ‘형식’에서 소문자나 대문자를 고릅니다.',
      'ID를 하나씩 복사하거나 ‘전체 복사’로 모두 복사합니다. ‘재생성’을 누르면 새 ID가 나옵니다.',
    ],
    examples: [
      {
        title: 'UUID v7에 들어 있는 정보',
        text: '앞의 16진수 12자리는 밀리초 단위의 생성 시각입니다. 그다음의 7은 버전이고 나머지는 거의 모두 무작위 값입니다.',
        values: [
          ['UUID v7 (Timestamp 기반)', UUID_V7],
          ['앞 12자리의 시각', TIME],
        ],
      },
    ],
    questions: [
      {
        question: 'UUID v4와 v7 중 무엇을 써야 하나요?',
        answer:
          '데이터베이스의 기본 키에는 v7이 알맞습니다. 새 값이 이전 값 뒤에 정렬되어 인덱스가 불필요하게 커지지 않습니다. v4는 무작위라서 언제 만들었는지 알 수 없습니다. 생성 시각을 알리고 싶지 않으면 v4를 쓰세요.',
      },
      {
        question: '같은 UUID가 2번 나올 수 있나요?',
        answer:
          '가능하지만 확률이 매우 낮아 보통은 고려하지 않습니다. UUID v4에는 무작위 비트가 122개 있고, 이 도구는 브라우저의 안전한 난수 생성기로 이 값을 만듭니다.',
      },
      {
        question: 'ULID와 UUID v7은 무엇이 다른가요?',
        answer:
          '둘 다 48비트의 밀리초 시각으로 시작합니다. ULID는 하이픈 없이 영문자와 숫자 26자로 쓰고, 헷갈리기 쉬운 I, L, O, U를 쓰지 않습니다. 보통 대문자로 쓰니 ‘대문자’를 선택하세요. 데이터베이스 컬럼이 UUID 타입이면 v7을 쓰세요.',
      },
      {
        question: '같은 밀리초에 만든 ID도 순서대로 정렬되나요?',
        answer:
          '아니요. 이 도구의 UUID v7과 ULID는 밀리초까지만 순서가 유지됩니다. 한 번에 여러 개를 만들면 대개 밀리초가 같아서 그 안의 순서는 무작위입니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} ID도 브라우저에서 만들며 저장하지 않습니다. 이 브라우저와 ‘상태 공유’ 링크에는 옵션만 남습니다. ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'ランダムなUUID（バージョン4）、現在時刻で始まるUUID（バージョン7）、ULIDを一度に100個まで生成します。',
    steps: [
      '「タイプ」で「UUID v4 (ランダム)」「UUID v7 (Timestampベース)」「ULID (短いTimestampベース)」のいずれかを選びます。',
      '「数」を決め、「形式」で小文字か大文字を選びます。',
      'IDを1つずつ、または「すべてコピー」でまとめてコピーします。「再生成」を押すと新しいIDができます。',
    ],
    examples: [
      {
        title: 'UUID v7に含まれる情報',
        text: '先頭の16進数12桁は、ミリ秒単位の作成時刻です。その次の7はバージョンで、残りはほぼすべてランダムです。',
        values: [
          ['UUID v7 (Timestampベース)', UUID_V7],
          ['先頭12桁の時刻', TIME],
        ],
      },
    ],
    questions: [
      {
        question: 'UUID v4とv7のどちらを使うべきですか？',
        answer:
          'データベースの主キーにはv7が向いています。新しい値が古い値の後ろに並ぶため、インデックスが無駄に大きくなりません。v4はランダムなので、いつ作られたかはわかりません。作成時刻を知られたくないときはv4を使ってください。',
      },
      {
        question: '同じUUIDが2回できることはありますか？',
        answer:
          '可能性はありますが、極めて低いので通常は無視されます。UUID v4にはランダムなビットが122個あり、このツールはブラウザの安全な乱数生成器から取得します。',
      },
      {
        question: 'ULIDとUUID v7は何が違いますか？',
        answer:
          'どちらも48ビットのミリ秒の時刻で始まります。ULIDはハイフンのない26文字の英数字で、紛らわしいI、L、O、Uを使いません。通常は大文字で書くので「大文字」を選んでください。データベースの列がUUID型ならv7を使います。',
      },
      {
        question: '同じミリ秒に作ったIDも順番に並びますか？',
        answer:
          'いいえ。このツールのUUID v7とULIDは、ミリ秒の単位で順番に並びます。一度に複数作るとたいてい同じミリ秒になり、その中の順番はランダムです。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}IDもブラウザ内で作られ、保存されません。このブラウザと「状態を共有」のリンクに残るのは設定だけです。${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '生成随机UUID（版本4）、以当前时间开头的UUID（版本7）和ULID，一次最多100个。',
    steps: [
      '在“类型”中选择“UUID v4 (随机)”“UUID v7 (基于时间戳)”或“ULID (更短的基于时间戳)”。',
      '设置“数量”，并在“格式”中选择大小写。',
      '逐个复制ID，或点击“全部复制”。点击“重新生成”可得到新的ID。',
    ],
    examples: [
      {
        title: 'UUID v7包含什么',
        text: '前12位十六进制数是以毫秒为单位的生成时间，其后的7是版本号，其余几乎都是随机值。',
        values: [
          ['UUID v7 (基于时间戳)', UUID_V7],
          ['前12位表示的时间', TIME],
        ],
      },
    ],
    questions: [
      {
        question: '应该用UUID v4还是v7？',
        answer:
          'v7适合作为数据库主键：新值排在旧值之后，索引更紧凑。v4是随机的，看不出生成时间。如果不想透露生成时间，请使用v4。',
      },
      {
        question: '会生成两个相同的UUID吗？',
        answer:
          '有可能，但概率极低，通常可以忽略。UUID v4有122个随机位，本工具使用浏览器的安全随机数生成器。',
      },
      {
        question: 'ULID和UUID v7有什么区别？',
        answer:
          '两者都以48位的毫秒时间开头。ULID由26个字母和数字组成，没有连字符，并且不使用容易混淆的I、L、O、U。它通常用大写书写，请选择“大写”。如果数据库列是UUID类型，请用v7。',
      },
      {
        question: '同一毫秒内生成的ID有顺序吗？',
        answer:
          '没有。本工具的UUID v7和ULID只按毫秒排序。一次生成多个时，它们通常处于同一毫秒，其中的顺序是随机的。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}ID同样在浏览器中生成，不会保存。此浏览器和“分享状态”的链接中只保留选项。${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Genera UUID aleatorios (versión 4), UUID que empiezan con la hora actual (versión 7) y ULID, hasta 100 a la vez.',
    steps: [
      'Elige el «Tipo»: «UUID v4 (aleatorio)», «UUID v7 (basado en timestamp)» o «ULID (timestamp más corto)».',
      'Indica la «Cantidad» y elige minúsculas o mayúsculas en «Formato».',
      'Copia un ID o todos con «Copiar todo». «Regenerar» crea otros nuevos.',
    ],
    examples: [
      {
        title: 'Qué contiene un UUID v7',
        text: 'Las primeras 12 cifras hexadecimales son la hora de creación en milisegundos. El 7 que sigue es la versión y casi todo lo demás es aleatorio.',
        values: [
          ['UUID v7 (basado en timestamp)', UUID_V7],
          ['Hora en las primeras 12 cifras', TIME],
        ],
      },
    ],
    questions: [
      {
        question: '¿Debo usar UUID v4 o v7?',
        answer:
          'v7 es adecuado para claves primarias de bases de datos: los valores nuevos se ordenan después de los antiguos, lo que mantiene compacto el índice. v4 es aleatorio y no revela cuándo se creó. Úsalo si la hora de creación debe ser privada.',
      },
      {
        question: '¿Puede repetirse un UUID?',
        answer:
          'Es posible, pero tan improbable que normalmente se ignora. Un UUID v4 tiene 122 bits aleatorios, y esta herramienta los obtiene del generador aleatorio seguro de tu navegador.',
      },
      {
        question: '¿En qué se diferencian ULID y UUID v7?',
        answer:
          'Ambos empiezan con 48 bits de tiempo en milisegundos. Un ULID tiene 26 letras y cifras sin guiones y no usa I, L, O ni U, que se confunden con facilidad. Suele escribirse en mayúsculas, así que elige «MAYÚSCULAS». Si la columna de la base de datos es de tipo UUID, usa v7.',
      },
      {
        question: '¿Están en orden los ID del mismo milisegundo?',
        answer:
          'No. En esta herramienta, UUID v7 y ULID se ordenan por milisegundo. Varios ID creados a la vez suelen compartir el mismo milisegundo, y entonces su orden es aleatorio.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} Los ID también se crean en tu navegador y no se guardan. Solo las opciones se conservan en este navegador y en los enlaces de «Compartir estado». ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
