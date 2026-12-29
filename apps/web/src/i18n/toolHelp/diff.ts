import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const LEFT = `host=localhost
port=8080
debug=true
`;
const RIGHT = `host=localhost
port=9090
debug=true
`;
const PATCH = `--- a/text.txt
+++ b/text.txt
@@ -1,3 +1,3 @@
 host=localhost
-port=8080
+port=9090
 debug=true
`;

export const diffHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Compares two texts and marks what was added and removed. The result can be saved as a unified diff, the format that git and patch use.',
    steps: [
      'Paste the old text under “Original” and the new one under “Modified”, or open .txt files of up to 50 MB.',
      'Choose a view: “Hunk View” shows only the changed lines with some lines around them, “Split View” shows both texts side by side and “Unified View” shows them as one text.',
      'If needed, turn on “Ignore Whitespace” or “Ignore Case”. “Download Unified” saves the changes as a file.',
    ],
    examples: [
      {
        title: 'Find a changed setting',
        text: 'Removed lines start with - and added lines with +. The other lines are there so that you can find the place.',
        values: [
          ['Original', LEFT],
          ['Modified', RIGHT],
          ['Diff Result', PATCH],
        ],
      },
    ],
    questions: [
      {
        question: 'What does “Ignore Whitespace” leave out?',
        answer:
          'Spaces and tabs within a line, also when they are missing on one side, so a = 1 equals a=1. Line breaks still count: an added empty line is a difference.',
      },
      {
        question: 'Can I apply the downloaded file as a patch?',
        answer:
          'Yes, with git apply or patch. The file is made for text.txt, so replace that name in the first two lines with the name of your file. Turn off both ignore options first, because differences they skip are not in the patch.',
      },
      {
        question: 'Why are two equal JSON files shown as different?',
        answer:
          'The texts are compared line by line, and the tool does not know what they mean. Another order of keys or another indentation is a difference. Format both files in the same way before, for example with the JSON tool and sorted keys.',
      },
      {
        question: 'Can I compare Word or PDF files?',
        answer:
          'No, only plain text. Copy the text out of the document and paste it. Formatting such as bold or font size is not compared.',
      },
      {
        question: 'What happens to my input?',
        answer: `${PRIVACY['en-US'].input} ${PRIVACY['en-US'].saved} ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '두 텍스트를 비교해 추가된 부분과 삭제된 부분을 표시합니다. 결과는 git과 patch가 쓰는 unified diff 형식으로 저장할 수 있습니다.',
    steps: [
      '‘Original’에 이전 텍스트를, ‘Modified’에 새 텍스트를 붙여넣거나 50MB 이하의 .txt 파일을 엽니다.',
      '보기 방식을 선택합니다. ‘Hunk View’는 바뀐 줄과 그 주변만, ‘Split View’는 두 텍스트를 나란히, ‘Unified View’는 하나로 합쳐 보여 줍니다.',
      '필요하면 ‘공백 무시’나 ‘대소문자 무시’를 켭니다. ‘Unified 다운로드’를 누르면 변경 내용이 파일로 저장됩니다.',
    ],
    examples: [
      {
        title: '바뀐 설정 찾기',
        text: '삭제된 줄은 -로, 추가된 줄은 +로 시작합니다. 나머지 줄은 위치를 알려 주는 주변 내용입니다.',
        values: [
          ['Original', LEFT],
          ['Modified', RIGHT],
          ['Diff 결과', PATCH],
        ],
      },
    ],
    questions: [
      {
        question: '공백을 무시하면 무엇이 빠지나요?',
        answer:
          '‘공백 무시’를 켜면 줄 안의 공백과 탭을 비교하지 않습니다. 한쪽에만 공백이 있어도 같다고 보므로 a = 1과 a=1은 같습니다. 줄바꿈은 계속 비교하기 때문에 빈 줄이 추가되면 차이로 표시됩니다.',
      },
      {
        question: '다운로드한 파일을 패치로 적용할 수 있나요?',
        answer:
          'git apply나 patch로 적용할 수 있습니다. 파일 이름이 text.txt로 되어 있으니 처음 두 줄의 이름을 실제 파일 이름으로 바꾸세요. 무시 옵션이 켜져 있으면 무시한 차이가 패치에 들어가지 않으므로 둘 다 끄고 다운로드하세요.',
      },
      {
        question: '내용이 같은 JSON인데 왜 다르다고 나오나요?',
        answer:
          '이 도구는 내용의 뜻을 해석하지 않고 텍스트를 줄 단위로 비교합니다. 키 순서나 들여쓰기가 다르면 차이로 표시됩니다. JSON 도구에서 키를 정렬하는 등 두 파일을 같은 방식으로 정리한 뒤 비교하세요.',
      },
      {
        question: 'Word나 PDF 파일도 비교할 수 있나요?',
        answer:
          '아니요, 일반 텍스트만 비교합니다. 문서에서 텍스트를 복사해 붙여넣으세요. 굵기나 글자 크기 같은 서식은 비교하지 않습니다.',
      },
      {
        question: '입력한 내용은 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} ${PRIVACY['ko-KR'].saved} ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      '2つのテキストを比較し、追加された部分と削除された部分を示します。結果は、gitやpatchが使うunified diff形式で保存できます。',
    steps: [
      '「Original」に古いテキスト、「Modified」に新しいテキストを貼り付けるか、50MBまでの.txtファイルを開きます。',
      '表示方法を選びます。「Hunk View」は変更された行とその前後だけ、「Split View」は2つを左右に並べて、「Unified View」は1つにまとめて表示します。',
      '必要に応じて「空白を無視」や「大文字小文字を無視」をオンにします。「Unifiedをダウンロード」で変更点をファイルに保存できます。',
    ],
    examples: [
      {
        title: '変更された設定を見つける',
        text: '削除された行は-、追加された行は+で始まります。ほかの行は、場所がわかるように付いている前後の内容です。',
        values: [
          ['Original', LEFT],
          ['Modified', RIGHT],
          ['Diff結果', PATCH],
        ],
      },
    ],
    questions: [
      {
        question: '空白を無視すると何が対象外になりますか？',
        answer:
          '「空白を無視」をオンにすると、行の中のスペースとタブを比較しません。片方にだけあっても同じとみなすため、a = 1とa=1は同じです。改行は比較するので、空行が増えると違いとして表示されます。',
      },
      {
        question: 'ダウンロードしたファイルをパッチとして使えますか？',
        answer:
          'git applyやpatchで適用できます。ファイル名がtext.txtになっているので、最初の2行の名前を実際のファイル名に変えてください。無視した違いはパッチに含まれないため、無視のオプションは両方ともオフにしてからダウンロードします。',
      },
      {
        question: '同じ内容のJSONが違うと表示されるのはなぜですか？',
        answer:
          '意味は解釈せず、テキストを行ごとに比較するためです。キーの順序やインデントが違えば違いになります。JSONツールでキーを並べ替えるなど、2つを同じ形に整えてから比較してください。',
      },
      {
        question: 'WordやPDFのファイルも比較できますか？',
        answer:
          'いいえ、比較できるのはプレーンテキストだけです。文書からテキストをコピーして貼り付けてください。太字や文字サイズなどの書式は比較しません。',
      },
      {
        question: '入力した内容はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}${PRIVACY['ja-JP'].saved}${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '比较两段文本，标出新增和删除的内容。结果可以保存为git和patch使用的unified diff格式。',
    steps: [
      '将旧文本粘贴到“Original”，新文本粘贴到“Modified”，或打开不超过50 MB的.txt文件。',
      '选择视图：“Hunk View”只显示有改动的行及其前后几行，“Split View”左右并排显示，“Unified View”合并为一段显示。',
      '需要时可勾选“忽略空白”或“忽略大小写”。点击“下载Unified”可将改动保存为文件。',
    ],
    examples: [
      {
        title: '找出改动的设置',
        text: '删除的行以-开头，新增的行以+开头。其余的行是上下文，用来确定位置。',
        values: [
          ['Original', LEFT],
          ['Modified', RIGHT],
          ['Diff结果', PATCH],
        ],
      },
    ],
    questions: [
      {
        question: '忽略空白时会忽略什么？',
        answer:
          '勾选“忽略空白”后，不比较行内的空格和制表符，即使只有一边有也算相同，所以a = 1等于a=1。换行仍然会比较：多出一个空行就算不同。',
      },
      {
        question: '下载的文件可以当作补丁使用吗？',
        answer:
          '可以，用git apply或patch应用。文件中的名称是text.txt，请把前两行中的名称改成您的文件名。请先关闭两个忽略选项，因为被忽略的差异不会写入补丁。',
      },
      {
        question: '内容相同的JSON为什么显示不同？',
        answer:
          '本工具逐行比较文本，不理解其含义。键的顺序或缩进不同，都算差异。请先用相同的方式整理两个文件，例如在JSON工具中格式化并对键排序。',
      },
      {
        question: '可以比较Word或PDF文件吗？',
        answer:
          '不可以，只能比较纯文本。请从文档中复制文本再粘贴。不会比较加粗、字号等格式。',
      },
      {
        question: '我输入的内容会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}${PRIVACY['zh-CN'].saved}${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Compara dos textos y marca lo que se ha añadido y lo que se ha eliminado. El resultado se puede guardar como unified diff, el formato que usan git y patch.',
    steps: [
      'Pega el texto antiguo en «Original» y el nuevo en «Modificado», o abre archivos .txt de hasta 50 MB.',
      'Elige una vista: «Vista Hunk» muestra solo las líneas cambiadas y algunas de alrededor, «Vista dividida» muestra los dos textos en paralelo y «Vista unificada» los muestra como uno solo.',
      'Si hace falta, activa «Ignorar espacios» o «Ignorar mayúsculas». «Descargar Unified» guarda los cambios en un archivo.',
    ],
    examples: [
      {
        title: 'Encontrar un ajuste cambiado',
        text: 'Las líneas eliminadas empiezan por - y las añadidas por +. Las demás sirven para localizar el lugar.',
        values: [
          ['Original', LEFT],
          ['Modificado', RIGHT],
          ['Resultado del Diff', PATCH],
        ],
      },
    ],
    questions: [
      {
        question: '¿Qué se omite al ignorar los espacios?',
        answer:
          'Con «Ignorar espacios» no se comparan los espacios ni los tabuladores dentro de una línea, aunque solo estén en un lado: a = 1 es igual a a=1. Los saltos de línea sí cuentan: una línea vacía añadida es una diferencia.',
      },
      {
        question: '¿Puedo aplicar el archivo descargado como parche?',
        answer:
          'Sí, con git apply o patch. El archivo está hecho para text.txt, así que cambia ese nombre en las dos primeras líneas por el de tu archivo. Desactiva antes las dos opciones de ignorar, porque las diferencias omitidas no entran en el parche.',
      },
      {
        question: '¿Por qué dos JSON iguales aparecen como distintos?',
        answer:
          'Los textos se comparan línea a línea, sin interpretar su significado. Otro orden de claves u otra sangría es una diferencia. Da antes el mismo formato a los dos archivos, por ejemplo con la herramienta JSON y las claves ordenadas.',
      },
      {
        question: '¿Puedo comparar archivos de Word o PDF?',
        answer:
          'No, solo texto sin formato. Copia el texto del documento y pégalo. No se compara el formato, como la negrita o el tamaño de letra.',
      },
      {
        question: '¿Qué pasa con lo que introduzco?',
        answer: `${PRIVACY['es-ES'].input} ${PRIVACY['es-ES'].saved} ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
