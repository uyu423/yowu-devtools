import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const LOG = `DEBUG [exec-1] ==>  Preparing: update users set name = ?, memo = ? where id = ?
DEBUG [exec-1] ==> Parameters: O'Neil(String), null, 7(Long)`;
const RESTORED = `UPDATE users
SET
  name = 'O''Neil',
  memo = NULL
WHERE
  id = 7`;
const MAPPER_SQL =
  'select id, name from users where id = #{id,jdbcType=BIGINT} order by ${sort}';
const FORMATTED = `SELECT
  id,
  name
FROM
  users
WHERE
  id = #{id,jdbcType=BIGINT}
ORDER BY
  \${sort}`;

export const sqlHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Formats or minifies SQL for MySQL, MariaDB, PostgreSQL, Oracle, SQL Server and SQLite. It can also read a MyBatis log and put the logged parameters back into each statement.',
    steps: [
      'Choose “Format”, “Minify” or “Restore from log”, and select your “Database”.',
      'Paste your SQL or log, or open a file of up to 1 MB. A log may have any prefix and several statements.',
      'If the statement and its values are not in one log, enter the values under “Separate parameters”.',
      'Read the notes below the result, then copy or download it.',
    ],
    examples: [
      {
        title: 'Restore a statement from a MyBatis log',
        text: 'Text is quoted, and the quote in the name is doubled. Numbers have no quotes, and null becomes NULL.',
        values: [
          ['MyBatis log or SQL with ?', LOG],
          ['Result', RESTORED],
        ],
      },
      {
        title: 'Format SQL with MyBatis placeholders',
        text: 'Everything inside #{ } and ${ } stays as it is.',
        values: [
          ['SQL input', MAPPER_SQL],
          ['Result', FORMATTED],
        ],
      },
    ],
    questions: [
      {
        question: 'Can I use the result in my program?',
        answer:
          'No. It is for reading and debugging. The values are written by simple rules for each Java type, which is not a safe way to build queries. Keep using #{ } or bind parameters in your code.',
      },
      {
        question: 'Why is a statement marked with a warning?',
        answer:
          'MyBatis does not escape values in its log. A value such as "a(String), b" looks like two values. The number of ? usually decides, but if several readings are left, the statement is marked with a comment. The same happens if several threads write to a log without thread names.',
      },
      {
        question: 'Why is there no result?',
        answer:
          'If the formatter does not know a syntax or would change more than spaces, line breaks and the case of keywords, you see an error instead of damaged SQL. Tags of a mapper file such as <if> and <foreach> are not evaluated.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} ${PRIVACY['en-US'].saved} ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      'MySQL, MariaDB, PostgreSQL, Oracle, SQL Server, SQLite의 SQL을 정렬하거나 줄입니다. MyBatis 로그를 붙여넣으면 로그에 찍힌 파라미터를 각 SQL의 ? 자리에 채웁니다.',
    steps: [
      '‘포맷’, ‘압축’, ‘로그에서 복원’ 중 하나를 고르고 ‘데이터베이스’를 선택합니다.',
      'SQL이나 로그를 붙여넣거나 1MB 이하의 파일을 엽니다. 로그 앞에 시간이나 스레드 이름이 붙어 있어도 되고 SQL이 여러 개여도 됩니다.',
      'SQL과 값을 따로 복사했다면 값을 ‘파라미터 별도 입력’에 넣습니다.',
      '결과 아래의 안내를 확인하고 결과를 복사하거나 다운로드합니다.',
    ],
    examples: [
      {
        title: 'MyBatis 로그에서 SQL 복원',
        text: '문자열은 따옴표로 감싸고 이름 안의 작은따옴표는 두 번 씁니다. 숫자에는 따옴표를 붙이지 않고 null은 NULL로 씁니다.',
        values: [
          ['MyBatis 로그 또는 ?가 있는 SQL', LOG],
          ['결과', RESTORED],
        ],
      },
      {
        title: 'MyBatis 플레이스홀더가 있는 SQL 정렬',
        text: '#{ }와 ${ } 안의 내용은 바뀌지 않습니다.',
        values: [
          ['SQL 입력', MAPPER_SQL],
          ['결과', FORMATTED],
        ],
      },
    ],
    questions: [
      {
        question: '결과를 프로그램에 넣어 써도 되나요?',
        answer:
          '안 됩니다. 결과는 읽기와 디버깅에만 쓰세요. Java 타입에 따라 간단한 규칙으로 값을 적은 것이라 쿼리를 안전하게 만드는 방법이 아닙니다. 코드에서는 계속 #{ }나 바인딩 파라미터를 쓰세요.',
      },
      {
        question: '왜 경고가 붙나요?',
        answer:
          'MyBatis는 로그에 값을 쓸 때 이스케이프하지 않습니다. "a(String), b" 같은 값은 값 2개처럼 보입니다. 보통은 ?의 개수로 구분하지만 여러 방식으로 읽히면 SQL에 주석으로 표시합니다. 스레드 이름이 없는 로그에 여러 스레드의 SQL이 섞여 있을 때도 표시합니다.',
      },
      {
        question: '왜 결과가 나오지 않나요?',
        answer:
          '포매터가 모르는 문법이거나 공백, 줄바꿈, 키워드 대소문자 말고 다른 내용이 바뀌면 잘못된 SQL 대신 오류를 보여 줍니다. <if>, <foreach> 같은 매퍼 XML 태그는 해석하지 않습니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} ${PRIVACY['ko-KR'].saved} ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'MySQL、MariaDB、PostgreSQL、Oracle、SQL Server、SQLiteのSQLを整形または圧縮します。MyBatisのログを貼り付けると、記録されたパラメータを各SQLの?に戻します。',
    steps: [
      '「フォーマット」「圧縮」「ログから復元」のいずれかと「データベース」を選びます。',
      'SQLかログを貼り付けるか、1MBまでのファイルを開きます。ログの行頭に時刻などがあっても、SQLが複数あっても構いません。',
      'SQLと値を別々にコピーした場合は、値を「パラメータの個別入力」に入れます。',
      '結果の下の注意を確認し、コピーまたはダウンロードします。',
    ],
    examples: [
      {
        title: 'MyBatisログからSQLを復元する',
        text: '文字列は引用符で囲み、名前の中の引用符は2つにします。数値には引用符を付けず、nullはNULLになります。',
        values: [
          ['MyBatisログ、または?を含むSQL', LOG],
          ['結果', RESTORED],
        ],
      },
      {
        title: 'MyBatisのプレースホルダーを含むSQLを整形する',
        text: '#{ }と${ }の中身は変わりません。',
        values: [
          ['SQL入力', MAPPER_SQL],
          ['結果', FORMATTED],
        ],
      },
    ],
    questions: [
      {
        question: '結果をプログラムで使えますか？',
        answer:
          'いいえ。確認とデバッグ用です。Javaの型ごとの簡単な規則で値を書いているだけで、クエリを安全に組み立てる方法ではありません。コードでは#{ }やバインドパラメータを使い続けてください。',
      },
      {
        question: '警告が付くのはなぜですか？',
        answer:
          'MyBatisはログの値をエスケープしません。"a(String), b"のような値は2つの値に見えます。通常は?の数で決まりますが、複数の読み方が残る場合はSQLにコメントで印を付けます。スレッド名のないログに複数のスレッドが混ざった場合も同じです。',
      },
      {
        question: '結果が出ないのはなぜですか？',
        answer:
          'フォーマッターが知らない構文や、空白、改行、キーワードの大文字小文字以外が変わる場合は、壊れたSQLの代わりにエラーを表示します。<if>や<foreach>などのマッパーのタグは評価しません。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}${PRIVACY['ja-JP'].saved}${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '格式化或压缩MySQL、MariaDB、PostgreSQL、Oracle、SQL Server和SQLite的SQL。粘贴MyBatis日志后，还能把日志中的参数填回每条SQL的?处。',
    steps: [
      '选择“格式化”、“压缩”或“从日志还原”，并选择“数据库”。',
      '粘贴SQL或日志，或打开不超过1MB的文件。日志行可以带任意前缀，也可以包含多条SQL。',
      '如果SQL和参数值是分开复制的，请把值填入“单独输入参数”。',
      '查看结果下方的提示，然后复制或下载结果。',
    ],
    examples: [
      {
        title: '从MyBatis日志还原SQL',
        text: '文本加引号，名字中的单引号写两次。数字不加引号，null写成NULL。',
        values: [
          ['MyBatis日志或带?的SQL', LOG],
          ['结果', RESTORED],
        ],
      },
      {
        title: '格式化带MyBatis占位符的SQL',
        text: '#{ }和${ }中的内容保持不变。',
        values: [
          ['SQL输入', MAPPER_SQL],
          ['结果', FORMATTED],
        ],
      },
    ],
    questions: [
      {
        question: '可以在程序中使用结果吗？',
        answer:
          '不可以。结果仅供阅读和调试。值是按Java类型的简单规则写入的，不是构造查询的安全方式。代码中请继续使用#{ }或绑定参数。',
      },
      {
        question: '为什么会有警告？',
        answer:
          'MyBatis写日志时不会转义参数值。像"a(String), b"这样的值看起来是两个值。通常可以根据?的数量判断，如果仍有多种读法，就会用注释标记该SQL。日志没有线程名而又混有多个线程的SQL时也会标记。',
      },
      {
        question: '为什么没有结果？',
        answer:
          '遇到格式化程序不认识的语法，或者除空格、换行和关键字大小写之外还会改变其他内容时，会显示错误，而不会给出损坏的SQL。<if>、<foreach>等映射文件标签不会被解析。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}${PRIVACY['zh-CN'].saved}${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Formatea o minifica SQL de MySQL, MariaDB, PostgreSQL, Oracle, SQL Server y SQLite. También lee un log de MyBatis y devuelve los parámetros registrados a cada sentencia.',
    steps: [
      'Elige «Formatear», «Minificar» o «Restaurar desde el log», y selecciona tu «Base de datos».',
      'Pega tu SQL o tu log, o abre un archivo de hasta 1 MB. El log puede tener cualquier prefijo y varias sentencias.',
      'Si la sentencia y sus valores no están en el mismo log, escribe los valores en «Parámetros por separado».',
      'Lee los avisos bajo el resultado y cópialo o descárgalo.',
    ],
    examples: [
      {
        title: 'Restaurar una sentencia desde un log de MyBatis',
        text: 'El texto va entre comillas y la comilla del nombre se duplica. Los números no llevan comillas y null pasa a NULL.',
        values: [
          ['Log de MyBatis o SQL con ?', LOG],
          ['Resultado', RESTORED],
        ],
      },
      {
        title: 'Formatear SQL con marcadores de MyBatis',
        text: 'Todo lo que hay dentro de #{ } y ${ } queda igual.',
        values: [
          ['Entrada SQL', MAPPER_SQL],
          ['Resultado', FORMATTED],
        ],
      },
    ],
    questions: [
      {
        question: '¿Puedo usar el resultado en mi programa?',
        answer:
          'No. Es para leer y depurar. Los valores se escriben con reglas sencillas según el tipo de Java, y esa no es una forma segura de crear consultas. En tu código sigue usando #{ } o parámetros enlazados.',
      },
      {
        question: '¿Por qué una sentencia lleva un aviso?',
        answer:
          'MyBatis no escapa los valores en su log. Un valor como "a(String), b" parece dos valores. Normalmente decide el número de ?, pero si quedan varias lecturas, la sentencia se marca con un comentario. Lo mismo ocurre si varios hilos escriben en un log sin nombres de hilo.',
      },
      {
        question: '¿Por qué no hay resultado?',
        answer:
          'Si el formateador no conoce una sintaxis o cambiaría algo más que espacios, saltos de línea y mayúsculas de las palabras clave, verás un error en lugar de SQL dañado. Las etiquetas de un mapper, como <if> y <foreach>, no se evalúan.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} ${PRIVACY['es-ES'].saved} ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
