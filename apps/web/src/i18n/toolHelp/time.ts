import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const SECONDS = '1700000000';
const SECONDS_UTC = '2023-11-14T22:13:20.000Z';
const SECONDS_NEW_YORK = '2023-11-14 17:13:20 EST';
const SECONDS_SEOUL = '2023-11-15 07:13:20 GMT+9';
const ISO_SEOUL = '2024-01-01T00:00:00+09:00';
const ISO_UTC = '2023-12-31T15:00:00.000Z';
const ISO_SECONDS = '1704034800';
// Code in the answers. Words, not punctuation, follow it, so that a copy is clean
const JS_TO_ISO = 'new Date(1700000000 * 1000).toISOString()';
const JVM_TO_ISO = 'Instant.ofEpochSecond(1700000000).toString()';
const SHELL_TO_ISO = 'date -u -d @1700000000 +%Y-%m-%dT%H:%M:%SZ';
const JS_TO_EPOCH = "Date.parse('2023-11-14T22:13:20Z') / 1000";
const KOTLIN_TO_EPOCH = 'Instant.parse("2023-11-14T22:13:20Z").epochSecond';
const JAVA_TO_EPOCH = '.getEpochSecond()';

export const timeHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Converts Unix timestamps to dates, and ISO 8601 dates to Unix timestamps. The result shows the same moment in your local time, in UTC, and in the time of the US, the UK, Korea, Japan and China.',
    steps: [
      'Enter a timestamp and select “seconds” or “milliseconds”, or enter a date under “ISO 8601 Date”. The other field is filled in for you.',
      'For the current time, press “Set to Now”.',
      'Read the result in the list below and copy any line with its button.',
    ],
    examples: [
      {
        title: 'Timestamp to date',
        text: 'With “seconds” selected, this timestamp is an evening in UTC and already the next morning in Korea.',
        values: [
          ['Epoch Timestamp', SECONDS],
          ['UTC', SECONDS_UTC],
          ['US Eastern', SECONDS_NEW_YORK],
          ['Korea/Japan', SECONDS_SEOUL],
        ],
      },
      {
        title: 'Date to timestamp',
        text: 'The offset at the end counts: midnight in Seoul comes nine hours before midnight in UTC.',
        values: [
          ['ISO 8601 Date', ISO_SEOUL],
          ['UTC', ISO_UTC],
          ['Unix (seconds)', ISO_SECONDS],
        ],
      },
    ],
    questions: [
      {
        question: 'How do I convert a Unix timestamp to ISO 8601?',
        answer: `Enter it under “Epoch Timestamp” and select “seconds”: 1700000000 is 2023-11-14T22:13:20Z. In JavaScript, ${JS_TO_ISO} returns 2023-11-14T22:13:20.000Z with milliseconds. In Java and Kotlin, ${JVM_TO_ISO} returns 2023-11-14T22:13:20Z and in a Linux shell ${SHELL_TO_ISO} prints the same.`,
      },
      {
        question: 'How do I convert ISO 8601 to epoch?',
        answer: `Enter the date under “ISO 8601 Date” and select “seconds”: 2023-11-14T22:13:20Z is 1700000000. In JavaScript, use ${JS_TO_EPOCH} to get seconds. In Kotlin, use ${KOTLIN_TO_EPOCH} and in Java end the same call with ${JAVA_TO_EPOCH} instead.`,
      },
      {
        question: 'Is my timestamp in seconds or milliseconds?',
        answer:
          'Count the digits. For dates between September 2001 and November 2286, seconds have 10 digits and milliseconds have 13. The tool does not guess the unit: if a current timestamp gives a date in January 1970, it is in seconds, so select “seconds”.',
      },
      {
        question: 'What is the difference between UTC and local time?',
        answer:
          'A Unix timestamp counts from January 1, 1970, 00:00 UTC and is the same everywhere. Only the date and time on the clock depend on the time zone. “Local” uses the time zone of your device. Switching between “Local” and “UTC” changes how the ISO date is written, not the timestamp.',
      },
      {
        question: 'What if my date has no time zone?',
        answer:
          'A date with a time, such as 2024-01-01T00:00:00, is read as local time. A date alone, such as 2024-01-01, is read as midnight UTC. Add Z or an offset such as +09:00 to avoid mistakes.',
      },
      {
        question: 'What happens in 2038?',
        answer:
          'Systems that store the timestamp as a signed 32-bit number can count only to 2147483647, which is January 19, 2038, 03:14:07 UTC. One second later the number overflows and usually becomes a date in 1901. This tool does not have that limit and converts later dates as well.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} It stays saved in this browser for your next visit until you press “Reset Tool”. ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '유닉스 타임스탬프를 날짜로, ISO 8601 날짜를 유닉스 타임스탬프로 변환합니다. 같은 시각을 현지 시간과 UTC, 미국, 영국, 한국, 일본, 중국 시간으로 보여 줍니다.',
    steps: [
      '타임스탬프를 입력하고 ‘초’ 또는 ‘밀리초’를 선택합니다. 날짜를 변환하려면 ‘ISO 8601 날짜’에 입력합니다. 나머지 입력란은 자동으로 채워집니다.',
      '현재 시각이 필요하면 ‘현재 시간으로 설정’을 누릅니다.',
      '아래 목록에서 결과를 확인하고 항목 옆의 버튼으로 복사합니다.',
    ],
    examples: [
      {
        title: '타임스탬프를 날짜로 변환',
        text: '‘초’를 선택하고 입력한 값입니다. UTC로는 저녁이지만 한국은 이미 다음 날 아침입니다.',
        values: [
          ['Epoch Timestamp', SECONDS],
          ['UTC', SECONDS_UTC],
          ['미국 동부', SECONDS_NEW_YORK],
          ['한국/일본', SECONDS_SEOUL],
        ],
      },
      {
        title: '날짜를 타임스탬프로 변환',
        text: '날짜 끝의 오프셋에 따라 결과가 달라집니다. 서울의 자정은 UTC 자정보다 9시간 빠릅니다.',
        values: [
          ['ISO 8601 날짜', ISO_SEOUL],
          ['UTC', ISO_UTC],
          ['Unix (초)', ISO_SECONDS],
        ],
      },
    ],
    questions: [
      {
        question: '유닉스 타임스탬프를 ISO 8601로 어떻게 변환하나요?',
        answer: `‘Epoch Timestamp’에 값을 입력하고 ‘초’를 선택하면 1700000000은 2023-11-14T22:13:20Z입니다. JavaScript에서는 ${JS_TO_ISO} 코드가 밀리초까지 붙은 2023-11-14T22:13:20.000Z를 반환합니다. Java와 Kotlin에서는 ${JVM_TO_ISO} 코드가 2023-11-14T22:13:20Z를 반환하고, Linux 셸에서는 ${SHELL_TO_ISO} 명령이 같은 값을 출력합니다.`,
      },
      {
        question: 'ISO 8601을 epoch 값으로 어떻게 변환하나요?',
        answer: `‘ISO 8601 날짜’에 날짜를 입력하고 ‘초’를 선택하면 2023-11-14T22:13:20Z는 1700000000입니다. JavaScript에서는 ${JS_TO_EPOCH} 코드로 초 단위 값을 구합니다. Kotlin에서는 ${KOTLIN_TO_EPOCH} 코드를 쓰고, Java에서는 끝부분을 ${JAVA_TO_EPOCH} 호출로 바꿉니다.`,
      },
      {
        question: '타임스탬프가 초 단위인지 밀리초 단위인지 어떻게 아나요?',
        answer:
          '자릿수를 세어 보세요. 2001년 9월부터 2286년 11월까지는 초 단위가 10자리, 밀리초 단위가 13자리입니다. 이 도구는 단위를 추측하지 않습니다. 최근 타임스탬프를 넣었는데 1970년 1월이 나오면 초 단위 값이니 ‘초’를 선택하세요.',
      },
      {
        question: 'UTC와 현지 시간은 무엇이 다른가요?',
        answer:
          '유닉스 타임스탬프는 1970년 1월 1일 0시(UTC)부터 센 값이라 어느 나라에서나 같습니다. 시계에 표시되는 날짜와 시각만 시간대에 따라 다릅니다. ‘Local’은 기기의 시간대를 사용합니다. ‘Local’과 ‘UTC’를 바꾸면 ISO 날짜의 표기만 바뀌고 타임스탬프는 그대로입니다.',
      },
      {
        question: '시간대를 쓰지 않은 날짜는 어떻게 읽나요?',
        answer:
          '2024-01-01T00:00:00처럼 시각이 있으면 현지 시간으로 읽습니다. 2024-01-01처럼 날짜만 있으면 UTC 자정으로 읽습니다. 헷갈리지 않도록 끝에 Z나 +09:00 같은 오프셋을 붙이세요.',
      },
      {
        question: '2038년에는 무슨 문제가 생기나요?',
        answer:
          '타임스탬프를 부호 있는 32비트 정수로 저장하는 시스템은 2147483647까지만 셀 수 있습니다. UTC로 2038년 1월 19일 3시 14분 7초입니다. 1초가 더 지나면 오버플로가 일어나 보통 1901년 날짜로 바뀝니다. 이 도구에는 그런 제한이 없어 이후 날짜도 변환합니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} 다음에 다시 쓸 수 있게 이 브라우저에 저장되며, ‘도구 초기화’를 누르면 지워집니다. ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'UNIXタイムスタンプを日時に、ISO 8601形式の日時をUNIXタイムスタンプに変換します。同じ時点を、現地時間、UTC、米国、英国、韓国、日本、中国の時刻で表示します。',
    steps: [
      'タイムスタンプを入力し、「秒」または「ミリ秒」を選びます。日時から変換する場合は「ISO 8601日付」に入力します。もう一方の欄は自動で入力されます。',
      '現在の時刻を使う場合は「現在時刻に設定」を押します。',
      '下の一覧で結果を確認し、各項目のボタンでコピーします。',
    ],
    examples: [
      {
        title: 'タイムスタンプから日時へ',
        text: '「秒」を選んで入力した値です。UTCでは夜ですが、日本ではすでに翌朝です。',
        values: [
          ['Epoch Timestamp', SECONDS],
          ['UTC', SECONDS_UTC],
          ['米国東部', SECONDS_NEW_YORK],
          ['韓国/日本', SECONDS_SEOUL],
        ],
      },
      {
        title: '日時からタイムスタンプへ',
        text: '末尾のオフセットによって結果が変わります。日本と韓国の午前0時は、UTCの午前0時より9時間早く訪れます。',
        values: [
          ['ISO 8601日付', ISO_SEOUL],
          ['UTC', ISO_UTC],
          ['Unix (秒)', ISO_SECONDS],
        ],
      },
    ],
    questions: [
      {
        question: 'UNIXタイムスタンプをISO 8601に変換するには？',
        answer: `「Epoch Timestamp」に値を入力して「秒」を選ぶと、1700000000は2023-11-14T22:13:20Zです。JavaScriptでは ${JS_TO_ISO} がミリ秒付きの 2023-11-14T22:13:20.000Z を返します。JavaとKotlinでは ${JVM_TO_ISO} が 2023-11-14T22:13:20Z を返し、Linuxのシェルでは ${SHELL_TO_ISO} が同じ値を出力します。`,
      },
      {
        question: 'ISO 8601をエポック秒に変換するには？',
        answer: `「ISO 8601日付」に日時を入力して「秒」を選ぶと、2023-11-14T22:13:20Zは1700000000です。JavaScriptでは ${JS_TO_EPOCH} で秒の値が得られます。Kotlinでは ${KOTLIN_TO_EPOCH} を使い、Javaでは末尾を ${JAVA_TO_EPOCH} に置き換えます。`,
      },
      {
        question: 'タイムスタンプが秒かミリ秒かを見分けるには？',
        answer:
          '桁数を数えてください。2001年9月から2286年11月までの日時なら、秒は10桁、ミリ秒は13桁です。このツールは単位を推測しません。最近のタイムスタンプなのに1970年1月と表示されたら、値は秒単位なので「秒」を選んでください。',
      },
      {
        question: 'UTCと現地時間の違いは何ですか？',
        answer:
          'UNIXタイムスタンプは1970年1月1日0時（UTC）から数えた値で、世界中どこでも同じです。タイムゾーンで変わるのは、時計に表示される日時だけです。「Local」はお使いの端末のタイムゾーンを使います。「Local」と「UTC」を切り替えると、ISO形式の日時の表記だけが変わり、タイムスタンプは変わりません。',
      },
      {
        question: 'タイムゾーンのない日時はどう解釈されますか？',
        answer:
          '2024-01-01T00:00:00のように時刻があれば現地時間として、2024-01-01のように日付だけならUTCの午前0時として読み取ります。間違いを防ぐには、末尾にZか+09:00のようなオフセットを付けてください。',
      },
      {
        question: '2038年には何が起こりますか？',
        answer:
          'タイムスタンプを符号付き32ビット整数で保存するシステムは、2147483647までしか数えられません。これはUTCの2038年1月19日3時14分7秒です。その1秒後に桁あふれが起こり、多くの場合1901年の日時になります。このツールにはこの制限がなく、それより後の日時も変換できます。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}次回も使えるようにこのブラウザに保存され、「ツールをリセット」を押すと消去されます。${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '将Unix时间戳转换为日期，也可将ISO 8601日期转换为Unix时间戳。结果会以本地时间、UTC以及美国、英国、韩国、日本和中国的时间显示同一时刻。',
    steps: [
      '输入时间戳并选择“秒”或“毫秒”；要转换日期，请在“ISO 8601日期”中输入。另一个输入框会自动填写。',
      '需要当前时间时，点击“设为当前时间”。',
      '在下方列表中查看结果，并用每一项旁边的按钮复制。',
    ],
    examples: [
      {
        title: '时间戳转日期',
        text: '选择“秒”后输入该值。此时UTC是晚上，而韩国和日本已是第二天早晨。',
        values: [
          ['Epoch Timestamp', SECONDS],
          ['UTC', SECONDS_UTC],
          ['美国东部', SECONDS_NEW_YORK],
          ['韩国/日本', SECONDS_SEOUL],
        ],
      },
      {
        title: '日期转时间戳',
        text: '末尾的时区偏移会影响结果：首尔的零点比UTC的零点早9小时。',
        values: [
          ['ISO 8601日期', ISO_SEOUL],
          ['UTC', ISO_UTC],
          ['Unix (秒)', ISO_SECONDS],
        ],
      },
    ],
    questions: [
      {
        question: '如何将Unix时间戳转换为ISO 8601？',
        answer: `在“Epoch Timestamp”中输入该值并选择“秒”，1700000000即2023-11-14T22:13:20Z。在JavaScript中，${JS_TO_ISO} 返回带毫秒的 2023-11-14T22:13:20.000Z 。在Java和Kotlin中，${JVM_TO_ISO} 返回 2023-11-14T22:13:20Z ，在Linux shell中，${SHELL_TO_ISO} 会输出相同的结果。`,
      },
      {
        question: '如何将ISO 8601转换为epoch时间戳？',
        answer: `在“ISO 8601日期”中输入日期并选择“秒”，2023-11-14T22:13:20Z即1700000000。在JavaScript中，用 ${JS_TO_EPOCH} 得到以秒为单位的值。在Kotlin中使用 ${KOTLIN_TO_EPOCH} ，在Java中则把末尾换成 ${JAVA_TO_EPOCH} 。`,
      },
      {
        question: '怎么判断时间戳是秒还是毫秒？',
        answer:
          '数一下位数。2001年9月到2286年11月之间的时间，以秒为单位是10位，以毫秒为单位是13位。本工具不会猜测单位：如果近期的时间戳显示为1970年1月，说明它以秒为单位，请选择“秒”。',
      },
      {
        question: 'UTC和本地时间有什么区别？',
        answer:
          'Unix时间戳从UTC 1970年1月1日0点开始计算，在世界各地都相同，随时区变化的只是钟表上的日期和时间。“Local”使用您设备的时区。在“Local”和“UTC”之间切换只会改变ISO日期的写法，不会改变时间戳。',
      },
      {
        question: '日期没有写时区会怎样？',
        answer:
          '像2024-01-01T00:00:00这样带时间的日期按本地时间读取；像2024-01-01这样只有日期的，按UTC零点读取。为避免出错，请在末尾加上Z或+08:00这样的偏移。',
      },
      {
        question: '2038年会发生什么？',
        answer:
          '用有符号32位整数保存时间戳的系统最多只能计到2147483647，即UTC 2038年1月19日3点14分7秒。再过一秒就会溢出，通常会变成1901年的日期。本工具没有这个限制，之后的日期也能转换。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}内容会保存在此浏览器中，方便下次使用，点击“重置工具”即可清除。${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Convierte timestamps Unix en fechas y fechas ISO 8601 en timestamps Unix. El resultado muestra el mismo instante en tu hora local, en UTC y en la hora de Estados Unidos, el Reino Unido, Corea, Japón y China.',
    steps: [
      'Escribe un timestamp y elige «segundos» o «milisegundos», o escribe una fecha en «Fecha ISO 8601». El otro campo se rellena solo.',
      'Si necesitas la hora actual, pulsa «Establecer ahora».',
      'Consulta el resultado en la lista de abajo y copia cualquier línea con su botón.',
    ],
    examples: [
      {
        title: 'De timestamp a fecha',
        text: 'Con «segundos» seleccionado, este timestamp cae por la noche en UTC, cuando en Corea ya es la mañana siguiente.',
        values: [
          ['Epoch Timestamp', SECONDS],
          ['UTC', SECONDS_UTC],
          ['Este de EE.UU.', SECONDS_NEW_YORK],
          ['Corea/Japón', SECONDS_SEOUL],
        ],
      },
      {
        title: 'De fecha a timestamp',
        text: 'La diferencia horaria del final cuenta: la medianoche de Seúl llega nueve horas antes que la de UTC.',
        values: [
          ['Fecha ISO 8601', ISO_SEOUL],
          ['UTC', ISO_UTC],
          ['Unix (segundos)', ISO_SECONDS],
        ],
      },
    ],
    questions: [
      {
        question: '¿Cómo convierto un timestamp Unix a ISO 8601?',
        answer: `Escríbelo en «Epoch Timestamp» y elige «segundos»: 1700000000 es 2023-11-14T22:13:20Z. En JavaScript, ${JS_TO_ISO} devuelve 2023-11-14T22:13:20.000Z con milisegundos. En Java y Kotlin, ${JVM_TO_ISO} devuelve 2023-11-14T22:13:20Z y en una shell de Linux ${SHELL_TO_ISO} muestra lo mismo.`,
      },
      {
        question: '¿Cómo convierto ISO 8601 a epoch?',
        answer: `Escribe la fecha en «Fecha ISO 8601» y elige «segundos»: 2023-11-14T22:13:20Z es 1700000000. En JavaScript, usa ${JS_TO_EPOCH} para obtener los segundos. En Kotlin, usa ${KOTLIN_TO_EPOCH} y en Java termina la misma llamada con ${JAVA_TO_EPOCH} en su lugar.`,
      },
      {
        question: '¿Mi timestamp está en segundos o en milisegundos?',
        answer:
          'Cuenta las cifras. Entre septiembre de 2001 y noviembre de 2286, los segundos tienen 10 cifras y los milisegundos, 13. La herramienta no adivina la unidad: si un timestamp reciente da una fecha de enero de 1970, está en segundos, así que elige «segundos».',
      },
      {
        question: '¿Qué diferencia hay entre UTC y la hora local?',
        answer:
          'Un timestamp Unix cuenta desde el 1 de enero de 1970 a las 00:00 UTC y es igual en todo el mundo. Lo que cambia con la zona horaria es la fecha y la hora del reloj. «Local» usa la zona horaria de tu dispositivo. Al cambiar entre «Local» y «UTC» cambia la forma de escribir la fecha ISO, no el timestamp.',
      },
      {
        question: '¿Y si la fecha no indica la zona horaria?',
        answer:
          'Una fecha con hora, como 2024-01-01T00:00:00, se lee como hora local. Una fecha sola, como 2024-01-01, se lee como medianoche UTC. Para evitar errores, añade Z o una diferencia como +01:00.',
      },
      {
        question: '¿Qué pasará en 2038?',
        answer:
          'Los sistemas que guardan el timestamp como entero de 32 bits con signo solo pueden contar hasta 2147483647, es decir, el 19 de enero de 2038 a las 03:14:07 UTC. Un segundo después el número se desborda y suele convertirse en una fecha de 1901. Esta herramienta no tiene ese límite y convierte también fechas posteriores.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} Queda guardado en este navegador para tu próxima visita hasta que pulses «Restablecer herramienta». ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
