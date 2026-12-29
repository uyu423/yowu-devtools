import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const WEEKDAYS = '30 9 * * 1-5';
const WEEKDAYS_FROM = '2026-01-15 10:00';
const WEEKDAYS_RUNS = `2026-01-16 09:30:00
2026-01-19 09:30:00
2026-01-20 09:30:00`;
const TWO_DAYS = '0 0 13 * 5';
const TWO_DAYS_FROM = '2026-01-05 00:00';
const TWO_DAYS_RUNS = `2026-01-09 00:00:00
2026-01-13 00:00:00
2026-01-16 00:00:00`;

export const cronHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Explains a cron expression in words and lists the next dates on which it runs. The five fields are minute, hour, day of the month, month and day of the week.',
    steps: [
      'Enter the expression under “Cron Expression”.',
      'Under “Spec”, choose the program that will run it. “Auto Detect” guesses it from the expression, but some expressions are valid in several programs with different meanings.',
      'Set “Timezone” to your local time or UTC and check “Next Scheduled Dates”. “From” sets the time from which they are calculated.',
    ],
    examples: [
      {
        title: 'Weekdays at 9:30',
        text: 'January 15, 2026 is a Thursday. After Friday the 16th, the next run is on Monday.',
        values: [
          ['Cron Expression', WEEKDAYS],
          ['From', WEEKDAYS_FROM],
          ['Next Scheduled Dates', WEEKDAYS_RUNS],
        ],
      },
      {
        title: 'Day of the month and day of the week',
        text: 'With “UNIX/Vixie” this runs on every Friday and also on the 13th, not only on Friday the 13th.',
        values: [
          ['Cron Expression', TWO_DAYS],
          ['From', TWO_DAYS_FROM],
          ['Next Scheduled Dates', TWO_DAYS_RUNS],
        ],
      },
    ],
    questions: [
      {
        question: 'Which time zone does cron use?',
        answer:
          'The expression itself contains none. Cron on a server normally uses the time zone of that system, scheduled rules of AWS EventBridge use UTC, and a Kubernetes CronJob can set one in .spec.timeZone. This tool calculates in your local time or in UTC, but in no other zone.',
      },
      {
        question: 'Why does */40 not run every 40 minutes?',
        answer:
          'A step starts again in every hour. */40 runs at minute 0 and 40, so the gaps are 40 and 20 minutes. Even intervals need a step that divides 60, such as */15 or */20. The same is true for hours and 24.',
      },
      {
        question: 'Is Sunday 0, 1 or 7?',
        answer:
          'In UNIX cron, Kubernetes and Jenkins, Sunday is 0 and Monday is 1. UNIX cron and Jenkins also accept 7 for Sunday, Kubernetes does not. In Quartz and AWS, Sunday is 1 and Monday is 2. Names such as MON avoid the mistake, but Jenkins does not accept them.',
      },
      {
        question: 'What if both day fields are set?',
        answer:
          'UNIX cron and Kubernetes run if one of them matches, Jenkins only if both match. In Quartz and AWS one of the two has to be ?.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} ${PRIVACY['en-US'].saved} ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      'cron 표현식의 뜻을 문장으로 설명하고 다음 실행 날짜를 보여 줍니다. 5개 필드는 차례로 분, 시, 일, 월, 요일입니다.',
    steps: [
      '‘Cron 표현식’에 표현식을 입력합니다.',
      '‘스펙’에서 표현식을 실행할 프로그램을 선택합니다. ‘자동 감지’는 표현식을 보고 추정하는데, 같은 표현식이 프로그램마다 다른 뜻일 수 있습니다.',
      '‘타임존’을 현지 시간이나 UTC로 정하고 ‘다음 예정된 실행’을 확인합니다. ‘기준 시각’을 바꾸면 그 시각 이후의 실행을 계산합니다.',
    ],
    examples: [
      {
        title: '평일 오전 9시 30분',
        text: '2026년 1월 15일은 목요일입니다. 16일 금요일 다음에는 월요일에 실행됩니다.',
        values: [
          ['Cron 표현식', WEEKDAYS],
          ['기준 시각', WEEKDAYS_FROM],
          ['다음 예정된 실행', WEEKDAYS_RUNS],
        ],
      },
      {
        title: '일과 요일을 함께 쓴 경우',
        text: '‘UNIX/Vixie’에서는 13일의 금요일에만 실행되지 않고 매주 금요일과 매월 13일에 모두 실행됩니다.',
        values: [
          ['Cron 표현식', TWO_DAYS],
          ['기준 시각', TWO_DAYS_FROM],
          ['다음 예정된 실행', TWO_DAYS_RUNS],
        ],
      },
    ],
    questions: [
      {
        question: 'cron은 어느 타임존을 기준으로 실행되나요?',
        answer:
          '표현식에는 타임존이 들어 있지 않습니다. 서버의 cron은 보통 시스템의 타임존을 따르고, AWS EventBridge의 예약 규칙은 UTC를 씁니다. Kubernetes CronJob은 .spec.timeZone으로 지정할 수 있습니다. 이 도구는 현지 시간과 UTC로만 계산하며 다른 타임존은 선택할 수 없습니다.',
      },
      {
        question: '*/40은 왜 40분마다 실행되지 않나요?',
        answer:
          '간격은 매시간 0분부터 다시 시작합니다. */40은 0분과 40분에 실행되므로 간격이 40분과 20분으로 번갈아 바뀝니다. 간격을 일정하게 하려면 */15나 */20처럼 60을 나누어떨어지게 하는 수를 쓰세요. 시간 필드도 24를 기준으로 똑같이 동작합니다.',
      },
      {
        question: '일요일은 0, 1, 7 중 무엇인가요?',
        answer:
          'UNIX cron, Kubernetes, Jenkins에서는 일요일이 0이고 월요일이 1입니다. UNIX cron과 Jenkins에서는 일요일을 7로 써도 되지만 Kubernetes에서는 오류가 납니다. Quartz와 AWS에서는 일요일이 1, 월요일이 2입니다. MON처럼 이름으로 쓰면 헷갈리지 않는데, Jenkins에서는 이름을 쓸 수 없습니다.',
      },
      {
        question: '일과 요일을 모두 지정하면 어떻게 되나요?',
        answer:
          'UNIX cron과 Kubernetes는 하나만 맞아도 실행하고, Jenkins는 둘 다 맞아야 실행합니다. Quartz와 AWS에서는 둘 중 하나를 ?로 써야 합니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} ${PRIVACY['ko-KR'].saved} ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'cron式の意味を文章で説明し、次に実行される日時を一覧にします。5つのフィールドは順に分、時、日、月、曜日です。',
    steps: [
      '「Cron式」に式を入力します。',
      '「スペック」で、式を実行するプログラムを選びます。「自動検出」は式から推測しますが、同じ式でもプログラムによって意味が違うことがあります。',
      '「タイムゾーン」を現地時間かUTCにし、「次の予定実行」を確認します。「基準時刻」を変えると、その時刻以降の実行を計算します。',
    ],
    examples: [
      {
        title: '平日の9時30分',
        text: '2026年1月15日は木曜日です。16日の金曜日の次は、月曜日に実行されます。',
        values: [
          ['Cron式', WEEKDAYS],
          ['基準時刻', WEEKDAYS_FROM],
          ['次の予定実行', WEEKDAYS_RUNS],
        ],
      },
      {
        title: '日と曜日の両方を指定した場合',
        text: '「UNIX/Vixie」では、13日の金曜日だけでなく、毎週金曜日と毎月13日の両方に実行されます。',
        values: [
          ['Cron式', TWO_DAYS],
          ['基準時刻', TWO_DAYS_FROM],
          ['次の予定実行', TWO_DAYS_RUNS],
        ],
      },
    ],
    questions: [
      {
        question: 'cronはどのタイムゾーンで動きますか？',
        answer:
          '式そのものにはタイムゾーンがありません。サーバーのcronは通常そのシステムのタイムゾーンに従い、AWS EventBridgeのスケジュールルールはUTCを使います。KubernetesのCronJobでは.spec.timeZoneで指定できます。このツールで計算できるのは現地時間とUTCだけです。',
      },
      {
        question: '*/40が40分ごとにならないのはなぜですか？',
        answer:
          '間隔は毎時0分から数え直されます。*/40は0分と40分に実行されるため、間隔は40分と20分の繰り返しになります。一定の間隔にするには、*/15や*/20のように60を割り切れる数を使います。時のフィールドも24を基準に同じ動きをします。',
      },
      {
        question: '日曜日は0、1、7のどれですか？',
        answer:
          'UNIXのcron、Kubernetes、Jenkinsでは日曜日が0、月曜日が1です。UNIXのcronとJenkinsでは日曜日を7とも書けますが、Kubernetesではエラーになります。QuartzとAWSでは日曜日が1、月曜日が2です。MONのように名前で書けば間違えませんが、Jenkinsでは名前を使えません。',
      },
      {
        question: '日と曜日を両方指定するとどうなりますか？',
        answer:
          'UNIXのcronとKubernetesはどちらか一方が合えば実行し、Jenkinsは両方が合うときだけ実行します。QuartzとAWSでは、どちらかを?にする必要があります。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}${PRIVACY['ja-JP'].saved}${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '用文字解释cron表达式，并列出接下来的运行时间。五个字段依次是分、时、日、月和星期。',
    steps: [
      '在“Cron表达式”中输入表达式。',
      '在“规格”中选择要运行它的程序。“自动检测”会根据表达式推测，但同一表达式在不同程序中含义可能不同。',
      '将“时区”设为本地时间或UTC，然后查看“下次计划执行”。更改“基准时间”可以计算该时间之后的运行。',
    ],
    examples: [
      {
        title: '工作日9:30',
        text: '2026年1月15日是星期四。16日星期五之后，下一次运行在星期一。',
        values: [
          ['Cron表达式', WEEKDAYS],
          ['基准时间', WEEKDAYS_FROM],
          ['下次计划执行', WEEKDAYS_RUNS],
        ],
      },
      {
        title: '同时指定日期和星期',
        text: '使用“UNIX/Vixie”时，每个星期五和每月13日都会运行，而不是只在13日恰逢星期五时运行。',
        values: [
          ['Cron表达式', TWO_DAYS],
          ['基准时间', TWO_DAYS_FROM],
          ['下次计划执行', TWO_DAYS_RUNS],
        ],
      },
    ],
    questions: [
      {
        question: 'cron使用哪个时区？',
        answer:
          '表达式本身不包含时区。服务器上的cron通常使用系统时区，AWS EventBridge的计划规则使用UTC，Kubernetes的CronJob可以用.spec.timeZone指定。本工具只能按本地时间或UTC计算，不支持其他时区。',
      },
      {
        question: '为什么*/40不是每40分钟运行一次？',
        answer:
          '间隔在每个小时重新开始计算。*/40在第0分和第40分运行，所以间隔是40分钟和20分钟交替。想要均匀的间隔，请使用能整除60的数，例如*/15或*/20。小时字段也一样，以24为准。',
      },
      {
        question: '星期日是0、1还是7？',
        answer:
          '在UNIX cron、Kubernetes和Jenkins中，星期日是0，星期一是1。UNIX cron和Jenkins也可以用7表示星期日，Kubernetes则会报错。在Quartz和AWS中，星期日是1，星期一是2。使用MON这样的名称可以避免弄错，但Jenkins不支持名称。',
      },
      {
        question: '同时设置日期和星期会怎样？',
        answer:
          'UNIX cron和Kubernetes只要其中一个匹配就运行，Jenkins要两个都匹配才运行。在Quartz和AWS中，其中一个必须写成?。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}${PRIVACY['zh-CN'].saved}${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Explica con palabras una expresión cron y muestra las próximas fechas en que se ejecuta. Los cinco campos son minuto, hora, día del mes, mes y día de la semana.',
    steps: [
      'Escribe la expresión en «Expresión Cron».',
      'En «Especificación», elige el programa que la va a ejecutar. «Detección automática» lo deduce de la expresión, pero algunas expresiones significan cosas distintas según el programa.',
      'Pon «Zona horaria» en tu hora local o en UTC y consulta «Próximas ejecuciones programadas». «Desde» fija el momento a partir del cual se calculan.',
    ],
    examples: [
      {
        title: 'De lunes a viernes a las 9:30',
        text: 'El 15 de enero de 2026 es jueves. Después del viernes 16, la siguiente ejecución es el lunes.',
        values: [
          ['Expresión Cron', WEEKDAYS],
          ['Desde', WEEKDAYS_FROM],
          ['Próximas ejecuciones programadas', WEEKDAYS_RUNS],
        ],
      },
      {
        title: 'Día del mes y día de la semana',
        text: 'Con «UNIX/Vixie» se ejecuta todos los viernes y además el día 13, no solo los viernes 13.',
        values: [
          ['Expresión Cron', TWO_DAYS],
          ['Desde', TWO_DAYS_FROM],
          ['Próximas ejecuciones programadas', TWO_DAYS_RUNS],
        ],
      },
    ],
    questions: [
      {
        question: '¿Qué zona horaria usa cron?',
        answer:
          'La expresión no contiene ninguna. El cron de un servidor usa normalmente la zona del sistema, las reglas programadas de AWS EventBridge usan UTC y un CronJob de Kubernetes puede indicarla en .spec.timeZone. Esta herramienta calcula en tu hora local o en UTC, pero en ninguna otra zona.',
      },
      {
        question: '¿Por qué */40 no se ejecuta cada 40 minutos?',
        answer:
          'El intervalo vuelve a empezar en cada hora. */40 se ejecuta en los minutos 0 y 40, así que las pausas son de 40 y 20 minutos. Para intervalos iguales hace falta un número que divida a 60, como */15 o */20. Con las horas ocurre lo mismo respecto a 24.',
      },
      {
        question: '¿El domingo es 0, 1 o 7?',
        answer:
          'En cron de UNIX, Kubernetes y Jenkins, el domingo es 0 y el lunes es 1. Cron de UNIX y Jenkins también aceptan 7 para el domingo; Kubernetes, no. En Quartz y AWS, el domingo es 1 y el lunes es 2. Con nombres como MON evitas el error, pero Jenkins no los acepta.',
      },
      {
        question: '¿Y si se indican los dos campos de día?',
        answer:
          'Cron de UNIX y Kubernetes se ejecutan si coincide uno de los dos; Jenkins, solo si coinciden ambos. En Quartz y AWS, uno de los dos tiene que ser ?.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} ${PRIVACY['es-ES'].saved} ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
