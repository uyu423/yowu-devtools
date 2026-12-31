import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const PROPERTIES = `# HTTP
server.port=8080
app.hosts[0]=a.example.com
app.hosts[1]=b.example.com
app.code=0123
app.paths[/api]=on`;
const YAML = `server:
  # HTTP
  port: 8080
app:
  hosts:
    - a.example.com
    - b.example.com
  code: "0123"
  paths:
    "[/api]": "on"`;
const LOOSE_YAML = `code: 0123
enabled: yes
time: 12:30:45
name: "0123"`;
const READ = `code=83
enabled=true
time=45045
name=0123`;

export const propertiesYamlHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Converts .properties files to YAML and YAML to .properties for Spring Boot. Names, lists, map keys in brackets and several documents in one file follow the rules of Spring Boot, and comments stay with their key.',
    steps: [
      'Choose “Properties → YAML” or “YAML → Properties”.',
      'Paste your text or open a file of up to 2 MB.',
      'Read the notes under “Check these lines”: they name every value or key that could mean something else.',
      'Copy or download the result. “Swap input and result” converts it back.',
    ],
    examples: [
      {
        title: 'Convert application.properties to YAML',
        text: 'Without quotes, Spring Boot would read 0123 as 83 and on as true.',
        values: [
          ['Properties input', PROPERTIES],
          ['YAML output', YAML],
        ],
      },
      {
        title: 'See how Spring Boot reads YAML',
        text: 'Only the text in quotes stays as it is.',
        values: [
          ['YAML input', LOOSE_YAML],
          ['Properties output', READ],
        ],
      },
    ],
    questions: [
      {
        question: 'Why does my value change on the way to properties?',
        answer:
          'Spring Boot reads YAML by the rules of version 1.1. There, 0123 is an octal number, yes and on are true, and 12:30:45 is a number to the base of 60. The result shows what your program gets. Put quotes around the value in YAML to keep the text.',
      },
      {
        question: 'What gets lost in the conversion?',
        answer:
          'Blank lines and the style of quotes. Anchors and aliases become copies of their data. Properties have no empty lists or maps, so both become an empty value, as in Spring Boot. Each of these data changes is listed as a warning.',
      },
      {
        question: 'Why is a list written with keys such as "[0]"?',
        answer:
          'That happens if indexes are missing or if the same name also has other keys. A YAML list would change the names, so they are kept as they are.',
      },
      {
        question: 'When do I need “Write \\uXXXX”?',
        answer:
          'Leave it on for Spring Boot. It reads .properties files as ISO-8859-1 by default, so letters such as é or 한 in a UTF-8 file reach your program as other letters. Turn it off only if your program reads the file as UTF-8. YAML files are always UTF-8. Comments stay readable, because Spring Boot skips them.',
      },
      {
        question: 'How was the conversion checked?',
        answer:
          'It was compared against real Spring Boot 4.2.1 by reading about 13,000 files before and after conversion. The results matched except for YAML that Spring rejects and for Korean .properties input, which shows a warning.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} ${PRIVACY['en-US'].saved} ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      'Spring Boot용 .properties 파일과 YAML을 서로 변환합니다. 키 이름, 목록, 대괄호로 쓴 맵 키, 한 파일에 든 여러 문서를 Spring Boot의 규칙대로 처리하고 주석은 해당 키에 붙여 둡니다.',
    steps: [
      '‘Properties → YAML’이나 ‘YAML → Properties’를 고릅니다.',
      '텍스트를 붙여넣거나 2MB 이하의 파일을 엽니다.',
      '‘확인이 필요한 줄’의 안내를 읽습니다. 의미가 달라질 수 있는 값과 키가 나옵니다.',
      '결과를 복사하거나 다운로드합니다. ‘입력과 결과 바꾸기’를 누르면 반대로 변환합니다.',
    ],
    examples: [
      {
        title: 'application.properties를 YAML로 변환',
        text: '따옴표가 없으면 Spring Boot는 0123을 83으로, on을 true로 읽습니다.',
        values: [
          ['Properties 입력', PROPERTIES],
          ['YAML 출력', YAML],
        ],
      },
      {
        title: 'Spring Boot가 YAML을 읽는 방식 확인',
        text: '따옴표로 감싼 값만 그대로 남습니다.',
        values: [
          ['YAML 입력', LOOSE_YAML],
          ['Properties 출력', READ],
        ],
      },
    ],
    questions: [
      {
        question: 'properties로 바꾸면 왜 값이 달라지나요?',
        answer:
          'Spring Boot는 YAML 1.1 규칙으로 값을 읽습니다. 이 규칙에서 0123은 8진수이고 yes와 on은 true이며 12:30:45는 60진수입니다. 결과에는 프로그램이 실제로 받는 값이 나옵니다. 문자열로 두려면 YAML에서 따옴표로 감싸세요.',
      },
      {
        question: '변환하면 사라지는 내용이 있나요?',
        answer:
          '빈 줄과 따옴표 모양은 남지 않습니다. 앵커와 별칭은 데이터의 복사본으로 바뀝니다. properties에는 빈 목록과 빈 맵이 없어서 Spring Boot가 읽는 것처럼 둘 다 빈 값이 됩니다. 이렇게 데이터가 바뀌는 곳은 모두 경고로 보여 줍니다.',
      },
      {
        question: '목록이 왜 "[0]" 같은 키로 나오나요?',
        answer:
          '중간 번호가 빠졌거나 같은 이름 아래에 다른 키가 섞여 있는 경우입니다. YAML 목록으로 쓰면 이름이 달라지므로 원래 이름을 유지합니다.',
      },
      {
        question: '‘\\uXXXX로 쓰기’는 언제 쓰나요?',
        answer:
          'Spring Boot에서 쓸 파일이라면 켜 두세요. Spring Boot는 .properties 파일을 기본으로 ISO-8859-1로 읽어서 UTF-8로 저장한 한글이 깨집니다. 프로그램이 파일을 UTF-8로 읽을 때만 끄세요. YAML 파일은 항상 UTF-8입니다. 주석은 Spring Boot가 읽지 않으므로 한글 그대로 둡니다.',
      },
      {
        question: '변환은 어떻게 확인했나요?',
        answer:
          '실제 Spring Boot 4.2.1로 약 13,000개 파일을 변환 전후에 읽어 비교했습니다. Spring이 거부하는 YAML과, 경고가 표시되는 한글 .properties 입력을 빼고는 결과가 일치했습니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} ${PRIVACY['ko-KR'].saved} ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'Spring Boot用の.propertiesファイルとYAMLを相互に変換します。キー名、リスト、角括弧のマップキー、1ファイル内の複数文書をSpring Bootの規則で処理し、コメントは元のキーに付けたまま残します。',
    steps: [
      '「Properties → YAML」か「YAML → Properties」を選びます。',
      'テキストを貼り付けるか、2MBまでのファイルを開きます。',
      '「確認が必要な行」を読みます。意味が変わりうる値とキーが表示されます。',
      '結果をコピーまたはダウンロードします。「入力と結果を入れ替え」で逆に変換できます。',
    ],
    examples: [
      {
        title: 'application.propertiesをYAMLに変換する',
        text: '引用符がないと、Spring Bootは0123を83、onをtrueと読みます。',
        values: [
          ['Properties入力', PROPERTIES],
          ['YAML出力', YAML],
        ],
      },
      {
        title: 'Spring BootがYAMLをどう読むか確かめる',
        text: '引用符で囲んだ値だけがそのまま残ります。',
        values: [
          ['YAML入力', LOOSE_YAML],
          ['Properties出力', READ],
        ],
      },
    ],
    questions: [
      {
        question: 'propertiesにすると値が変わるのはなぜですか？',
        answer:
          'Spring BootはYAML 1.1の規則で値を読みます。0123は8進数、yesとonはtrue、12:30:45は60進数です。結果にはプログラムが受け取る値が出ます。文字列のままにするには、YAMLで引用符を付けてください。',
      },
      {
        question: '変換で失われるものはありますか？',
        answer:
          '空行と引用符の種類は残りません。アンカーとエイリアスはデータのコピーになります。propertiesには空のリストもマップもないため、Spring Bootが読むのと同じく空の値になります。データが変わる箇所はすべて警告に出ます。',
      },
      {
        question: 'リストが"[0]"のようなキーになるのはなぜですか？',
        answer:
          '番号が抜けているか、同じ名前の下に別のキーがある場合です。YAMLのリストにすると名前が変わるため、元の名前を保ちます。',
      },
      {
        question: '「\\uXXXXで書く」はいつ使いますか？',
        answer:
          'Spring Bootで使うならオンのままにします。.propertiesファイルは既定でISO-8859-1として読まれ、UTF-8の日本語は文字化けします。プログラムがUTF-8で読む場合だけオフにしてください。YAMLは常にUTF-8です。コメントは読まれないため、そのまま残します。',
      },
      {
        question: '変換はどう確認しましたか？',
        answer:
          '実際のSpring Boot 4.2.1で約13,000個のファイルを変換の前後に読み込んで比較しました。Springが拒否するYAMLと、警告が表示される韓国語の.properties入力を除いて、結果は一致しました。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}${PRIVACY['ja-JP'].saved}${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '在Spring Boot的.properties文件与YAML之间互相转换。键名、列表、方括号中的映射键以及一个文件中的多个文档都按Spring Boot的规则处理，注释也会跟随原来的键。',
    steps: [
      '选择“Properties → YAML”或“YAML → Properties”。',
      '粘贴文本，或打开不超过2MB的文件。',
      '查看“需要检查的行”，其中列出含义可能改变的值和键。',
      '复制或下载结果。点击“交换输入和结果”可以反向转换。',
    ],
    examples: [
      {
        title: '把application.properties转换为YAML',
        text: '如果没有引号，Spring Boot会把0123读作83，把on读作true。',
        values: [
          ['Properties输入', PROPERTIES],
          ['YAML输出', YAML],
        ],
      },
      {
        title: '查看Spring Boot如何读取YAML',
        text: '只有加了引号的值保持不变。',
        values: [
          ['YAML输入', LOOSE_YAML],
          ['Properties输出', READ],
        ],
      },
    ],
    questions: [
      {
        question: '转换为properties后，值为什么变了？',
        answer:
          'Spring Boot按YAML 1.1的规则读取值：0123是八进制数，yes和on是true，12:30:45是六十进制数。结果显示的是程序实际得到的值。如需保留文本，请在YAML中加引号。',
      },
      {
        question: '转换会丢失什么？',
        answer:
          '空行和引号的样式不会保留。锚点和别名会变成数据的副本。properties没有空列表和空映射，两者都变成空值，与Spring Boot的读取结果一致。凡是数据有变化的地方都会列为警告。',
      },
      {
        question: '列表为什么写成"[0]"这样的键？',
        answer:
          '这是因为索引不连续，或者同一名称下还有其他键。写成YAML列表会改变名称，所以保留原来的名称。',
      },
      {
        question: '什么时候需要“写成\\uXXXX”？',
        answer:
          '用于Spring Boot时请保持开启。它默认按ISO-8859-1读取.properties文件，UTF-8文件中的中文会变成乱码。只有当程序按UTF-8读取该文件时才关闭。YAML文件始终是UTF-8。Spring Boot不读取注释，所以注释保持原样。',
      },
      {
        question: '转换是如何验证的？',
        answer:
          '用真实的Spring Boot 4.2.1读取转换前后的约13,000个文件并进行了比较。除Spring拒绝的YAML和会显示警告的韩文.properties输入外，结果一致。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}${PRIVACY['zh-CN'].saved}${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Convierte archivos .properties a YAML y YAML a .properties para Spring Boot. Los nombres, las listas, las claves de mapa entre corchetes y los archivos con varios documentos siguen las reglas de Spring Boot, y los comentarios se quedan con su clave.',
    steps: [
      'Elige «Properties → YAML» o «YAML → Properties».',
      'Pega tu texto o abre un archivo de hasta 2 MB.',
      'Lee los avisos de «Revisa estas líneas»: nombran cada valor o clave que podría significar otra cosa.',
      'Copia o descarga el resultado. «Intercambiar entrada y resultado» lo convierte de vuelta.',
    ],
    examples: [
      {
        title: 'Convertir application.properties a YAML',
        text: 'Sin comillas, Spring Boot leería 0123 como 83 y on como true.',
        values: [
          ['Entrada Properties', PROPERTIES],
          ['Salida YAML', YAML],
        ],
      },
      {
        title: 'Ver cómo lee YAML Spring Boot',
        text: 'Solo el texto entre comillas queda igual.',
        values: [
          ['Entrada YAML', LOOSE_YAML],
          ['Salida Properties', READ],
        ],
      },
    ],
    questions: [
      {
        question: '¿Por qué cambia mi valor al pasar a properties?',
        answer:
          'Spring Boot lee YAML con las reglas de la versión 1.1. En ella, 0123 es un número octal, yes y on son true, y 12:30:45 es un número en base 60. El resultado muestra lo que recibe tu programa. Pon comillas al valor en YAML para conservar el texto.',
      },
      {
        question: '¿Qué se pierde en la conversión?',
        answer:
          'Las líneas en blanco y el tipo de comillas. Las anclas y los alias pasan a ser copias de sus datos. En properties no hay listas ni mapas vacíos: ambos quedan como valor vacío, igual que los lee Spring Boot. Cada uno de estos cambios en los datos aparece como aviso.',
      },
      {
        question: '¿Por qué una lista aparece con claves como "[0]"?',
        answer:
          'Ocurre si faltan índices o si el mismo nombre tiene también otras claves. Una lista YAML cambiaría los nombres, así que se conservan tal cual.',
      },
      {
        question: '¿Cuándo necesito «Escribir \\uXXXX»?',
        answer:
          'Déjalo activado para Spring Boot. Lee los archivos .properties como ISO-8859-1 por defecto, así que letras como ñ o é de un archivo UTF-8 llegan cambiadas a tu programa. Desactívalo solo si tu programa lee el archivo como UTF-8. Los archivos YAML son siempre UTF-8. Los comentarios quedan legibles porque Spring Boot los omite.',
      },
      {
        question: '¿Cómo se comprobó la conversión?',
        answer:
          'Se comparó con Spring Boot 4.2.1 real, leyendo unos 13.000 archivos antes y después de convertirlos. Los resultados coincidieron, salvo en el YAML que Spring rechaza y en la entrada .properties en coreano, que muestra un aviso.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} ${PRIVACY['es-ES'].saved} ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
