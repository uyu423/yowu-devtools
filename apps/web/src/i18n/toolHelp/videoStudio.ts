import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const LENGTH = '1:00.00';
const KEPT = '0:10.00 – 0:50.00';
const REMOVED = '0:20.00 – 0:25.00';
const RESULT = '0:35.00';

export const videoStudioHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Trims, cuts, crops, resizes and converts a video in your browser and saves it as MP4 or WebM. It can also save a single frame as an image. Files may have up to 500 MB.',
    steps: [
      'Open a video, for example MP4, WebM or MOV. Your browser has to be able to play it.',
      'Turn on the steps you need: “Trim”, “Remove Segments”, “Crop” and “Resize”.',
      'Choose format and quality, press “Run & Export” and keep the tab open until the file is saved. “Extract Thumbnail” saves a frame as PNG, JPEG or WebP.',
    ],
    examples: [
      {
        title: 'Shorten a video and remove a part',
        text: 'Both times count from the start of the original video. The new video is 40 seconds minus 5 seconds long. A removed segment outside the trimmed part would change nothing.',
        values: [
          ['Original Duration', LENGTH],
          ['Trim', KEPT],
          ['Segments to Remove', REMOVED],
          ['Output Duration', RESULT],
        ],
      },
    ],
    questions: [
      {
        question: 'Why does the export take so long?',
        answer:
          'Your own device converts the video inside the browser, which is much slower than an installed video program. Long or high-resolution videos can take many minutes. “Trim”, a smaller size and the preset “Fast” save time. Before the first export the browser also has to load the video engine.',
      },
      {
        question: 'Why does my video not open?',
        answer:
          'The file type alone is not enough: your browser also has to support the codec inside. This is often the problem with MKV, AVI and some MOV files. Try another browser, or convert the file with an installed program first.',
      },
      {
        question: 'Does the video lose quality?',
        answer:
          'A little, because every export encodes the video again, even if you only trim it. “High Quality” keeps more detail but takes longer and creates a larger file. So work from the original instead of exporting the same video several times.',
      },
      {
        question: 'MP4 or WebM?',
        answer:
          'MP4 with H.264 plays on almost every device and is the safe choice for sharing. WebM is meant for the web; this tool encodes it with VP8, not with the newer VP9. In MP4 files, width and height are always even numbers, so an odd size changes by one pixel.',
      },
      {
        question: 'What happens to my video?',
        answer: `${PRIVACY['en-US'].input} The video itself is not saved here and is gone when you close the page. Only the settings are kept, and a link made with “Share State” contains only settings, not the video. ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '브라우저에서 비디오의 앞뒤를 자르고, 중간 구간을 지우고, 화면을 자르고, 크기를 바꿔 MP4나 WebM으로 저장합니다. 한 장면을 이미지로 저장할 수도 있습니다. 파일은 500MB까지 열 수 있습니다.',
    steps: [
      'MP4, WebM, MOV 같은 비디오를 엽니다. 브라우저에서 재생할 수 있는 파일이어야 합니다.',
      '필요한 단계를 켭니다. ‘트림’, ‘구간 제거’, ‘자르기’, ‘크기 조정’을 쓸 수 있습니다.',
      '형식과 품질을 고르고 ‘실행 및 내보내기’를 누른 뒤 파일이 저장될 때까지 탭을 열어 두세요. ‘썸네일 추출’은 한 장면을 PNG, JPEG, WebP로 저장합니다.',
    ],
    examples: [
      {
        title: '비디오를 줄이고 중간 구간 지우기',
        text: '두 시간 모두 원본 비디오의 시작부터 셉니다. 새 비디오의 길이는 40초에서 5초를 뺀 값입니다. 트림으로 남긴 부분 밖에 있는 구간은 제거해도 길이가 달라지지 않습니다.',
        values: [
          ['원본 시간', LENGTH],
          ['트림', KEPT],
          ['제거할 구간', REMOVED],
          ['출력 시간', RESULT],
        ],
      },
    ],
    questions: [
      {
        question: '내보내기가 왜 오래 걸리나요?',
        answer:
          '사용 중인 기기가 브라우저 안에서 비디오를 변환하기 때문에 설치형 프로그램보다 훨씬 느립니다. 길거나 해상도가 높은 비디오는 몇 분 넘게 걸릴 수 있습니다. ‘트림’으로 길이를 줄이거나 크기를 줄이거나 품질 프리셋을 ‘빠름’으로 바꾸면 시간이 줄어듭니다. 처음 내보낼 때는 비디오 처리 엔진도 내려받습니다.',
      },
      {
        question: '비디오가 왜 열리지 않나요?',
        answer:
          '파일 형식뿐 아니라 그 안의 코덱도 브라우저가 지원해야 합니다. MKV, AVI와 일부 MOV 파일에서 자주 생기는 문제입니다. 다른 브라우저로 열어 보거나 설치형 프로그램으로 먼저 변환하세요.',
      },
      {
        question: '화질이 떨어지나요?',
        answer:
          '조금 떨어집니다. 길이만 줄여도 내보낼 때마다 비디오를 다시 인코딩하기 때문입니다. ‘고품질’을 고르면 화질이 더 잘 유지되지만 시간이 더 걸리고 파일이 커집니다. 같은 비디오를 여러 번 내보내지 말고 원본으로 작업하세요.',
      },
      {
        question: 'MP4와 WebM 중 무엇을 골라야 하나요?',
        answer:
          'H.264를 쓰는 MP4는 거의 모든 기기에서 재생되므로 공유할 때 안전합니다. WebM은 웹용 형식이고, 이 도구는 더 나중에 나온 VP9가 아니라 VP8로 인코딩합니다. MP4는 너비와 높이가 항상 짝수여서 홀수 크기는 1픽셀 달라집니다.',
      },
      {
        question: '비디오는 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} 비디오는 저장되지 않으며 페이지를 닫으면 사라집니다. 설정만 이 브라우저에 남고, ‘상태 공유’로 만든 링크에도 비디오 없이 설정만 들어 있습니다. ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      'ブラウザで動画の前後を切り、途中の区間を削除し、画面の切り抜きやサイズ変更をして、MP4かWebMで保存します。1フレームを画像として保存することもできます。ファイルは500MBまでです。',
    steps: [
      'MP4、WebM、MOVなどの動画を開きます。ブラウザで再生できるファイルである必要があります。',
      '必要なステップをオンにします。「トリミング」「セグメント削除」「切り抜き」「サイズ変更」があります。',
      '形式と品質を選んで「実行＆エクスポート」を押し、保存されるまでタブを開いたままにします。「サムネイル抽出」は1フレームをPNG、JPEG、WebPで保存します。',
    ],
    examples: [
      {
        title: '動画を短くして途中を削除する',
        text: 'どちらの時間も元の動画の先頭から数えます。新しい動画の長さは40秒から5秒を引いたものです。トリミングで残した部分の外にある区間を削除しても、長さは変わりません。',
        values: [
          ['元の時間', LENGTH],
          ['トリミング', KEPT],
          ['削除するセグメント', REMOVED],
          ['出力時間', RESULT],
        ],
      },
    ],
    questions: [
      {
        question: 'エクスポートに時間がかかるのはなぜですか？',
        answer:
          'お使いの端末がブラウザの中で動画を変換するため、インストール型のソフトよりかなり遅くなります。長い動画や高解像度の動画では何分もかかることがあります。「トリミング」で短くする、サイズを小さくする、プリセットを「高速」にすると早くなります。最初のエクスポートの前には動画処理エンジンも読み込みます。',
      },
      {
        question: '動画が開けないのはなぜですか？',
        answer:
          'ファイル形式だけでなく、中のコーデックにもブラウザが対応している必要があります。MKV、AVI、一部のMOVでよく起こります。別のブラウザで試すか、先にインストール型のソフトで変換してください。',
      },
      {
        question: '画質は落ちますか？',
        answer:
          '少し落ちます。長さを変えるだけでも、エクスポートのたびに動画を再エンコードするためです。「高品質」は細部がよく残りますが、時間がかかりファイルも大きくなります。同じ動画を何度も書き出さず、元の動画から作業してください。',
      },
      {
        question: 'MP4とWebMのどちらがよいですか？',
        answer:
          'H.264のMP4はほとんどの端末で再生できるので、共有するときに安心です。WebMはWeb向けの形式で、このツールでは新しいVP9ではなくVP8でエンコードします。MP4では幅と高さが必ず偶数になるため、奇数のサイズは1ピクセル変わります。',
      },
      {
        question: '動画はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}動画そのものは保存されず、ページを閉じると消えます。このブラウザに残るのは設定だけで、「状態を共有」で作ったリンクにも動画は含まれず、設定だけが入ります。${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '在浏览器中截取视频、删除中间片段、裁剪画面、调整大小，并保存为MP4或WebM。也可以把某一帧保存为图片。文件最大500MB。',
    steps: [
      '打开视频，例如MP4、WebM或MOV。您的浏览器必须能够播放它。',
      '打开需要的步骤：“修剪”“删除片段”“裁剪”“调整大小”。',
      '选择格式和质量，点击“运行并导出”，在文件保存之前请保持标签页打开。“提取缩略图”可将一帧保存为PNG、JPEG或WebP。',
    ],
    examples: [
      {
        title: '缩短视频并删除一段',
        text: '两个时间都从原视频的开头算起。新视频的长度是40秒减去5秒。如果删除的片段在修剪保留的部分之外，长度不会改变。',
        values: [
          ['原始时长', LENGTH],
          ['修剪', KEPT],
          ['要移除的片段', REMOVED],
          ['输出时长', RESULT],
        ],
      },
    ],
    questions: [
      {
        question: '为什么导出这么慢？',
        answer:
          '视频由您自己的设备在浏览器中转换，比安装的视频软件慢得多。较长或高分辨率的视频可能需要好几分钟。使用“修剪”、缩小尺寸或选择预设“快速”可以节省时间。首次导出前，浏览器还需要加载视频处理引擎。',
      },
      {
        question: '为什么视频打不开？',
        answer:
          '仅有文件类型还不够，浏览器还必须支持其中的编解码器。MKV、AVI和部分MOV文件常有这个问题。请换一个浏览器，或先用安装的软件转换。',
      },
      {
        question: '画质会下降吗？',
        answer:
          '会略有下降，因为每次导出都会重新编码，即使只是截取长度。“高质量”能保留更多细节，但耗时更长，文件也更大。请始终用原视频处理，不要反复导出同一个视频。',
      },
      {
        question: 'MP4还是WebM？',
        answer:
          '采用H.264的MP4几乎能在所有设备上播放，适合分享。WebM是面向网页的格式，本工具用VP8编码，而不是较新的VP9。MP4的宽度和高度始终是偶数，因此奇数尺寸会相差一个像素。',
      },
      {
        question: '我的视频会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}视频本身不会被保存，关闭页面后就会消失。此浏览器中只保留设置，用“分享状态”生成的链接也只包含设置，不包含视频。${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Acorta, corta, recorta, redimensiona y convierte un vídeo en tu navegador y lo guarda como MP4 o WebM. También puede guardar un fotograma como imagen. Admite archivos de hasta 500 MB.',
    steps: [
      'Abre un vídeo, por ejemplo MP4, WebM o MOV. Tu navegador tiene que poder reproducirlo.',
      'Activa los pasos que necesites: «Recortar tiempo», «Eliminar segmentos», «Recortar área» y «Redimensionar».',
      'Elige el formato y la calidad, pulsa «Ejecutar y exportar» y mantén la pestaña abierta hasta que se guarde el archivo. «Extraer miniatura» guarda un fotograma como PNG, JPEG o WebP.',
    ],
    examples: [
      {
        title: 'Acortar un vídeo y quitar una parte',
        text: 'Los dos tiempos se cuentan desde el inicio del vídeo original. El vídeo nuevo dura 40 segundos menos 5. Un segmento eliminado fuera de la parte que conservas no cambiaría nada.',
        values: [
          ['Duración original', LENGTH],
          ['Recortar tiempo', KEPT],
          ['Segmentos a eliminar', REMOVED],
          ['Duración de salida', RESULT],
        ],
      },
    ],
    questions: [
      {
        question: '¿Por qué tarda tanto la exportación?',
        answer:
          'Tu propio dispositivo convierte el vídeo dentro del navegador, y eso es mucho más lento que un programa instalado. Los vídeos largos o de alta resolución pueden tardar muchos minutos. «Recortar tiempo», un tamaño menor y el preset «Rápido» ahorran tiempo. Antes de la primera exportación, el navegador también tiene que cargar el motor de vídeo.',
      },
      {
        question: '¿Por qué no se abre mi vídeo?',
        answer:
          'El tipo de archivo no basta: tu navegador también debe admitir el códec que contiene. Suele ser el problema con MKV, AVI y algunos MOV. Prueba otro navegador o convierte antes el archivo con un programa instalado.',
      },
      {
        question: '¿El vídeo pierde calidad?',
        answer:
          'Un poco, porque cada exportación codifica el vídeo de nuevo, aunque solo lo acortes. «Alta calidad» conserva más detalle, pero tarda más y crea un archivo mayor. Por eso conviene partir del original y no exportar el mismo vídeo varias veces.',
      },
      {
        question: '¿MP4 o WebM?',
        answer:
          'MP4 con H.264 se reproduce en casi todos los dispositivos y es la opción segura para compartir. WebM está pensado para la web; esta herramienta lo codifica con VP8, no con el más reciente VP9. En los archivos MP4, el ancho y el alto son siempre números pares, así que un tamaño impar cambia en un píxel.',
      },
      {
        question: '¿Qué pasa con mi vídeo?',
        answer: `${PRIVACY['es-ES'].input} El vídeo no se guarda y desaparece al cerrar la página. En este navegador solo quedan los ajustes, y un enlace creado con «Compartir estado» contiene solo ajustes, no el vídeo. ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
