import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const DATE = String.raw`(?<year>\d{4})-(?<month>\d{2})`;
const DATE_TEXT = 'Released 2024-05, updated 2025-11';
const DATE_MATCHES = `2024-05
2025-11`;
const NAME = String.raw`(\w+), (\w+)`;
const NAME_TEXT = 'Doe, Jane';
const NAME_REPLACEMENT = '$2 $1';
const NAME_RESULT = 'Jane Doe';

export const regexHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Tests a regular expression on your text while you type. It marks the matches, lists their groups and shows what a replacement would produce.',
    steps: [
      'Enter the expression under “Pattern” without the slashes around it, or start with one of the “Presets”.',
      'Select the “Flags” and enter your text under “Test Text”. Without g, only the first match is found.',
      'Check the list under “Matches”. Turn on “Replacement Preview” to try a replacement.',
    ],
    examples: [
      {
        title: 'Find dates with named groups',
        text: 'With the flag g, both dates are found. “Named Groups” lists year and month for each match.',
        values: [
          ['Pattern', DATE],
          ['Flags', 'g'],
          ['Test Text', DATE_TEXT],
          ['Matches', DATE_MATCHES],
        ],
      },
      {
        title: 'Swap two words',
        text: '$1 and $2 stand for the first and second group, $<name> for a named group and $& for the whole match.',
        values: [
          ['Pattern', NAME],
          ['Test Text', NAME_TEXT],
          ['Replacement Preview', NAME_REPLACEMENT],
          ['Replacement Result', NAME_RESULT],
        ],
      },
    ],
    questions: [
      {
        question: 'Which regex flavour is this?',
        answer:
          'JavaScript, as built into your browser. Python, PCRE and Java are similar but not the same: named groups are written (?<name>…) here and (?P<name>…) in Python, and JavaScript has no possessive quantifiers such as a++ and no atomic groups. Test the final expression in the language that will run it.',
      },
      {
        question: 'Why does \\w not match é or Korean letters?',
        answer:
          'In JavaScript \\w only means A to Z, a to z, 0 to 9 and _. To match letters of all languages, use \\p{L} with the flag u. \\d only means 0 to 9.',
      },
      {
        question: 'Why do ^ and $ not match every line?',
        answer:
          'Without flags they mean the start and the end of the whole text. The flag m applies them to every line. The dot does not match line breaks unless you turn on s.',
      },
      {
        question: 'Why was my search stopped?',
        answer:
          'After 2 seconds the tool stops a search, so that the page stays usable. Some expressions need an extreme number of attempts: with a repetition inside a repetition, such as ^(a+)+$, each further character of a text that does not match doubles the time. Write it without the nesting: ^a+$ finds the same. Change the pattern or the text to search again, or press “Try again”. Fix such an expression in your program too, where nothing may stop it.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} ${PRIVACY['en-US'].saved} ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '입력하는 동안 정규표현식을 텍스트에 적용해 봅니다. 매치된 부분을 표시하고 그룹과 치환 결과를 보여 줍니다.',
    steps: [
      '‘패턴’에 양쪽 슬래시를 뺀 정규표현식을 입력하거나 ‘프리셋’에서 하나를 골라 시작합니다.',
      '‘Flags’를 선택하고 ‘테스트 텍스트’에 텍스트를 입력합니다. g가 없으면 첫 번째 매치만 찾습니다.',
      '‘매치’ 목록을 확인합니다. 치환을 시험하려면 ‘치환 미리보기’를 켭니다.',
    ],
    examples: [
      {
        title: '이름 있는 그룹으로 날짜 찾기',
        text: 'g 플래그를 켜서 두 날짜를 모두 찾습니다. ‘네임드 그룹’에 매치마다 year와 month가 표시됩니다.',
        values: [
          ['패턴', DATE],
          ['Flags', 'g'],
          ['테스트 텍스트', DATE_TEXT],
          ['매치', DATE_MATCHES],
        ],
      },
      {
        title: '두 단어의 순서 바꾸기',
        text: '$1과 $2는 첫 번째와 두 번째 그룹, $<name>은 이름 있는 그룹, $&는 매치 전체를 뜻합니다.',
        values: [
          ['패턴', NAME],
          ['테스트 텍스트', NAME_TEXT],
          ['치환 미리보기', NAME_REPLACEMENT],
          ['치환 결과', NAME_RESULT],
        ],
      },
    ],
    questions: [
      {
        question: '어떤 언어의 정규표현식인가요?',
        answer:
          '브라우저에 내장된 JavaScript 정규표현식입니다. Python, PCRE, Java와 비슷하지만 같지는 않습니다. 이름 있는 그룹을 여기서는 (?<name>…)으로 쓰고 Python에서는 (?P<name>…)으로 씁니다. JavaScript에는 a++ 같은 소유 수량자와 원자 그룹이 없습니다. 완성한 표현식은 실제로 쓸 언어에서 한 번 더 테스트하세요.',
      },
      {
        question: '\\w로 왜 한글을 찾을 수 없나요?',
        answer:
          'JavaScript에서 \\w는 A~Z, a~z, 0~9, _만 뜻합니다. 모든 언어의 글자를 찾으려면 u 플래그를 켜고 \\p{L}을 쓰세요. 한글 음절만 찾으려면 [가-힣]을 쓰면 됩니다. \\d도 0~9만 뜻합니다.',
      },
      {
        question: '^와 $가 왜 줄마다 적용되지 않나요?',
        answer:
          '플래그가 없으면 전체 텍스트의 시작과 끝을 뜻합니다. m 플래그를 켜면 줄마다 적용됩니다. 점(.)은 s 플래그를 켜야 줄바꿈에도 매치됩니다.',
      },
      {
        question: '검색이 왜 중단되었나요?',
        answer:
          '페이지를 계속 쓸 수 있도록 2초가 지나면 검색을 중단합니다. 일부 표현식은 시도 횟수가 폭발적으로 늘어납니다. ^(a+)+$처럼 반복 안에 반복이 있으면 매치되지 않는 텍스트가 한 글자 길어질 때마다 시간이 두 배가 됩니다. 반복이 겹치지 않게 고쳐 쓰세요. ^a+$로도 같은 결과를 찾습니다. 패턴이나 텍스트를 바꾸면 다시 검색하고, ‘다시 시도’를 눌러도 됩니다. 실제 프로그램에는 이런 제한이 없을 수 있으니 그곳의 표현식도 고치세요.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} ${PRIVACY['ko-KR'].saved} ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      '入力しながら正規表現をテキストで試せます。マッチした部分を示し、グループと置換の結果を表示します。',
    steps: [
      '「パターン」に、両側のスラッシュを除いた正規表現を入力するか、「プリセット」から1つ選んで始めます。',
      '「Flags」を選び、「テストテキスト」にテキストを入力します。gがないと最初のマッチだけを探します。',
      '「マッチ」の一覧を確認します。置換を試すには「置換プレビュー」をオンにします。',
    ],
    examples: [
      {
        title: '名前付きグループで日付を探す',
        text: 'フラグgで両方の日付が見つかります。「名前付きグループ」に、マッチごとのyearとmonthが表示されます。',
        values: [
          ['パターン', DATE],
          ['Flags', 'g'],
          ['テストテキスト', DATE_TEXT],
          ['マッチ', DATE_MATCHES],
        ],
      },
      {
        title: '2つの単語を入れ替える',
        text: '$1と$2は1番目と2番目のグループ、$<name>は名前付きグループ、$&はマッチ全体を表します。',
        values: [
          ['パターン', NAME],
          ['テストテキスト', NAME_TEXT],
          ['置換プレビュー', NAME_REPLACEMENT],
          ['置換結果', NAME_RESULT],
        ],
      },
    ],
    questions: [
      {
        question: 'どの言語の正規表現ですか？',
        answer:
          'ブラウザに組み込まれたJavaScriptの正規表現です。Python、PCRE、Javaと似ていますが同じではありません。名前付きグループはここでは(?<name>…)、Pythonでは(?P<name>…)と書きます。JavaScriptにはa++のような強欲な量指定子もアトミックグループもありません。完成した表現は、実際に使う言語でも試してください。',
      },
      {
        question: '\\wが日本語にマッチしないのはなぜですか？',
        answer:
          'JavaScriptの\\wはA〜Z、a〜z、0〜9、_だけを表します。あらゆる言語の文字を探すには、フラグuをオンにして\\p{L}を使います。\\dも0〜9だけです。',
      },
      {
        question: '^と$が各行に効かないのはなぜですか？',
        answer:
          'フラグがないと、テキスト全体の先頭と末尾を表します。フラグmをオンにすると各行に適用されます。ドット(.)が改行にマッチするのは、フラグsをオンにしたときだけです。',
      },
      {
        question: '検索が中断されたのはなぜですか？',
        answer:
          'ページを使い続けられるように、2秒を超えた検索は中断します。一部の正規表現は試行回数が爆発的に増えます。^(a+)+$のように繰り返しが入れ子になっていると、マッチしないテキストが1文字長くなるたびに時間が2倍になります。入れ子のない形に書き直してください。^a+$でも同じものが見つかります。パターンかテキストを変えると再び検索します。「もう一度試す」も使えます。実際のプログラムには制限がないこともあるので、そちらの表現も直してください。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}${PRIVACY['ja-JP'].saved}${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '边输入边在文本上测试正则表达式。工具会标出匹配的部分，列出分组，并显示替换后的结果。',
    steps: [
      '在“模式”中输入正则表达式，不要写两侧的斜杠；也可以从“预设”中选一个开始。',
      '选择“Flags”，并在“测试文本”中输入文本。没有g时只查找第一个匹配。',
      '查看“匹配”列表。要试验替换，请打开“替换预览”。',
    ],
    examples: [
      {
        title: '用命名分组查找日期',
        text: '使用标志g可以找到两个日期。“命名分组”会列出每个匹配的year和month。',
        values: [
          ['模式', DATE],
          ['Flags', 'g'],
          ['测试文本', DATE_TEXT],
          ['匹配', DATE_MATCHES],
        ],
      },
      {
        title: '交换两个单词',
        text: '$1和$2表示第一个和第二个分组，$<name>表示命名分组，$&表示整个匹配。',
        values: [
          ['模式', NAME],
          ['测试文本', NAME_TEXT],
          ['替换预览', NAME_REPLACEMENT],
          ['替换结果', NAME_RESULT],
        ],
      },
    ],
    questions: [
      {
        question: '这是哪种正则表达式？',
        answer:
          '是浏览器内置的JavaScript正则表达式。Python、PCRE和Java与它相似但不相同：命名分组在这里写作(?<name>…)，在Python中写作(?P<name>…)；JavaScript没有a++这样的占有量词，也没有原子分组。请在实际使用的语言中再测试一次。',
      },
      {
        question: '为什么\\w不能匹配汉字？',
        answer:
          '在JavaScript中，\\w只表示A到Z、a到z、0到9和_。要匹配所有语言的文字，请打开标志u并使用\\p{L}。\\d也只表示0到9。',
      },
      {
        question: '为什么^和$没有对每一行生效？',
        answer:
          '没有标志时，它们表示整个文本的开头和结尾。打开标志m后才对每一行生效。点号(.)只有在打开标志s后才匹配换行。',
      },
      {
        question: '为什么搜索被中止了？',
        answer:
          '为了让页面保持可用，搜索超过2秒就会中止。有些表达式需要的尝试次数会急剧增加：像^(a+)+$这样重复中嵌套重复时，不匹配的文本每多一个字符，时间就会翻倍。请改写成没有嵌套的形式，^a+$的查找结果相同。修改模式或文本后会重新搜索，也可以点击“重试”。您的程序可能没有这种限制，请同样修正其中的表达式。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}${PRIVACY['zh-CN'].saved}${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Prueba una expresión regular en tu texto mientras escribes. Marca las coincidencias, muestra sus grupos y enseña el resultado de un reemplazo.',
    steps: [
      'Escribe la expresión en «Patrón» sin las barras que la rodean, o empieza con uno de los «Presets».',
      'Selecciona los «Flags» y escribe el texto en «Texto de prueba». Sin g solo se busca la primera coincidencia.',
      'Revisa la lista de «Coincidencias». Activa «Vista previa de reemplazo» para probar un reemplazo.',
    ],
    examples: [
      {
        title: 'Buscar fechas con grupos con nombre',
        text: 'Con el flag g se encuentran las dos fechas. «Grupos nombrados» muestra year y month de cada coincidencia.',
        values: [
          ['Patrón', DATE],
          ['Flags', 'g'],
          ['Texto de prueba', DATE_TEXT],
          ['Coincidencias', DATE_MATCHES],
        ],
      },
      {
        title: 'Intercambiar dos palabras',
        text: '$1 y $2 representan el primer y el segundo grupo, $<name> un grupo con nombre y $& toda la coincidencia.',
        values: [
          ['Patrón', NAME],
          ['Texto de prueba', NAME_TEXT],
          ['Vista previa de reemplazo', NAME_REPLACEMENT],
          ['Resultado de reemplazo', NAME_RESULT],
        ],
      },
    ],
    questions: [
      {
        question: '¿Qué variante de regex es esta?',
        answer:
          'La de JavaScript, integrada en tu navegador. Python, PCRE y Java se parecen, pero no son iguales: los grupos con nombre se escriben aquí (?<name>…) y en Python (?P<name>…), y JavaScript no tiene cuantificadores posesivos como a++ ni grupos atómicos. Prueba la expresión final en el lenguaje que la va a usar.',
      },
      {
        question: '¿Por qué \\w no encuentra la ñ ni las tildes?',
        answer:
          'En JavaScript, \\w solo significa A a Z, a a z, 0 a 9 y _. Para encontrar letras de todos los idiomas, usa \\p{L} con el flag u. \\d solo significa 0 a 9.',
      },
      {
        question: '¿Por qué ^ y $ no funcionan en cada línea?',
        answer:
          'Sin flags indican el principio y el final de todo el texto. El flag m los aplica a cada línea. El punto no coincide con los saltos de línea si no activas s.',
      },
      {
        question: '¿Por qué se detuvo mi búsqueda?',
        answer:
          'La herramienta detiene una búsqueda después de 2 segundos para que la página siga funcionando. Algunas expresiones necesitan una cantidad enorme de intentos: con una repetición dentro de otra, como ^(a+)+$, cada carácter más de un texto que no coincide duplica el tiempo. Escríbela sin anidar: ^a+$ encuentra lo mismo. Cambia el patrón o el texto para buscar de nuevo, o pulsa «Intentar de nuevo». Corrige esa expresión también en tu programa, donde quizá nada la detenga.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} ${PRIVACY['es-ES'].saved} ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
