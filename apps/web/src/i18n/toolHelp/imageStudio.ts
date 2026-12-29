import type { LocaleCode } from '../../lib/constants';
import type { ToolHelp } from '../../lib/toolInfo';
import { PRIVACY } from './privacy';

// The same in every language, checked in toolHelp.test.tsx
const FILE = 'photo.png';
const SIZE = '4000 × 3000 px';
const NEW_SIZE = '1200 × 900 px';
const RESULT = 'photo_edited.jpg';

export const imageStudioHelp: Record<LocaleCode, ToolHelp> = {
  'en-US': {
    about:
      'Crops, rotates, resizes and converts one image at a time. It opens PNG, JPEG, WebP, GIF and BMP files of up to 50 MB and saves PNG, JPEG or WebP.',
    steps: [
      'Drop an image, choose a file or paste one from the clipboard.',
      'Turn on the steps you need: “Crop”, “Rotate / Flip” and “Resize”. They always run in this order.',
      'Choose the format under “Export” and press “Run & Export” to download the image, or “Copy to Clipboard” to copy it as PNG.',
    ],
    examples: [
      {
        title: 'Make a photo smaller for a website',
        text: 'With “Lock aspect ratio” you only enter the width, and the height follows. Without your own “File Name Suffix” the tool adds _edited.',
        values: [
          ['File', FILE],
          ['Size', SIZE],
          ['Size with a width of 1200', NEW_SIZE],
          ['File saved as JPEG', RESULT],
        ],
      },
    ],
    questions: [
      {
        question: 'PNG, JPEG or WebP?',
        answer:
          'PNG loses nothing and suits screenshots, logos and text. JPEG suits photos but has no transparency, so choose PNG or WebP to keep transparent areas. WebP can do both and is usually smaller; you can only save it if your browser can write it.',
      },
      {
        question: 'How do I get a smaller file?',
        answer:
          'Reduce the pixels with “Resize” first, because this has the largest effect on photos. For JPEG and WebP you can then lower “Quality”, which is 85% at the start. PNG ignores this setting, and a photo saved as PNG is often larger than before.',
      },
      {
        question: 'What do Contain, Cover and Stretch do?',
        answer:
          'They matter if the new size has other proportions than the image. “Contain” shows the whole image and leaves transparent edges, “Cover” fills the area and cuts off what does not fit, and “Stretch” distorts the image.',
      },
      {
        question: 'Does the new file keep the EXIF data?',
        answer:
          'No. The image is drawn again, so the camera model, the location and other metadata are not copied. Of an animated GIF only a single frame remains. HEIC and SVG files cannot be opened.',
      },
      {
        question: 'What happens to my image?',
        answer: `${PRIVACY['en-US'].input} The image itself is not saved here and is gone when you close the page. Only the settings are kept, and a link made with “Share State” contains only settings, not the image. ${PRIVACY['en-US'].site}`,
      },
    ],
  },
  'ko-KR': {
    about:
      '이미지를 한 장씩 자르고 회전하고 크기를 바꾸고 다른 형식으로 변환합니다. 50MB 이하의 PNG, JPEG, WebP, GIF, BMP 파일을 열고 PNG, JPEG, WebP로 저장합니다.',
    steps: [
      '이미지를 끌어다 놓거나 파일을 선택하거나 클립보드에서 붙여넣습니다.',
      '필요한 단계를 켭니다. 항상 ‘자르기’, ‘회전 / 뒤집기’, ‘크기 조정’ 순서로 적용됩니다.',
      '‘내보내기’에서 형식을 고르고 ‘실행 및 내보내기’를 누르면 이미지가 다운로드됩니다. ‘클립보드로 복사’를 누르면 PNG로 복사됩니다.',
    ],
    examples: [
      {
        title: '웹사이트에 쓸 사진 줄이기',
        text: '‘종횡비 잠금’을 켜면 너비만 입력해도 높이가 비율에 맞게 바뀝니다. ‘파일명 접미사’를 비워 두면 _edited가 붙습니다.',
        values: [
          ['파일', FILE],
          ['크기', SIZE],
          ['너비를 1200으로 바꾼 크기', NEW_SIZE],
          ['JPEG로 저장한 파일', RESULT],
        ],
      },
    ],
    questions: [
      {
        question: 'PNG, JPEG, WebP 중 무엇을 골라야 하나요?',
        answer:
          'PNG는 화질이 손상되지 않아 스크린샷, 로고, 글자가 있는 이미지에 알맞습니다. JPEG는 사진에 알맞지만 투명한 부분을 저장할 수 없으니 투명도를 유지하려면 PNG나 WebP를 고르세요. WebP는 양쪽에 모두 쓸 수 있고 용량도 대개 더 작습니다. 브라우저가 WebP 저장을 지원해야 고를 수 있습니다.',
      },
      {
        question: '파일 용량은 어떻게 줄이나요?',
        answer:
          '사진은 ‘크기 조정’으로 픽셀 수를 줄이는 방법이 가장 효과가 큽니다. JPEG와 WebP는 ‘품질’도 낮출 수 있으며 기본값은 85%입니다. PNG에는 품질 설정이 적용되지 않고, 사진을 PNG로 저장하면 원래보다 커질 때가 많습니다.',
      },
      {
        question: '맞춤, 채우기, 늘이기는 어떻게 다른가요?',
        answer:
          '새 크기의 비율이 이미지와 다를 때 결과가 달라집니다. ‘맞춤’은 이미지 전체를 보여 주고 남는 부분을 투명하게 둡니다. ‘채우기’는 영역을 가득 채우고 넘치는 부분을 잘라 냅니다. ‘늘이기’는 비율을 무시하므로 이미지가 찌그러집니다.',
      },
      {
        question: 'EXIF 정보도 남나요?',
        answer:
          '남지 않습니다. 이미지를 새로 만들기 때문에 카메라 기종, 촬영 위치 같은 메타데이터는 복사되지 않습니다. 움직이는 GIF는 한 프레임만 남습니다. HEIC와 SVG 파일은 열 수 없습니다.',
      },
      {
        question: '이미지는 어떻게 처리되나요?',
        answer: `${PRIVACY['ko-KR'].input} 이미지는 저장되지 않으며 페이지를 닫으면 사라집니다. 설정만 이 브라우저에 남고, ‘상태 공유’로 만든 링크에도 이미지 없이 설정만 들어 있습니다. ${PRIVACY['ko-KR'].site}`,
      },
    ],
  },
  'ja-JP': {
    about:
      '画像を1枚ずつ切り抜き、回転、サイズ変更、変換します。50MBまでのPNG、JPEG、WebP、GIF、BMPを開き、PNG、JPEG、WebPで保存します。',
    steps: [
      '画像をドロップするか、ファイルを選ぶか、クリップボードから貼り付けます。',
      '必要なステップをオンにします。常に「切り抜き」「回転 / 反転」「サイズ変更」の順に適用されます。',
      '「エクスポート」で形式を選び、「実行＆エクスポート」を押すとダウンロードされます。「クリップボードにコピー」を押すとPNGでコピーされます。',
    ],
    examples: [
      {
        title: 'Webサイト用に写真を小さくする',
        text: '「アスペクト比をロック」をオンにすると、幅を入力するだけで高さも決まります。「ファイル名接尾辞」が空のときは_editedが付きます。',
        values: [
          ['ファイル', FILE],
          ['サイズ', SIZE],
          ['幅を1200にしたサイズ', NEW_SIZE],
          ['JPEGで保存したファイル', RESULT],
        ],
      },
    ],
    questions: [
      {
        question: 'PNG、JPEG、WebPのどれを選べばよいですか？',
        answer:
          'PNGは画質が落ちず、スクリーンショット、ロゴ、文字に向いています。JPEGは写真向きですが透明部分を保存できないので、透明を残すならPNGかWebPを選びます。WebPはどちらにも使え、たいていファイルも小さくなります。ブラウザがWebPの保存に対応している場合だけ選べます。',
      },
      {
        question: 'ファイルを小さくするにはどうしますか？',
        answer:
          '写真では「サイズ変更」でピクセル数を減らすのが最も効果的です。JPEGとWebPでは「品質」も下げられ、初期値は85%です。PNGにはこの設定が適用されず、写真をPNGで保存すると元より大きくなることがよくあります。',
      },
      {
        question: '収める、覆う、引き伸ばすの違いは何ですか？',
        answer:
          '新しいサイズの比率が画像と異なるときに結果が変わります。「収める」は画像全体を表示して余白を透明にし、「覆う」は領域を埋めてはみ出した部分を切り取り、「引き伸ばす」は比率を無視して画像をゆがめます。',
      },
      {
        question: 'EXIF情報は残りますか？',
        answer:
          '残りません。画像を描き直すため、カメラの機種や撮影場所などのメタデータはコピーされません。アニメーションGIFは1フレームだけになります。HEICとSVGのファイルは開けません。',
      },
      {
        question: '画像はどう扱われますか？',
        answer: `${PRIVACY['ja-JP'].input}画像そのものは保存されず、ページを閉じると消えます。このブラウザに残るのは設定だけで、「状態を共有」で作ったリンクにも画像は含まれず、設定だけが入ります。${PRIVACY['ja-JP'].site}`,
      },
    ],
  },
  'zh-CN': {
    about:
      '逐张裁剪、旋转、缩放和转换图片。可以打开50MB以内的PNG、JPEG、WebP、GIF和BMP文件，并保存为PNG、JPEG或WebP。',
    steps: [
      '拖入图片、选择文件，或从剪贴板粘贴。',
      '打开需要的步骤。它们始终按“裁剪”“旋转 / 翻转”“调整大小”的顺序执行。',
      '在“导出”中选择格式，点击“运行并导出”即可下载；点击“复制到剪贴板”会以PNG格式复制。',
    ],
    examples: [
      {
        title: '为网站缩小照片',
        text: '打开“锁定宽高比”后，只需输入宽度，高度会自动变化。如果“文件名后缀”留空，会加上_edited。',
        values: [
          ['文件', FILE],
          ['尺寸', SIZE],
          ['宽度改为1200后的尺寸', NEW_SIZE],
          ['保存为JPEG的文件', RESULT],
        ],
      },
    ],
    questions: [
      {
        question: 'PNG、JPEG和WebP该选哪个？',
        answer:
          'PNG不损失画质，适合截图、徽标和文字。JPEG适合照片，但不支持透明，要保留透明区域请选择PNG或WebP。WebP两者都适用，文件通常也更小，但只有浏览器支持写入WebP时才能选择。',
      },
      {
        question: '怎样减小文件？',
        answer:
          '对照片来说，先用“调整大小”减少像素效果最明显。JPEG和WebP还可以降低“质量”，初始值为85%。PNG不使用此设置，照片保存为PNG后往往比原来更大。',
      },
      {
        question: '适应、填充和拉伸有什么区别？',
        answer:
          '当新尺寸的比例与图片不同时，结果会不一样。“适应”显示整张图片，其余部分保持透明；“填充”铺满区域，并裁掉超出的部分；“拉伸”忽略比例，图片会变形。',
      },
      {
        question: '新文件会保留EXIF信息吗？',
        answer:
          '不会。图片会重新绘制，所以相机型号、拍摄地点等元数据不会被复制。动态GIF只会保留一帧。无法打开HEIC和SVG文件。',
      },
      {
        question: '我的图片会怎样处理？',
        answer: `${PRIVACY['zh-CN'].input}图片本身不会被保存，关闭页面后就会消失。此浏览器中只保留设置，用“分享状态”生成的链接也只包含设置，不包含图片。${PRIVACY['zh-CN'].site}`,
      },
    ],
  },
  'es-ES': {
    about:
      'Recorta, gira, redimensiona y convierte imágenes de una en una. Abre archivos PNG, JPEG, WebP, GIF y BMP de hasta 50 MB y guarda PNG, JPEG o WebP.',
    steps: [
      'Suelta una imagen, elige un archivo o pégala desde el portapapeles.',
      'Activa los pasos que necesites: «Recortar», «Rotar / Voltear» y «Redimensionar». Siempre se aplican en este orden.',
      'Elige el formato en «Exportar» y pulsa «Ejecutar y exportar» para descargar la imagen, o «Copiar al portapapeles» para copiarla como PNG.',
    ],
    examples: [
      {
        title: 'Reducir una foto para un sitio web',
        text: 'Con «Bloquear relación de aspecto» basta con escribir el ancho, y el alto se ajusta. Si «Sufijo del nombre de archivo» está vacío, se añade _edited.',
        values: [
          ['Archivo', FILE],
          ['Tamaño', SIZE],
          ['Tamaño con un ancho de 1200', NEW_SIZE],
          ['Archivo guardado como JPEG', RESULT],
        ],
      },
    ],
    questions: [
      {
        question: '¿PNG, JPEG o WebP?',
        answer:
          'PNG no pierde calidad y va bien para capturas de pantalla, logotipos y texto. JPEG va bien para fotos, pero no tiene transparencia; para conservarla, elige PNG o WebP. WebP sirve para ambos casos y suele ocupar menos; solo se puede guardar si tu navegador sabe escribirlo.',
      },
      {
        question: '¿Cómo consigo un archivo más pequeño?',
        answer:
          'Reduce primero los píxeles con «Redimensionar», que es lo que más efecto tiene en las fotos. En JPEG y WebP puedes bajar después la «Calidad», que al principio es del 85 %. PNG no usa este ajuste, y una foto guardada como PNG suele ocupar más que antes.',
      },
      {
        question: '¿Qué hacen Contener, Cubrir y Estirar?',
        answer:
          'Importan si el tamaño nuevo tiene otras proporciones que la imagen. «Contener» muestra la imagen entera y deja bordes transparentes, «Cubrir» llena el área y corta lo que sobra, y «Estirar» deforma la imagen.',
      },
      {
        question: '¿El archivo nuevo conserva los datos EXIF?',
        answer:
          'No. La imagen se dibuja de nuevo, así que no se copian el modelo de cámara, la ubicación ni otros metadatos. De un GIF animado solo queda un fotograma. Los archivos HEIC y SVG no se pueden abrir.',
      },
      {
        question: '¿Qué pasa con mi imagen?',
        answer: `${PRIVACY['es-ES'].input} La imagen no se guarda y desaparece al cerrar la página. En este navegador solo quedan los ajustes, y un enlace creado con «Compartir estado» contiene solo ajustes, no la imagen. ${PRIVACY['es-ES'].site}`,
      },
    ],
  },
};
