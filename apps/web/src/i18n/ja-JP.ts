// Japanese (ja-JP)
import type { I18nResource } from './en-US';

export const jaJP = {
  common: {
    copy: 'コピー',
    copyItem: '{name}をコピー',
    copyAll: 'すべてコピー',
    clear: 'クリア',
    reset: 'リセット',
    actions: 'アクション',
    error: 'エラー',
    loading: '読み込み中',
    download: 'ダウンロード',
    downloadJson: 'JSONをダウンロード',
    changeFile: 'ファイル変更',
    export: 'エクスポート',
    import: 'インポート',
    save: '保存',
    cancel: 'キャンセル',
    close: '閉じる',
    ok: 'OK',
    resetTool: 'ツールをリセット',
    shareState: '状態を共有',
    input: '入力',
    result: '結果',
    encode: 'Encode',
    decode: 'Decode',
    format: 'フォーマット',
    minify: '圧縮',
    indent: 'インデント',
    spaces2: '2スペース',
    spaces4: '4スペース',
    copiedResult: '結果をコピーしました。',
    copiedToClipboard: 'クリップボードにコピーしました',
    fullscreen: 'フルスクリーン',
    exitFullscreen: 'フルスクリーン解除',
    workerTimeout: '処理が{seconds}秒を超えたため中断しました。入力が大きすぎる可能性があります。',
    workerCrash: 'バックグラウンド処理が予期せず停止しました。もう一度お試しください。',
    moreItems: 'ほか{count}件',
    // File operations
    fileDownloadSuccess: 'ファイルがダウンロードされました',
    fileDownloadFailed: 'ファイルのダウンロードに失敗しました',
    fileTooLarge: 'ファイルが大きすぎます。最大サイズは{size}MBです',
    fileLoadedSuccess: 'ファイル「{name}」が読み込まれました',
    fileReadFailed: 'ファイルの読み込みに失敗しました',
    accepted: '許可された形式',
    allTextFiles: 'すべてのテキストファイル',
    max: '最大',
    chooseFile: 'ファイルを選択',
    fileTypeNotAccepted: '対応していないファイル形式です。許可された形式: {types}',
    allFiles: 'すべてのファイル',
    // Fields
    numberRange: '{min}から{max}までの整数を入力してください。',
    decimalRange: '{min}から{max}までの数値を入力してください。',
    secretKey: {
      show: '鍵を表示',
      hide: '鍵を隠す',
      remember: 'このブラウザに鍵を保存',
      notRemembered:
        '鍵は保存されません。ページを再読み込みするか閉じると消えます。',
      remembered:
        'この設定をオフにするか「ツールをリセット」を押すまで、鍵は暗号化されずにこのブラウザに保存されます。',
      legacyTitle: '保存されていた鍵をブラウザから削除しました',
      legacy:
        '以前のバージョンが鍵を暗号化せずに保存していました。ページを再読み込みするか閉じるまでは引き続き使えます。残しておくには「このブラウザに鍵を保存」をオンにしてください。',
    },
    // Shared controls
    selectPlaceholder: '選択…',
    resizePanels: 'パネルのサイズを変更',
    resizeEditor: 'エディターのサイズを変更',
    dragToResize: 'ドラッグしてサイズを変更',
    dragToResizeOrReset: 'ドラッグしてサイズを変更、ダブルクリックでリセット',
    moveDividerLeft: '仕切りを左へ移動',
    moveDividerRight: '仕切りを右へ移動',
    makeEditorShorter: 'エディターを低くする',
    makeEditorTaller: 'エディターを高くする',
    jsonItems: '{count} 項目',
    jsonKeys: '{count} キー',
    // Share/clipboard
    shareLinkCopied: '共有リンクがコピーされました。',
    unableToCopyShareLink: '共有リンクをコピーできません。',
    sharedSuccessfully: '共有されました。',
    shareMessage:
      '入力内容はブラウザ内で処理され、当サイトのサーバーには送信されません。',
    unableToShare: '共有できません。',
    sharedUrlInvalid: '共有URLが無効です。デフォルト状態に戻します。',
    unableToCopy: 'クリップボードにコピーできません。',
    // Loading parts of the app
    toolLoadFailed: 'ツールを読み込めませんでした。',
    toolLoadFailedHint:
      '接続を確認して、もう一度お試しください。解決しない場合は、ページを再読み込みしてください。',
    languageLoadFailed:
      '言語を読み込めませんでした。接続を確認して、もう一度お試しください。解決しない場合は、作業内容を保存してからページを再読み込みしてください。',
    tryAgain: 'もう一度試す',
    reloadPage: 'ページを再読み込み',
    changeNotSaved:
      '変更をブラウザに保存できませんでした。このページを再読み込みするか閉じるまでは保持されます。',
    inputNotSaved:
      '入力が大きすぎるため、ブラウザには保存されません。再読み込みした後は、もう一度開いてください。',
    storedDataKept:
      '以前に保存したデータを読み取れないため、上書きしませんでした。新しい変更は、このページを再読み込みするか閉じるまで保持されます。再び保存するには、「ローカルストレージ管理」で古いデータを削除してください。',
    openInJsonViewer: 'JSON Viewerで開く',
    // Rows of parameters and headers
    keyValue: {
      key: 'キー',
      value: '値',
      parameter: 'パラメータ',
      header: 'ヘッダー',
      add: '追加',
      remove: '削除',
      empty: '(空)',
      disabled: '無効',
    },
    // Request tools
    request: {
      method: 'メソッド',
      url: 'URL',
      urlMissing: 'リクエストのURLを入力してください。',
      urlInvalid: 'http://またはhttps://で始まる完全なURLを入力してください。',
      stop: '停止',
      response: 'レスポンス',
    },
    undo: '元に戻す',
    // Pipeline/Processing
    enable: '有効',
    processing: '処理中…',
    help: 'ヘルプ',
    details: '詳細',
    mode: 'モード',
    view: '表示',
    moreActions: 'その他の操作',
    editorTabHint: 'エディターから出るには、Escape キー、Tab キーの順に押してください。',
    // Common options for Image/Video Studio
    aspectRatio: {
      free: 'フリー',
      square: '正方形',
      custom: 'カスタム',
    },
    resizeMode: {
      contain: '収める',
      containDesc: '境界内に収める（パディング/レターボックス）',
      cover: '覆う',
      coverDesc: '境界を埋める（端が切れる可能性）',
      stretch: '引き伸ばす',
      stretchDesc: 'アスペクト比を無視',
    },
    quality: {
      low: '低（高速）',
      medium: '中',
      high: '高（最高品質）',
    },
    // Image Studio and Video Studio
    studio: {
      pipeline: 'パイプライン',
      stepsOn: '有効なステップ: {count}',
      resetPipeline: 'パイプライン設定をリセット',
      runExport: '実行＆エクスポート',
      preview: 'プレビュー',
      aspectRatio: 'アスペクト比',
      aspectRatioHelp: '選択範囲の幅と高さの比率を保ちます。',
      ratioWidth: '比率の幅',
      ratioHeight: '比率の高さ',
      width: '幅 (px)',
      height: '高さ (px)',
      selectAll: 'すべて選択',
      cropHint:
        'プレビューで選択範囲をドラッグするか、矢印キーで1ピクセルずつ動かします。Shiftを押すと10ピクセルずつ動きます。',
      moveSelection: '選択範囲を移動',
      corner: {
        nw: '選択範囲の左上の角',
        ne: '選択範囲の右上の角',
        sw: '選択範囲の左下の角',
        se: '選択範囲の右下の角',
      },
      lockAspect: 'アスペクト比をロック',
      resizeMode: 'リサイズモード',
      resizeModeHelp: 'アスペクト比の違いを処理する方法',
      resizePresets: 'よく使うサイズ',
      useOriginal: '元のサイズ ({size})',
      format: '形式',
      suffix: 'ファイル名接尾辞',
      suffixHelp: '元のファイル名に追加するテキスト',
      outputFileName: '出力ファイル名',
    },
    videoQuality: {
      fast: '高速',
      fastDesc: '高速エンコード、大きいファイルサイズ',
      balanced: 'バランス',
      balancedDesc: '速度と品質のバランス',
      highQuality: '高品質',
      highQualityDesc: '最高品質、遅いエンコード',
    },
    imageFormat: {
      png: 'PNG',
      jpeg: 'JPEG',
      webp: 'WebP',
    },
    videoFormat: {
      mp4: 'MP4 (H.264)',
      webm: 'WebM (VP8)',
    },
    // Preset Management
    preset: {
      managePresets: 'プリセット管理',
      privacyNotice:
        'プリセットはブラウザにのみローカル保存されます。サーバーには送信されません。エクスポート/インポートでバックアップや移行ができます。',
      saveCurrentSettings: '現在の設定をプリセットとして保存',
      namePlaceholder: 'プリセット名（例："SNS用 1080p"）',
      descriptionPlaceholder: '説明（任意）',
      nameRequired: 'プリセット名を入力してください',
      savePreset: 'プリセットを保存',
      savedPresets: '保存済みプリセット',
      noPresets:
        'プリセットがまだありません。上で最初のプリセットを保存しましょう！',
      load: '読み込み',
      remove: '削除',
      added: 'プリセットを保存しました',
      loaded: 'プリセットを読み込みました: {name}',
      removed: 'プリセットを削除しました',
      clearedAll: 'すべてのプリセットを削除しました',
      clearQuestion: 'すべてのプリセットを削除しますか？',
      clearWarning: '保存された{count}件のプリセットをすべて削除します。元に戻せません。',
      clearAll: 'すべて削除',
      exportAll: 'すべてのプリセットをファイルにエクスポート',
      importAll: 'ファイルからプリセットをインポート',
      importSuccess: '{count}個のプリセットをインポートしました',
      importFailed: 'プリセットのインポートに失敗しました',
      invalidFormat: 'ファイル形式が正しくありません',
      invalidJson: 'JSONを解析できませんでした',
    },
  },
  shareModal: {
    title: '{toolName}を共有',
    sensitiveWarningTitle: '機密データの警告',
    sensitiveWarningDescription:
      'このツールには機密情報が含まれている可能性があります。信頼できる相手にのみリンクを共有してください。共有されたデータはリンクを持つすべての人に表示されます。',
    includedInShareLink: '共有リンクに含まれるもの:',
    excludedUiOnly: '除外（UI専用）:',
    notShared: '共有されません',
    footerNote:
      '共有リンクがクリップボードにコピーされます。入力内容はリンク自体にのみ含まれ、当サイトのサーバーには送信されません。',
    generateShareLink: '共有リンクを生成',
    copyLink: 'リンクをコピー',
    urlTooLongTitle: '共有リンクが長すぎます',
    urlTooLongDescription:
      '共有リンクが長すぎます（{length}文字、最大{maxLength}文字）。共有可能なリンクを作成するには、入力データを減らしてください。',
    secretsFound: '入力内容にパスワード、鍵、トークン、クッキーが含まれているようです。',
    secretsTitle: '見つかった機密情報',
    secretsDescription:
      '機密情報を除くと、リンクには名前だけが残り、値は空になります。自分の入力内容は変わりません。機密情報を含めると、リンクを受け取った人は誰でも値を読めます。',
    tooLongWithSecrets: '機密情報を含めると、リンクが長くなりすぎます。',
    copyWithoutSecrets: '機密情報を除いてコピー',
    copyWithSecrets: '機密情報を含めてコピー',
    shareWithoutSecrets: '機密情報を除いて共有',
    shareWithSecrets: '機密情報を含めて共有',
    secretKind: {
      header: 'ヘッダー',
      parameter: 'パラメータ',
      path: 'URLのパス',
      cookie: 'クッキー',
      credentials: 'ユーザー名とパスワード',
      body: 'ボディ',
      option: 'cURLオプション',
      key: '鍵',
    },
  },
  pwa: {
    appReadyOffline: 'アプリがオフラインで使用可能になりました',
    youAreOffline: '現在オフラインです',
    newVersionAvailable: '新しいバージョンがあります',
    newVersionDescription:
      '今すぐアップデートするか、次回アプリを開いたときに自動で適用されます。',
    updateNow: '今すぐアップデート',
    updating: 'アップデート中…',
    later: '後で',
    installApp: 'アプリをインストール',
    installAppDescription:
      'クイックアクセスとオフライン使用のために、このアプリをデバイスにインストールしてください。',
    install: 'インストール',
    notNow: '後で',
  },
  sidebar: {
    appName: "Yowu's DevTools",
    goToYowuDev: 'yowu.devへ移動',
    favorites: 'お気に入り',
    recentTools: '最近使用',
    allTools: 'すべてのツール',
    suggestFeature: '機能をリクエスト',
    reportBug: 'バグを報告',
    removeFromFavorites: 'お気に入りから削除',
    addToFavorites: 'お気に入りに追加',
    removeToolFromFavorites: '{tool}をお気に入りから削除',
    addToolToFavorites: '{tool}をお気に入りに追加',
    home: 'ホーム',
    skipToContent: '本文へスキップ',
    theme: 'テーマ',
    toolOrder: 'サイドバーのツールの順序',
    lightMode: 'ライトモード',
    systemMode: 'システムモード',
    darkMode: 'ダークモード',
    language: '言語',
    selectLanguage: '言語を選択',
    settings: '設定',
    storageManager: 'ローカルストレージ管理',
    storageManagerDescription: 'メニューごとの保存データを確認・削除します。',
    storageMenuLabel: 'グループ',
    storageMenuAll: 'すべてのグループ',
    storageMenuUnknown: 'その他',
    storageGroupCommon: '共通設定',
    storageGroupShared: '共有キャッシュ',
    storageGroupTool: 'ツール: {tool}',
    storageGroupLegacy: 'レガシー/その他',
    storageSummary: '{count}件 · {size}',
    storageDeleteKey: 'キーを削除',
    storageDeleteMenu: 'このメニューを削除',
    storageDeleteQuestion: '保存されたデータを削除しますか？',
    storageDeleteKeyConfirm: '「{key}」を削除しますか？元に戻せません。',
    storageDeleteMenuConfirm: '「{menu}」の{count}件をすべて削除しますか？',
    storageNoData: '保存されたローカルストレージがありません。',
    storageEmptyValue: '（空）',
    storageRefresh: '再読み込み',
    // License info
    license: 'ライセンス',
    sourceCode: 'ソース',
    noWarranty: '保証なし',
    // Sort options
    sortAlphabetical: 'アルファベット順',
    sortAdded: '標準の順序',
    sortNewest: '新しい順',
    // Collapse/Expand
    collapseSidebar: 'サイドバーを折りたたむ',
    expandSidebar: 'サイドバーを展開',
    openMenu: 'メニューを開く',
    closeMenu: 'メニューを閉じる',
    // Beta badge
    beta: 'ベータ',
    betaTooltip:
      'この機能は実験的であり、不安定な可能性があります。テストと改善を進めています。',
  },
  commandPalette: {
    navigate: '移動',
    select: '選択',
    close: '閉じる',
  },
  toolSearch: {
    label: 'ツールを検索',
    example: '例: json、ハッシュ、比較',
    found: 'ツールが{count}件見つかりました。Enterで最初のツールを開きます。',
    empty:
      '「{query}」に合うツールがありません。jsonや比較など、別の言葉で検索してください。',
    showAll: 'すべてのツールを表示',
  },
  toolCategory: {
    convert: '変換と整形',
    text: 'テキストと式',
    security: 'セキュリティと生成',
    api: 'APIとHTTP',
    media: '画像と動画',
  },
  // One short line per tool, for the home page and the command palette. About 17
  // characters fit into one line of a card.
  toolSummary: {
    json: 'JSONの整形、検証、閲覧',
    url: 'URL文字列のエンコードとデコード',
    base64: 'Base64のエンコードとデコード',
    time: 'タイムスタンプと日付の変換',
    yaml: 'YAMLとJSONの相互変換',
    diff: '2つのテキストの比較',
    cron: 'Cron式の説明と次の実行時刻',
    hash: 'ハッシュとHMACの計算',
    uuid: 'UUIDとULIDの生成',
    password: 'ランダムなパスワードの生成',
    urlParser: 'URLを構成要素に分解',
    regex: '正規表現の一致と置換のテスト',
    jwtDecoder: 'JWTの内容確認と署名検証',
    jwtEncoder: '署名付きJWTの作成',
    stringLength: '文字数、単語数、バイト数の計算',
    curl: 'cURLコマンドの解析',
    apiTester: 'HTTPリクエストの送信',
    apiDiff: '2つのAPIレスポンスの比較',
    imageStudio: '画像の切り抜き、サイズ変更、変換',
    videoStudio: '動画のトリミング、切り抜き、変換',
    apiBurstTest: 'APIの負荷テスト',
    sql: 'SQL整形とMyBatis・JPAログの復元',
    propertiesYaml: 'Spring Boot設定ファイルの変換',
  },
  homepage: {
    intro:
      '入力内容を当サイトのサーバーに送らず、ブラウザ内で処理する開発者向けツール集です。',
    heroDescription:
      'ローカルでデータを安全に処理したい開発者のためのプライバシー優先ツールボックスです。入力内容はブラウザ内で処理され、当サイトのサーバーには送信されません。オープンソースで監査可能、JSONビューア、APIテスター、cURLパーサー、正規表現テスター、ハッシュジェネレーターなど20以上のツールを提供。高速、安全、信頼性が高い。',
    whyItExists: 'なぜ作ったのか',
    privacyFirst: 'プライバシー優先',
    privacyFirstDescription:
      '入力内容はブラウザ内で処理され、収集されません。開かれたツールなどの集計された利用統計にGoogle Analytics、広告にGoogle AdSenseを使用しています。',
    fastEfficient: '高速で効率的',
    fastEfficientDescription:
      'クイックナビゲーション用のCommand Palette、ファイルのドラッグ＆ドロップサポート、大規模データセットをブラウザがフリーズせずに処理するWeb Workers。',
    installablePwa: 'インストール可能なPWA',
    installablePwaDescription:
      'オフラインで動作し、スタンドアロンアプリとしてインストールでき、新しいバージョンが利用可能になると自動的に更新されます。',
    openAuditable: 'オープン＆監査可能',
    openAuditableDescription:
      'すべてのコードが公開されています。各ツールが何をするか、どのようにデータを処理するかを確認できます。',
    hostedOn:
      'GitHub Pagesで静的サイトとしてホスティングされています。すべての処理はブラウザで行われます。',
    viewOnGithub: 'GitHubで見る',
  },
  tool: {
    json: {
      description:
        'ツリービューと構文ハイライトでJSONをフォーマット、検証、ナビゲートします。',
      inputTitle: 'JSON入力',
      inputPlaceholder: '{"key": "value"}',
      sortKeys: 'Keyをソート',
      treeDepth: 'ツリーの深さ',
      expandAllLevels: 'すべて展開',
      setToLevel: 'レベル{n}に設定',
      viewTree: 'Tree',
      viewPretty: 'Pretty',
      viewMinified: 'Minified',
      searchPlaceholder: '検索…',
      searchPosition: '{count}件中{position}件目',
      searchNoMatch: '一致するものがありません。短いテキストで試してください。',
      searchPrevious: '前の一致',
      searchNext: '次の一致',
      treeView: 'Tree View',
      prettyJson: 'Pretty JSON',
      minifiedJson: 'Minified JSON',
      pasteJsonHint: '入力欄にJSONを貼り付けると結果が表示されます。',
      processingLargeJson: '大きなJSONを処理中…',
      jsonParsingFailed: 'JSONパース失敗',
      copiedJson: 'JSONをコピーしました。',
      copyJson: 'JSONをコピー',
      copyPrettyJson: 'Pretty JSONをコピー',
      copyMinifiedJson: 'Minified JSONをコピー',
      copiedPrettyJson: 'Pretty JSONをコピーしました。',
      copiedMinifiedJson: 'Minified JSONをコピーしました。',
      downloadPretty: 'Prettyをダウンロード',
      downloadMinified: 'Minifiedをダウンロード',
      indentTooltip: 'JSON出力時に使用するスペース数を選択します。',
      sortKeysTooltip:
        'フォーマット前にオブジェクトのKeyをアルファベット順にソートします。',
      treeDepthTooltip:
        'ツリービューで自動的に展開されるネストレベルを制御します。',
    },
    url: {
      description:
        '特殊文字をエンコードし、パーセントエンコードされたURLを即座にデコードします。',
      inputPlaceholder: '内容を入力または貼り付け…',
      resultPlaceholder: '結果がここに表示されます…',
      useSpacePlus: 'スペースに+を使用',
      useSpacePlusTooltip:
        "HTMLフォームのようにスペースを'%20'の代わりに'+'でエンコードします。",
      inputOutputSwap: '入力/出力を交換',
      encodingFailed: 'Encode失敗',
      decodingFailed: 'Decode失敗',
    },
    base64: {
      description:
        'UTF-8およびURLセーフサポートでテキストをBase64にエンコード、またはデコードします。',
      textInput: 'テキスト入力',
      base64Input: 'Base64入力',
      textPlaceholder: 'Encodeするテキストを入力…',
      base64Placeholder: 'Base64文字列を貼り付け…',
      resultPlaceholder: '結果がここに表示されます…',
      urlSafe: 'URL Safe',
      urlSafeTooltip:
        'URL安全なBase64アルファベット(-と_)を使用し、パディングを省略します。',
      inputOutputSwap: '入力/出力を交換',
      conversionFailed: 'Base64変換失敗',
      notUtf8:
        'このデータは有効なUTF-8テキストではありません。読み取れないバイトは\uFFFDで表示されます。',
    },
    time: {
      description:
        'タイムゾーンサポートでUnixタイムスタンプとISO 8601日付を変換します。',
      epochTimestamp: 'Epoch Timestamp',
      epochPlaceholder: '例: 1704067200000',
      isoDate: 'ISO 8601日付',
      isoPlaceholder: '例: 2024-01-01T00:00:00.000Z',
      epochUnit: '単位',
      milliseconds: 'ミリ秒',
      seconds: '秒',
      local: 'Local',
      utc: 'UTC',
      localTimezone: 'ローカルタイムゾーン',
      utcTimezone: 'UTCタイムゾーン',
      setToNow: '現在時刻に設定',
      basicFormats: '基本フォーマット',
      standardFormats: '標準フォーマット',
      humanReadable: '読みやすい形式',
      timezoneFormats: 'タイムゾーン別形式',
      localTime: 'ローカル時間',
      unixSeconds: 'Unix (秒)',
      unixMilliseconds: 'Unix (ミリ秒)',
      humanReadableGlobal: '読みやすい形式 (グローバル)',
      humanReadableKorea: '読みやすい形式 (韓国)',
      dayOfWeek: '曜日',
      usEastern: '米国東部',
      usPacific: '米国西部',
      uk: '英国',
      koreaJapan: '韓国/日本',
      china: '中国',
      epochInputError: 'Epoch入力エラー',
      isoInputError: 'ISO入力エラー',
      pleaseEnterNumeric: '数値を入力してください。',
      numberOutOfRange: '数値が範囲外です。',
      epochValueInvalid: 'Epoch値が無効です。',
      isoFormatInvalid: 'ISO 8601形式が無効です。',
      epochTooltip:
        'Epoch Timestampは1970年1月1日UTC以降の秒またはミリ秒です。',
      isoTooltip: 'ISO 8601は日付と時刻表現の国際標準です。',
      msTooltip: '1970-01-01 UTC以降のミリ秒として解釈 (JavaScript Date形式)。',
      secTooltip: '1970-01-01 UTC以降の秒として解釈 (Unix timestamp形式)。',
      localTooltip: 'ローカルタイムゾーンを基準に表示します。',
      utcTooltip: 'UTC (協定世界時) を基準に表示します。',
    },
    yaml: {
      description: '構文検証付きでYAMLとJSON形式を双方向に変換します。',
      yamlInput: 'YAML入力',
      jsonInput: 'JSON入力',
      yamlOutput: 'YAML出力',
      jsonOutput: 'JSON出力',
      switchDirection: '方向を切り替え',
      conversionFailed: '変換失敗',
      convertingLargeFile: '大きなファイルを変換中…',
      copiedOutput: '出力をコピーしました。',
      indentTooltip: '変換された出力のインデント幅を調整します。',
    },
    diff: {
      description:
        '2つのテキストを並べて比較し、追加、削除、変更をハイライトします。',
      original: 'Original',
      modified: 'Modified',
      splitView: 'Split View',
      unifiedView: 'Unified View',
      hunkView: 'Hunk View',
      ignoreWhitespace: '空白を無視',
      ignoreCase: '大文字小文字を無視',
      ignoreWhitespaceTooltip:
        '行内の空白の変更を無視します。改行の追加や削除は変更として扱います。',
      ignoreCaseTooltip: '大文字小文字を区別せずに比較します。',
      downloadUnified: 'Unifiedをダウンロード',
      diffResult: 'Diff結果',
      addedChars: '+{n}文字',
      removedChars: '-{n}文字',
      addedLines: '+{n}行',
      removedLines: '-{n}行',
      bothIdentical: '両方の入力が同一です。',
      calculatingDiff: '大きなテキストのdiffを計算中…',
      comparisonFailed: 'テキストを比較できませんでした',
      copiedUnifiedDiff: 'Unified diff出力をコピーしました。',
      contextLines: 'コンテキスト',
      contextLinesTooltip: '各変更の周囲に表示する変更されていない行数。',
      expandCollapsed: '非表示の{n}行を展開',
      collapseLines: '折りたたむ',
    },
    cron: {
      description:
        'Cron式を解析し、わかりやすい言葉で説明し、次の実行時間をプレビューします。',
      cronExpression: 'Cron式',
      humanReadable: '読みやすい説明',
      nextScheduledDates: '次の予定実行',
      includeSeconds: '秒フィールドを含む',
      timezone: 'タイムゾーン',
      nextRuns: '次の実行',
      items10: '10件',
      items20: '20件',
      items50: '50件',
      cronParsingError: 'Cronパースエラー',
      pleaseEnterCron: 'Cron式を入力してください。',
      expectedFields:
        '{n}フィールドが必要ですが、{m}フィールドが入力されました。',
      invalidField: '「{field}」フィールドの値「{value}」が無効です。',
      noUpcomingRuns: 'このスケジュールには今後の実行予定がありません。',
      secondsTooltip: '秒カラムを含む6フィールドcron形式に切り替えます。',
      timezoneTooltip: '次の実行計算に使用するタイムゾーンを選択します。',
      nextRunsTooltip: 'プレビューする将来の実行回数を設定します。',
      // v1.3.2 - Spec/Dialect support
      spec: 'スペック',
      specTooltip: 'Cronの方言/仕様形式を選択します。',
      specAuto: '自動検出',
      specAutoDesc: 'Cron形式を自動検出します',
      specUnix: 'UNIX/Vixie',
      specUnixDesc: '標準5フィールドcron',
      specUnixSeconds: 'UNIX + 秒',
      specUnixSecondsDesc: '秒を含む6フィールドcron',
      specQuartz: 'Quartz',
      specQuartzDesc: 'Quartz Scheduler形式（? L W # サポート）',
      specAws: 'AWS EventBridge',
      specAwsDesc: 'cron(...)ラッパーを使用するAWS cron形式',
      specK8s: 'Kubernetes',
      specK8sDesc: 'K8s CronJob形式（@hourly, @dailyサポート）',
      specJenkins: 'Jenkins',
      specJenkinsDesc: 'Hハッシュトークンを使用するJenkins Pipeline cron',
      // Normalized display
      normalized: '正規化済み',
      awsFormat: 'AWS形式',
      // From datetime
      fromDateTime: '基準時刻',
      fromDateTimeTooltip: '次の実行計算の基準となる時刻を設定します。',
      now: '現在',
      // Field breakdown
      fieldBreakdown: 'フィールド分解',
      fieldSeconds: '秒',
      fieldMinutes: '分',
      fieldHours: '時',
      fieldDom: '日（月基準）',
      fieldMonth: '月',
      fieldDow: '曜日',
      fieldYear: '年',
      fieldDescription: {
        every: 'すべての値',
        noSpecificValue: '指定なし',
        everyN: '{n}ごと',
        hash: 'ハッシュで分散された値',
        lastWeekdayOfMonth: '月の最後の平日',
        beforeLastDayOfMonth: '月の最終日の{n}日前',
        range: '{start}から{end}まで',
        lastDayOfMonth: '月の最終日',
        lastDayOfWeek: '週の最終日',
        nearestWeekday: '{day}日に最も近い平日',
        nth1: '第1の指定曜日（{day}）',
        nth2: '第2の指定曜日（{day}）',
        nth3: '第3の指定曜日（{day}）',
        nth4: '第4の指定曜日（{day}）',
        nth5: '第5の指定曜日（{day}）',
        lastOccurrence: '最後の指定曜日（{day}）',
      },
      // Warnings
      warnings: '注意事項',
      warningDomDowOr:
        'UNIX cron: 日（月基準）と曜日の両方が指定された場合、OR動作します（どちらか一致すれば実行）。',
      warningDomDowExclusive:
        '日（月基準）または曜日フィールドのどちらかに?を使用する必要があります。',
      warningAwsDomDow:
        'AWS EventBridge: 日（月基準）と曜日に同時に*を使用できません。片方に?を使用してください。',
      warningJenkinsHash:
        'Jenkins Hトークン: 短い間隔は月末に不規則な実行を引き起こす可能性があります。',
      jenkinsHashSample: 'JenkinsはJob名からHの値を決定します。ここに表示される時刻は固定のサンプル値を使用しています。',
      warningAwsTz:
        'AWS EventBridgeスケジュールはデフォルトでUTCを使用します。必要に応じてタイムゾーンを指定してください。',
      warningK8sTz:
        'Kubernetes CronJob: タイムゾーンサポートには.spec.timeZoneフィールドを使用してください。',
      // Special tokens
      specialTokens: '特殊トークン',
      tokenQuestion: '? - 特定の値なし（プレースホルダー）',
      tokenL: 'L - 月/週の最終日',
      tokenW: 'W - 最も近い平日',
      tokenHash: '# - 月のN番目の曜日（例: 2#1 = 第1月曜日）',
      tokenH: 'H - 負荷分散のためのハッシュベースの値',
      // Copy formats
      copyIso: 'ISOでコピー',
      copiedNextRuns: '次の実行時間がコピーされました。',
    },
    hash: {
      description: 'テキストまたはファイルのHash値とHMAC署名を計算します',
      modeHash: 'Hash',
      modeHmac: 'HMAC',
      mode: 'モード',
      text: 'テキスト',
      algorithm: 'アルゴリズム',
      outputEncoding: '出力エンコーディング',
      keyEncoding: 'Keyエンコーディング',
      hmacKey: 'HMAC Key',
      enterHmacKeyPlaceholder: 'HMAC Keyを入力…',
      hmacKeyRequired: 'HMACを計算するにはKeyを入力してください。',
      invalidHexKey: '無効なKeyエンコーディング: Hex Keyに使用できるのは0-9とa-fのみです',
      oddHexKey: '無効なKeyエンコーディング: Hex Keyの長さは偶数である必要があります',
      invalidBase64Key: '無効なKeyエンコーディング: Base64 Keyが正しくありません',
      verification: '検証',
      verificationTooltip: '期待値とHash/HMACを検証します。',
      enterExpectedMacPlaceholder: '検証する予想MACを入力…',
      generateRandom: 'ランダム生成',
      hashResult: 'Hash結果',
      file: 'ファイル',
      fileSize: 'サイズ',
      modified: '更新日',
      removeFile: 'ファイルを削除',
      verificationSuccess: '一致: MAC検証成功',
      verificationFailed: '不一致: MAC検証失敗',
      randomKeyGenerated: 'ランダムKeyが生成されました',
      failedToGenerateKey: 'ランダムKey生成失敗',
      fileSharingNotSupported:
        'ファイルは共有できません。テキストと設定を共有するには、ファイルを削除してください。',
      enterTextPlaceholder: 'Hashするテキストを入力…',
      resultPlaceholder: 'Hash結果がここに表示されます…',
      note: '注',
      securityNote:
        'チェックサム検証用のみ。セキュリティ目的には適していません。',
      securityWarning: 'セキュリティ警告',
      algorithmWarning:
        '{algorithm}は暗号学的に脆弱です。セキュリティ目的にはSHA-256またはSHA-512を使用してください。',
      rawTextUtf8: 'Raw Text (UTF-8)',
      modeTooltip:
        '通常のHashまたはHMAC (Hashベースのメッセージ認証コード) を選択します。',
      algorithmTooltip:
        'Hashアルゴリズムを選択します。ほとんどの場合、SHA-256を推奨します。',
      outputEncodingTooltip:
        '出力形式を選択します。Hexは読みやすく、Base64は簡潔です。',
      keyEncodingTooltip: 'HMAC Keyエンコーディング形式。',
      failedToCalculateHash: 'Hash計算失敗',
      failedToCalculateFileHash: 'ファイルHash計算失敗',
    },
    uuid: {
      description: 'UUID v4, UUID v7, ULID識別子を生成します',
      type: 'タイプ',
      count: '数',
      format: '形式',
      uuidV4: 'UUID v4 (ランダム)',
      uuidV7: 'UUID v7 (Timestampベース)',
      ulid: 'ULID (短いTimestampベース)',
      uuidV4Desc:
        '完全ランダムなUUID。順序が重要でないユニーク識別子に最適です。',
      uuidV7Desc:
        'TimestampベースのUUIDです。生成時間順に自然にソートされます。',
      ulidDesc: '26文字の識別子。辞書順ソート可能で、UUIDより短いです。',
      lowercase: '小文字',
      uppercase: '大文字',
      regenerate: '再生成',
      generatedIds: '生成されたID',
      idCopied: 'IDをクリップボードにコピーしました',
      allIdsCopied: 'すべてのIDをクリップボードにコピーしました',
      typeTooltip:
        'IDタイプを選択 (UUID v4: ランダム, UUID v7: Timestampベース, ULID: 短い)。',
      countTooltip: '生成するIDの数 (1-100)。',
      formatTooltip: '出力形式 (小文字または大文字)。',
      countHint: '最大100個まで',
    },
    password: {
      description:
        'カスタム長さと文字ルールで暗号学的に安全なパスワードを生成します。',
      length: '長さ',
      characterTypes: '文字タイプ',
      characterTypesTooltip:
        'パスワードに含める文字セットを選択します。複数のタイプを使用するとセキュリティが向上します。',
      exclusionOptions: '除外オプション',
      exclusionOptionsTooltip:
        '特定の状況で混乱を招いたり問題を引き起こす可能性のある文字を除外します。',
      uppercase: '大文字 (A-Z)',
      lowercase: '小文字 (a-z)',
      numbers: '数字 (0-9)',
      symbols: '記号 (!@#$…)',
      excludeSimilar: '類似文字を除外 (i, l, 1, L, o, 0, O)',
      excludeSimilarTooltip:
        '互いに似ている文字(i/l/1/I, o/0/O)を削除し、パスワードを読む際の混乱を防ぎます。',
      excludeAmbiguous: '曖昧な記号を除外',
      excludeAmbiguousTooltip:
        '区別しにくいか一部のシステムで問題を引き起こす可能性のある記号を削除します：{}[]()/\\\'"`~,;:.<>',
      count: '数',
      regenerate: '再生成',
      generatedPasswords: '生成されたパスワード',
      strengthTooltip:
        'パスワードの強度はエントロピー（長さと文字セットサイズの組み合わせ）に基づいて計算されます。',
      weak: '弱い',
      medium: '中程度',
      strong: '強い',
      veryStrong: '非常に強い',
      passwordCopied: 'パスワードをクリップボードにコピーしました',
      allPasswordsCopied: 'すべてのパスワードをクリップボードにコピーしました',
      atLeastOneCharType: '少なくとも1つの文字タイプを選択する必要があります',
      lengthError: 'パスワードの長さは4から128の間である必要があります',
      failedToGenerate: 'パスワードの生成に失敗しました',
      lengthTooltip: 'パスワードの長さ (4-128文字)。長いほど安全です。',
      countTooltip: '一度に生成するパスワードの数 (1-20)。',
    },
    urlParser: {
      description:
        'URLをプロトコル、ホスト、パス、クエリパラメータ、フラグメントに分解します。',
      inputPlaceholder:
        'URLまたはQuery Stringを入力 (例: https://example.com/search?q=laptop)…',
      urlOrQueryString: 'URLまたはQuery String',
      urlInformation: 'URL情報',
      parameters: 'パラメータ',
      protocol: 'Protocol',
      host: 'Host',
      path: 'Path',
      fragment: 'Fragment',
      key: 'Key',
      value: 'Value',
      actions: 'アクション',
      showDecodedValues: 'Decodeされた値を表示',
      showRawValues: 'Raw値を表示',
      showDecodedTooltip: 'Decodeされた (読みやすい) 値を表示します。',
      showRawTooltip:
        'Decodeされた値と一緒にRaw (エンコードされた) 値を表示します。',
      encoded: 'エンコード済み',
      raw: 'Raw',
      empty: '(空)',
      parsingFailed: 'パース失敗',
      noQueryStringFound:
        'Query Stringが見つかりません。Queryパラメータを含むURLを入力してください。',
      noParametersFound: 'Queryパラメータが見つかりません。',
      emptyState: 'URLまたはQuery Stringを入力すると、各要素が表示されます。',
      copiedProtocol: 'Protocolをコピーしました。',
      copiedHost: 'Hostをコピーしました。',
      copiedPath: 'Pathをコピーしました。',
      copiedFragment: 'Fragmentをコピーしました。',
      copyQueryString: 'Query Stringをコピー',
      copiedQueryString: 'Query Stringをコピーしました。',
      copiedParameter: '"{key}"パラメータをコピーしました。',
    },
    regex: {
      description:
        'ライブマッチハイライト、グループキャプチャ、置換プレビューで正規表現パターンをテストします。',
      pattern: 'パターン',
      patternPlaceholder: '正規表現パターンを入力…',
      flags: 'Flags',
      testText: 'テストテキスト',
      testTextPlaceholder: 'パターンにマッチさせるテキストを入力…',
      replacement: '置換文字列',
      replaceMode: '置換する一致',
      replacementPreview: '置換プレビュー',
      replacementPlaceholder:
        '置換文字列を入力 (グループは$1, $2, $<name>を使用)…',
      replacementResult: '置換結果',
      matches: 'マッチ',
      presets: 'プリセット',
      first: '最初のみ',
      all: 'すべて',
      replaceFirst: '最初のみ',
      replaceAll: 'すべて',
      validation: '検証',
      extraction: '抽出',
      formatting: 'フォーマット',
      matchInfo: 'マッチ #{n} (インデックス {index}, 長さ {length})',
      groups: 'グループ',
      namedGroups: '名前付きグループ',
      noMatches:
        'マッチが見つかりません。パターンとテストテキストを入力してください。',
      presetApplied: 'プリセットを適用: {name}',
      patternFeatures: 'パターン機能',
      note: '注',
      securityNote:
        'このツールはブラウザのJavaScript RegExpエンジンを使用します。{seconds}秒を超えた検索は中断します。',
      searchStopped: '検索が{seconds}秒を超えたため中断しました。',
      searchStoppedHint:
        'このテキストでは、パターンの試行回数が多すぎます。多くの場合、(a+)+のように繰り返しの中に繰り返しがあることが原因です。a+のように内側の繰り返しをなくすか、短いテキストで試してください。',
      searchUnavailable: 'このブラウザでは検索をバックグラウンドで実行できません。',
      searchUnavailableHint:
        'Web Workerがないか、ブロックされています。Web Workerなしでは遅いパターンでページが固まるおそれがあるため、検索していません。このサイトで許可するか、別のブラウザを使ってください。',
      replacementTooLong:
        '結果が長すぎるため表示できません。テキストか置換文字列を短くしてください。',
      flagsTooltip:
        'g=グローバル, i=大文字小文字無視, m=複数行, s=dotAll, u=ユニコード, y=sticky',
      // Regex spec categories
      specCharacterClasses: 'Character Classes',
      specCharacterClassesDesc:
        '特定の種類の文字にマッチするための定義済み文字セット',
      specQuantifiers: 'Quantifiers',
      specQuantifiersDesc:
        '文字、グループ、または文字クラスが何回マッチするかを指定',
      specAnchors: 'Anchors',
      specAnchorsDesc: '文字を消費せずに文字列内の位置を検証',
      specGroups: 'Groups',
      specGroupsDesc: 'パターンの一部をグループ化し、キャプチャまたは参照',
      specCharacterSets: 'Character Sets',
      specCharacterSetsDesc: '文字セットの中の任意の1文字にマッチ',
      specFlags: 'Flags',
      specFlagsDesc: '正規表現の動作を変更',
      specUnicode: 'Unicode Features',
      specUnicodeDesc: 'Unicode固有のマッチング機能',
      // Pattern descriptions - Character Classes
      patternDigitName: '数字',
      patternDigitDesc: '任意の数字(0-9)にマッチします。[0-9]と同等です。',
      patternDigitExample: '\\d+は1つ以上の数字にマッチ',
      patternNonDigitName: '数字以外',
      patternNonDigitDesc:
        '数字以外の任意の文字にマッチします。[^0-9]と同等です。',
      patternNonDigitExample: '\\D+は1つ以上の数字以外の文字にマッチ',
      patternWordCharName: 'Word Character',
      patternWordCharDesc:
        '任意の単語文字（英数字とアンダースコア）にマッチします。[A-Za-z0-9_]と同等です。',
      patternWordCharExample: '\\w+は1つ以上の単語文字にマッチ',
      patternNonWordCharName: 'Non-word Character',
      patternNonWordCharDesc:
        '単語文字以外の任意の文字にマッチします。[^A-Za-z0-9_]と同等です。',
      patternNonWordCharExample: '\\W+は1つ以上の非単語文字にマッチ',
      patternWhitespaceName: '空白',
      patternWhitespaceDesc:
        '任意の空白文字（スペース、タブ、改行など）にマッチします。',
      patternWhitespaceExample: '\\s+は1つ以上の空白文字にマッチ',
      patternNonWhitespaceName: '空白以外',
      patternNonWhitespaceDesc: '空白以外の任意の文字にマッチします。',
      patternNonWhitespaceExample: '\\S+は1つ以上の非空白文字にマッチ',
      patternDotEscapedName: 'Dot（エスケープ）',
      patternDotEscapedDesc:
        'リテラルのドット文字にマッチします。エスケープなしのドット(.)は改行以外の任意の文字にマッチします。',
      patternDotEscapedExample: '\\.はリテラルのドットにマッチ',
      patternNewlineName: '改行',
      patternNewlineDesc: '改行文字にマッチします。',
      patternNewlineExample: '\\nは改行にマッチ',
      patternTabName: 'タブ',
      patternTabDesc: 'タブ文字にマッチします。',
      patternTabExample: '\\tはタブにマッチ',
      patternCarriageReturnName: 'Carriage Return',
      patternCarriageReturnDesc: 'Carriage return文字にマッチします。',
      patternCarriageReturnExample: '\\rはcarriage returnにマッチ',
      // Pattern descriptions - Quantifiers
      patternZeroOrMoreName: '0回以上',
      patternZeroOrMoreDesc: '前の要素が0回以上出現するものにマッチします。',
      patternZeroOrMoreExample: "a*は0個以上の'a'文字にマッチ",
      patternOneOrMoreName: '1回以上',
      patternOneOrMoreDesc: '前の要素が1回以上出現するものにマッチします。',
      patternOneOrMoreExample: "a+は1個以上の'a'文字にマッチ",
      patternZeroOrOneName: '0回または1回',
      patternZeroOrOneDesc:
        '前の要素が0回または1回出現するものにマッチします（オプション）。',
      patternZeroOrOneExample: "a?は0個または1個の'a'文字にマッチ",
      patternExactlyNName: '正確にN回',
      patternExactlyNDesc: '前の要素が正確にn回出現するものにマッチします。',
      patternExactlyNExample: "a{3}は正確に3個の'a'文字にマッチ",
      patternNOrMoreName: 'N回以上',
      patternNOrMoreDesc: '前の要素がn回以上出現するものにマッチします。',
      patternNOrMoreExample: "a{3,}は3個以上の'a'文字にマッチ",
      patternBetweenNMName: 'N回からM回',
      patternBetweenNMDesc: '前の要素がn回からm回出現するものにマッチします。',
      patternBetweenNMExample: "a{3,5}は3個から5個の'a'文字にマッチ",
      patternLazyZeroOrMoreName: 'Lazy 0回以上',
      patternLazyZeroOrMoreDesc:
        '*のnon-greedy（lazy）バージョン。できるだけ少ない文字にマッチします。',
      patternLazyZeroOrMoreExample: "a*?は0個以上の'a'文字にマッチ（lazy）",
      patternLazyOneOrMoreName: 'Lazy 1回以上',
      patternLazyOneOrMoreDesc:
        '+のnon-greedy（lazy）バージョン。できるだけ少ない文字にマッチします。',
      patternLazyOneOrMoreExample: "a+?は1個以上の'a'文字にマッチ（lazy）",
      patternLazyZeroOrOneName: 'Lazy 0回または1回',
      patternLazyZeroOrOneDesc: '?のnon-greedy（lazy）バージョン。',
      patternLazyZeroOrOneExample: "a??は0個または1個の'a'文字にマッチ（lazy）",
      // Pattern descriptions - Anchors
      patternStartOfStringName: '文字列の先頭',
      patternStartOfStringDesc:
        "文字列の先頭にマッチします（または'm'フラグで行の先頭）。",
      patternStartOfStringExample: "^abcは文字列の先頭の'abc'にマッチ",
      patternEndOfStringName: '文字列の末尾',
      patternEndOfStringDesc:
        "文字列の末尾にマッチします（または'm'フラグで行の末尾）。",
      patternEndOfStringExample: "abc$は文字列の末尾の'abc'にマッチ",
      patternWordBoundaryName: 'Word Boundary',
      patternWordBoundaryDesc:
        'Word boundary（単語文字と非単語文字の間）にマッチします。',
      patternWordBoundaryExample: "\\bword\\bは単語全体の'word'にマッチ",
      patternNonWordBoundaryName: 'Non-word Boundary',
      patternNonWordBoundaryDesc: 'Word boundaryではない位置にマッチします。',
      patternNonWordBoundaryExample:
        "\\Bword\\Bはword boundaryではない位置の'word'にマッチ",
      // Pattern descriptions - Groups
      patternCapturingGroupName: 'Capturing Group',
      patternCapturingGroupDesc:
        'マッチしたテキストをグループ化してキャプチャします。$1, $2などで参照できます。',
      patternCapturingGroupExample: "(abc)は'abc'をgroup 1としてキャプチャ",
      patternNonCapturingGroupName: 'Non-capturing Group',
      patternNonCapturingGroupDesc:
        'キャプチャせずにグループ化します。キャプチャグループを作成せずにquantifierを適用するのに便利です。',
      patternNonCapturingGroupExample:
        "(?:abc)はキャプチャせずに'abc'をグループ化",
      patternNamedCapturingGroupName: 'Named Capturing Group',
      patternNamedCapturingGroupDesc:
        '名前で参照できる名前付きキャプチャグループを作成します。',
      patternNamedCapturingGroupExample:
        "(?<name>abc)は'abc'を'name'グループとしてキャプチャ",
      patternPositiveLookaheadName: 'Positive Lookahead',
      patternPositiveLookaheadDesc:
        '後続がパターンにマッチすることを確認しますが、文字を消費しません。',
      patternPositiveLookaheadExample:
        "abc(?=def)は'def'が続く場合のみ'abc'にマッチ",
      patternNegativeLookaheadName: 'Negative Lookahead',
      patternNegativeLookaheadDesc:
        '後続がパターンにマッチしないことを確認します。',
      patternNegativeLookaheadExample:
        "abc(?!def)は'def'が続かない場合のみ'abc'にマッチ",
      patternPositiveLookbehindName: 'Positive Lookbehind',
      patternPositiveLookbehindDesc:
        '前方がパターンにマッチすることを確認しますが、文字を消費しません。',
      patternPositiveLookbehindExample:
        "(?<=abc)defは'abc'が先行する場合のみ'def'にマッチ",
      patternNegativeLookbehindName: 'Negative Lookbehind',
      patternNegativeLookbehindDesc:
        '前方がパターンにマッチしないことを確認します。',
      patternNegativeLookbehindExample:
        "(?<!abc)defは'abc'が先行しない場合のみ'def'にマッチ",
      patternBackreferenceName: 'Backreference',
      patternBackreferenceDesc:
        '番号で以前にキャプチャしたグループを参照します。',
      patternBackreferenceExample: "(abc)\\1は'abcabc'にマッチ",
      patternNamedBackreferenceName: 'Named Backreference',
      patternNamedBackreferenceDesc:
        '以前にキャプチャした名前付きグループを参照します。',
      patternNamedBackreferenceExample:
        "(?<name>abc)\\k<name>は'abcabc'にマッチ",
      // Pattern descriptions - Character Sets
      patternCharacterClassName: 'Character Class',
      patternCharacterClassDesc:
        'セットから任意の1文字にマッチします。先頭に^を使用すると否定になります。',
      patternCharacterClassExample: "[abc]は'a', 'b', または'c'にマッチ",
      patternNegatedCharacterClassName: 'Negated Character Class',
      patternNegatedCharacterClassDesc:
        'セットにない任意の文字にマッチします。',
      patternNegatedCharacterClassExample:
        "[^abc]は'a', 'b', 'c'以外の任意の文字にマッチ",
      patternCharacterRangeName: 'Character Range',
      patternCharacterRangeDesc: '文字の範囲にマッチします。',
      patternCharacterRangeExample: '[a-z]は任意の小文字にマッチ',
      // Pattern descriptions - Flags
      patternGlobalFlagName: 'Global',
      patternGlobalFlagDesc:
        '最初のマッチで停止せず、すべてのマッチを見つけます。',
      patternGlobalFlagExample: '/pattern/gはすべての出現を見つける',
      patternCaseInsensitiveFlagName: 'Case Insensitive',
      patternCaseInsensitiveFlagDesc: '大文字小文字を区別しないマッチング。',
      patternCaseInsensitiveFlagExample:
        "/pattern/iは'Pattern', 'PATTERN'などにマッチ",
      patternMultilineFlagName: 'Multiline',
      patternMultilineFlagDesc:
        '^と$を文字列全体ではなく各行の先頭/末尾にマッチさせます。',
      patternMultilineFlagExample:
        "/^pattern$/mは任意の行の先頭で'pattern'にマッチ",
      patternDotAllFlagName: 'DotAll',
      patternDotAllFlagDesc: '.を改行文字にもマッチさせます。',
      patternDotAllFlagExample: '/pattern./sは.が改行にマッチすることを許可',
      patternUnicodeFlagName: 'Unicode',
      patternUnicodeFlagDesc:
        '完全なUnicodeマッチングを有効にします。パターンをUnicodeコードポイントのシーケンスとして扱います。',
      patternUnicodeFlagExample: '/\\u{1F600}/uはUnicode絵文字にマッチ',
      patternStickyFlagName: 'Sticky',
      patternStickyFlagDesc:
        'lastIndexプロパティが示すインデックスからのみマッチします。',
      patternStickyFlagExample: '/pattern/yはlastIndexでのみマッチ',
      patternHasIndicesFlagName: 'HasIndices',
      patternHasIndicesFlagDesc: '部分文字列マッチのインデックスを生成します。',
      patternHasIndicesFlagExample:
        '/pattern/dはマッチ結果にインデックスを含める',
      patternUnicodeSetsFlagName: 'UnicodeSets',
      patternUnicodeSetsFlagDesc:
        '改善されたcharacter class処理でUnicodeセットモードを有効にします。',
      patternUnicodeSetsFlagExample:
        '/[\\p{Letter}]/vはUnicode文字プロパティにマッチ',
      // Pattern descriptions - Unicode
      patternUnicodeEscapeName: 'Unicode Escape',
      patternUnicodeEscapeDesc: 'コードポイントでUnicode文字にマッチします。',
      patternUnicodeEscapeExample: "\\u0041は'A'にマッチ",
      patternUnicodeCodePointName: 'Unicode Code Point',
      patternUnicodeCodePointDesc:
        "コードポイントでUnicode文字にマッチします（'u'フラグが必要）。",
      patternUnicodeCodePointExample: '\\u{1F600}は😀にマッチ',
      patternUnicodePropertyName: 'Unicode Property',
      patternUnicodePropertyDesc:
        "特定のUnicodeプロパティを持つ文字にマッチします（'u'または'v'フラグが必要）。",
      patternUnicodePropertyExample: '\\p{Letter}は任意のUnicode文字にマッチ',
      patternNegatedUnicodePropertyName: 'Negated Unicode Property',
      patternNegatedUnicodePropertyDesc:
        '特定のUnicodeプロパティを持たない文字にマッチします。',
      patternNegatedUnicodePropertyExample:
        '\\P{Letter}は文字以外の任意の文字にマッチ',
    },
    jwtDecoder: {
      description:
        'JWTをデコードしてヘッダー、ペイロード、有効期限を確認し、署名を検証します。',
      jwtToken: 'JWT Token',
      jwtTokenTooltip:
        'JSON Web Token(JWT)は、JSONオブジェクトとして当事者間で安全に情報を伝送するためのコンパクトでURL安全なトークン形式です。',
      tokenPlaceholder:
        'JWT Tokenを貼り付け (例: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…)',
      validationStatus: '検証ステータス',
      validationStatusTooltip:
        'トークンが期限切れ(exp)、まだ有効ではない(nbf)、発行時刻(iat)を確認します。',
      signatureVerification: 'Signature検証',
      signatureVerificationTooltip:
        'トークンが予期されるキーで署名され、改ざんされていないことを検証します。',
      header: 'Header',
      headerTooltip:
        'トークンの種類と署名アルゴリズムに関するメタデータを含みます (例: alg, typ)。',
      payload: 'Payload',
      payloadTooltip:
        'クレーム(ユーザーと追加データに関する記述)を含みます (例: sub, name, exp, iat)。',
      signature: 'Signature',
      signatureTooltip:
        'トークンの整合性を検証するための暗号署名です。ヘッダー、ペイロード、秘密鍵を使用して作成されます。',
      verificationKey: '検証Key',
      verificationKeyTooltip:
        'HMAC(HS256/384/512)の場合：秘密鍵を入力。RSA/ECDSAの場合：PEM形式の公開鍵を入力。',
      enterVerificationKey: '検証Keyを入力',
      hmacKeyPlaceholder: 'HMAC Secret Keyを入力 (HS256, HS384, HS512用)',
      publicKeyPlaceholder:
        'Public Keyを入力 (RS256/RS384/RS512/PS256/PS384/PS512/ES256/ES384/ES512用PEM形式)',
      valid: '有効',
      invalid: '無効',
      verified: '検証済み',
      notVerified: '未検証',
      tokenExpired: 'Tokenの有効期限が切れています',
      expiredAt: '{time}に期限切れ',
      tokenNotYetValid: 'Tokenはまだ有効ではありません',
      validFrom: '{time}から有効',
      tokenIsValid: 'Tokenは有効です (期限切れではない)',
      issuedAt: '発行時刻: {time}',
      signatureVerificationFailed:
        'Signature検証失敗。Tokenが改ざんされているか、Keyが間違っている可能性があります。',
      enterKeyToVerify: 'Signatureを検証するには上にKeyを入力してください',
      invalidJwtFormat:
        '無効なJWT形式です。ドットで区切られた3つの部分が必要です (header.payload.signature)。',
      failedToDecodeHeader:
        'JWT Header Decode失敗。無効なBase64URLエンコーディングです。',
      failedToDecodePayload:
        'JWT Payload Decode失敗。無効なBase64URLエンコーディングです。',
      headerNotObject: 'JWT HeaderはJSONオブジェクトである必要があります。',
      payloadNotObject: 'JWT PayloadはJSONオブジェクトである必要があります。',
      enterTokenToDecode: 'DecodeするJWT Tokenを入力してください。',
      signatureNote:
        '注: DecodeだけではSignatureは検証されません。上の検証Keyを入力すると、ブラウザ内で検証します。',
      signatureIsValid: 'Signatureは有効です。',
      verificationFailed: '検証失敗',
      raw: '元の値',
    },
    stringLength: {
      description: 'テキストの文字、単語、行、バイト数を計算します。',
      inputPlaceholder:
        'テキストを入力するか、ファイルをドロップしてください…',
      characters: '文字数',
      charactersNoSpaces: '文字数（空白除く）',
      words: '単語数',
      lines: '行数',
      bytes: 'バイト数（UTF-8）',
      statistics: '統計',
      loadFromUrl: 'URLから読み込み',
      loadSample: 'サンプル',
      urlInputLabel: 'URLを入力',
      invalidUrl: '無効なURL形式です。',
      urlProtocolError: 'HTTPとHTTPS URLのみサポートされています。',
      urlLoadedSuccess: 'URLからテキストを読み込みました。',
      urlLoadFailed: 'URLからの読み込みに失敗しました。',
      sampleLoaded: 'サンプルテキストを読み込みました。',
      corsWarningTitle: 'CORS制限',
      corsWarningDescription:
        '一部のウェブサイトは他のドメインからのリクエストをブロックする場合があります。読み込みに失敗した場合は、ファイルを直接ダウンロードしてください。',
      loadButton: '読み込み',
    },
    jwtEncoder: {
      description:
        'カスタムヘッダー、ペイロード、HMACアルゴリズムで署名付きJWTを作成します。',
      headerJson: 'Header (JSON)',
      headerJsonTooltip:
        'JWTヘッダーにはメタデータが含まれます：「alg」は署名アルゴリズム、「typ」は通常「JWT」です。',
      payloadJson: 'Payload (JSON)',
      payloadJsonTooltip:
        'JWTペイロードにはクレームが含まれます。一般的なクレーム：「sub」(主題)、「exp」(有効期限)、「iat」(発行時刻)、「iss」(発行者)。',
      algorithm: 'アルゴリズム',
      algorithmTooltip:
        'HS256/384/512はSHA-256/384/512を使用したHMACです。「none」は署名なしのトークンを作成します（本番環境では推奨しません）。',
      algorithmNote: 'Headerの「alg」も変更されます。',
      secretKey: 'Secret Key',
      secretKeyTooltip:
        'JWTに署名するために使用される秘密鍵です。この鍵を安全に保管してください。この鍵があれば誰でも有効なトークンを作成できます。',
      secretKeyPlaceholder: '署名用のSecret Keyを入力',
      encodedJwtToken: 'EncodeされたJWT Token',
      noneUnsigned: 'None (署名なし)',
      invalidHeaderJson: 'Headerに無効なJSON',
      invalidPayloadJson: 'Payloadに無効なJSON',
      secretKeyRequired: '署名にはSecret Keyが必要です',
      unsupportedAlgorithm:
        'サポートされていないアルゴリズム: {alg}。HS256、HS384、HS512、noneのみサポートされています。',
    },
    curl: {
      description:
        'cURLコマンドをメソッド、URL、ヘッダー、クッキー、ボディコンポーネントに解析します。',
      pasteHint: 'cURLコマンドを貼り付け',
      placeholder:
        'curl -X POST https://api.example.com/v1/users -H "Content-Type: application/json" -d \'{"name":"John"}\'',
      parseFailed: 'cURLコマンドの解析に失敗しました',
      openInApiTester: 'API Testerで開く',
      requestSummary: 'リクエスト概要',
      queryParams: 'クエリパラメータ',
      headers: 'ヘッダー',
      cookies: 'クッキー',
      body: 'ボディ',
      options: 'cURLオプション',
      warnings: '警告',
      method: 'メソッド',
      url: 'URL',
      urlDecodeInDisplay: '表示でURLデコード',
      urlDecodeTooltip: 'URLエンコードされた値をデコードして可読性を向上',
      emptyState: 'cURLコマンドを貼り付けてパースおよび可視化',
      raw: '生',
      followRedirects: 'リダイレクトに従う',
      insecureTLSBrowser: '非セキュアTLS - ブラウザでサポートされていません',
      compressed: 'レスポンス圧縮',
      charCount: '{n}文字',
      basicAuth: '基本認証',
      unsupportedFileNote:
        'サポートされていません - API Testerでファイルを選択',
      file: 'ファイル',
      // コピー関連キー
      copiedMethod: 'メソッドをクリップボードにコピーしました！',
      copiedUrl: 'URLをクリップボードにコピーしました！',
      copiedParam: 'パラメータ「{key}」をクリップボードにコピーしました！',
      copiedAllParams: 'すべてのパラメータをクリップボードにコピーしました！',
      copyAllParams: 'すべてのパラメータをコピー',
      copiedHeader: 'ヘッダー「{key}」をクリップボードにコピーしました！',
      copiedAllHeaders: 'すべてのヘッダーをクリップボードにコピーしました！',
      copyAllHeaders: 'すべてのヘッダーをコピー',
      copiedCookie: 'Cookie「{key}」をクリップボードにコピーしました！',
      copiedAllCookies: 'すべてのCookieをクリップボードにコピーしました！',
      copyAllCookies: 'すべてのCookieをコピー',
      copiedBody: 'ボディをクリップボードにコピーしました！',
      copyBody: 'ボディをコピー',
      copiedBodyField: 'フィールド「{key}」をクリップボードにコピーしました！',
      // By the code of the warning
      warning: {
        SHELL_EXPANSION:
          'シェルは「{value}」の変数を値に置き換えますが、ここではそのまま残ります。',
        UNSUPPORTED_METHOD:
          'API Testerは{value}メソッドに対応していないため、GETを使用します。',
        UNSUPPORTED_COOKIE_FILE:
          'Cookieファイル{value}は読み込めません。Cookieをコマンドに直接貼り付けてください。',
        UNSUPPORTED_DATA_FILE:
          'データファイル{value}は読み込めません。内容をコマンドに直接貼り付けてください。',
        UNSUPPORTED_CONFIG_FILE:
          '設定ファイル{value}は読み込めません。オプションをコマンドに直接貼り付けてください。',
        INSECURE_TLS:
          'ブラウザは常にTLS証明書を検証するため、-kは効果がありません。',
      },
    },
    apiTester: {
      description:
        'ヘッダー、ボディ付きでHTTPリクエストをビルドし、拡張機能でCORSをバイパスします。',
      urlPlaceholder: 'URLを入力またはcURLコマンドを貼り付け',
      send: '送信',
      cancel: 'キャンセル',
      history: '履歴',
      favorites: 'お気に入り',
      recent: '最近',
      clearHistory: 'すべて削除',
      clearHistoryQuestion: '履歴をすべて削除しますか？',
      clearHistoryWarning:
        '{count}件のリクエストを削除します。お気に入りは残ります。元に戻せません。',
      noHistory: 'リクエスト履歴がありません',
      showHistory: '履歴を表示',
      hideHistory: '履歴を非表示',
      searchHistory: '履歴を検索…',
      noMatchingRequests: '一致するリクエストがありません',
      queryParams: 'クエリパラメータ',
      headers: 'ヘッダー',
      body: 'ボディ',
      response: 'レスポンス',
      mode: 'モード',
      direct: '直接',
      extension: '拡張機能',
      copyAsCurl: 'cURLとしてコピー',
      extensionConnected: 'CORSバイパス準備完了',
      extensionNotConnected: '未接続',
      installExtension: '拡張機能をインストール',
      installExtensionTooltip:
        'CORS制限をバイパスするには拡張機能をインストールしてください。APIがクロスオリジンリクエストを許可している場合はインストール不要です。',
      extensionPermissionRequired: '権限が必要',
      extensionChecking: '確認中…',
      extensionTooltipChecking: '拡張機能の接続を確認しています…',
      extensionTooltipNotConnected:
        '拡張機能が検出されませんでした。CORS制限をバイパスするには拡張機能をインストールしてください。クリックで再確認。',
      extensionTooltipPermissionRequired:
        '拡張機能は検出されましたが、このドメインへの権限が必要です。拡張機能アイコンをクリックしてアクセスを許可してください。',
      extensionTooltipConnected:
        '拡張機能が接続されました！必要に応じてCORS制限が自動的にバイパスされます。',
      corsErrorTitle: 'CORSエラーが検出されました',
      corsErrorDescription:
        'このリクエストはブラウザのCORSポリシーによってブロックされました。',
      corsErrorExplanation:
        'ブラウザはセキュリティのため、異なるドメインへのリクエストをブロックします。APIはクロスオリジンリクエストを明示的に許可する必要がありますが、Webアプリからアクセスする際に多くのAPIはこれを許可していません。',
      corsWhyExtension: 'なぜ拡張機能を使用するのですか？',
      corsWhyExtensionDesc:
        'ブラウザ拡張機能は、拡張機能コンテキストからリクエストを行うことでCORS制限をバイパスできます。これはWebページと同じセキュリティルールの対象外です。',
      corsRetryWithExtension: '拡張機能で再試行',
      corsInstallExtension: 'Chrome拡張機能をインストール',
      corsMobileNotSupported: 'モバイル端末ではChrome拡張機能を使用できません',
      corsMobileUseDesktop:
        'CORS制限のあるAPIにアクセスするには、デスクトップ版のChromeをご利用ください。',
      corsRememberChoice: 'このドメインを記憶',
      corsRememberChoiceDesc: '{origin}に対して自動的に拡張機能を使用',
      sendToApiDiff: 'API Diffに送信',
      setAsDomainA: 'Domain Aとして設定',
      setAsDomainB: 'Domain Bとして設定',
      sentToApiDiff: 'API DiffのDomain {domain}に送信されました',
      sendToBurstTest: '負荷テスト',
      sentToBurstTest: 'API Burst Testに送信されました',
      multipartNotSent:
        '送信先のツールがmultipartに対応していないため、Bodyは除外されました。',
      learnMoreCors: 'CORSについて詳しく',
      corsAllowedOrigins: '許可されたドメイン',
      corsAllowedOriginsDesc:
        'API TesterとAPI Diffは、これらのドメインへのリクエストを拡張機能経由で送信します。リストから削除しても、Chromeで拡張機能に与えた権限は変わりません。',
      corsClearAllowlist: 'すべて削除',
      corsRemoveOrigin: '{origin}を削除',
      corsNoAllowedOrigins:
        '許可されたドメインはありません。ブラウザがリクエストをブロックしたときに、そのドメインを許可できます。',
      bodyNone: 'なし',
      bodyRaw: 'raw',
      bodyJson: 'JSON',
      bodyUrlencoded: 'x-www-form-urlencoded',
      bodyFormData: 'form-data',
      validJson: '有効なJSON',
      invalidJson: '無効なJSON',
      formatJson: 'フォーマット',
      minifyJson: '圧縮',
      addText: '+ テキストを追加',
      addFile: '+ ファイルを追加',
      chooseFile: 'ファイルを選択',
      responseBody: 'ボディ',
      responseHeaders: 'ヘッダー',
      viewTree: 'ツリー',
      viewPretty: '整形',
      viewRaw: '生データ',
      downloadBinary: 'ダウンロード',
      binaryResponse: 'バイナリレスポンス',
      sendingRequest: 'リクエスト送信中…',
      sendRequestToSee: 'リクエストを送信してレスポンスを確認してください',
      viaMethod: 'via {method}',
      // Error messages
      errorTimeout: '{ms}ms後にリクエストがタイムアウトしました',
      errorCancelled: 'リクエストをキャンセルしました',
      errorCors:
        'リクエストが失敗しました。CORS制限による可能性があります。Extensionモードをお試しください。',
      errorNetwork: 'ネットワークエラー',
      errorUnknown: '不明なエラーが発生しました',
      errorPermissionDenied:
        '{origin}の権限が拒否されました。権限を付与してから再試行してください。',
      errorExtension: 'Extensionリクエストが失敗しました',
      rename: '名前を変更',
      openInYamlConverter: 'YAML Converterで開く',
      processing: '処理中…',
      delete: '削除',
      requestName: 'リクエスト名',
      requestBody: 'リクエストボディ',
      noBody: 'このリクエストにはボディがありません',
      fieldText: 'テキスト',
      fieldFile: 'ファイル',
      noFile: 'ファイル未選択',
      bodyType: '形式',
      curlApplied: 'cURLコマンドをリクエストに反映しました',
      curlFilesLeftOut:
        'Webページからは開けないため、次のフィールドのファイルを除きました: {names}。ボディで追加し直してください。',
      curlFailed: 'cURLコマンドを解析できませんでした: {message}',
      pasteAsUrl: 'URLとして貼り付け',
      // Include Cookies option
      includeCookies: 'クッキーを含める',
      includeCookiesTooltip:
        'リクエストにブラウザのクッキーを含めます。有効にすると、対象ドメインに保存されているブラウザクッキーがリクエストと一緒に自動的に送信されます。',
    },
    apiDiff: {
      description:
        '2つのAPIエンドポイントを同時に呼び出し、JSONレスポンスの差異をハイライトします。',
      domainA: 'ドメイン A',
      domainB: 'ドメイン B',
      execute: '実行',
      comparison: '比較結果',
      nothingToCompare:
        'リクエストを実行すると、両方のドメインのレスポンスを比較します。',
      responsesIdentical: 'レスポンスは同一です',
      responsesDifferent: 'レスポンスが異なります',
      noFieldDiffers:
        '値の異なるフィールドはありません。オブジェクトのキーの順序は比較しません。',
      onlyStatusDiffers: 'ボディは同じで、ステータスだけが異なります。',
      bodyMissing: 'ボディのないレスポンスがあるため、比較できません。',
      resizeTable: '比較結果の高さを変更',
      tableShorter: '比較結果を低くする',
      tableTaller: '比較結果を高くする',
      compareInTextDiff: 'Text Diffで比較',
      path: 'パス',
      valueA: '値 A',
      valueB: '値 B',
      noResponseYet: 'まだレスポンスがありません',
      notValidJson:
        'レスポンスは有効なJSONではありません。Rawタブで内容を確認してください。',
      viaExtension: '拡張機能経由',
      viaDirect: '直接リクエスト',
      viewTree: 'ツリー',
      viewPretty: '整形',
      includeCookies: 'Cookieを含める',
      includeCookiesTooltip:
        '拡張機能経由のリクエスト時にブラウザのCookieを含めます。現在のブラウザセッションのCookieがリクエストと共に送信されます。',
      parameters: 'パラメータ',
      headers: 'ヘッダー',
      body: 'ボディ (JSON)',
      response: 'レスポンス',
      tabs: {
        body: 'ボディ',
        headers: 'ヘッダー',
        raw: 'Raw',
        curl: 'Curl',
      },
      noHeaders: 'ヘッダーなし',
      noBody: 'ボディなし',
      missing: 'なし',
      timeout: '{seconds}秒以内に応答がなかったため、リクエストを中断しました。',
      preset: {
        title: 'ドメインプリセット',
        open: 'プリセット',
        addNew: '新しいプリセットを追加',
        titlePlaceholder: 'タイトル（例：本番環境）',
        domainPlaceholder: 'https://api.example.com',
        add: '追加',
        selected: 'ドメインを選択しました',
        fillBothFields: 'タイトルとドメインの両方を入力してください',
      },
      validation: {
        pathRequired: 'パスを入力してください',
        domainsRequired: '両方のドメインを入力してください',
      },
      history: {
        title: '履歴',
        empty: '履歴がありません',
        clearAll: 'すべて削除',
        clearQuestion: '履歴をすべて削除しますか？',
        clearWarning: '保存された{count}件のリクエストをすべて削除します。元に戻せません。',
        loaded: '履歴から設定を読み込みました',
        search: '履歴を検索…',
        show: '履歴を表示',
        hide: '履歴を非表示',
        noMatch: '一致する履歴がありません',
        delete: '削除',
      },
    },
    imageStudio: {
      description:
        '画像の切り抜き、サイズ変更、回転、変換を行います。すべての処理はブラウザ内で行われます。',
      dropImageHere: '画像をここにドロップするか、クリックして参照',
      supportedFormats: 'PNG, JPEG, WebP, GIF, BMP対応',
      pasteFromClipboard: 'またはクリップボードから貼り付け (Ctrl/⌘ + V)',
      dropToReplace: '現在の画像を置き換えるにはドロップ',
      unsupportedFormat: 'サポートされていない画像形式',
      fileTooLarge: 'ファイルが大きすぎます。最大サイズは50MBです。',
      failedToLoadImage: '画像の読み込みに失敗しました',
      imageMissing: '先に画像を選択してください。',
      exportFailed: '画像のエクスポートに失敗しました',
      tooLarge:
        'ブラウザが画像を作成できませんでした。サイズを小さくして、もう一度お試しください。',
      copyToClipboard: 'クリップボードにコピー',
      copiedToClipboard: '画像をクリップボードにコピーしました',
      copyFailed: '画像のクリップボードへのコピーに失敗しました',
      crop: {
        title: '切り抜き',
      },
      resize: {
        title: 'サイズ変更',
        quality: '補間品質',
        qualityTooltip: '高品質ほど良い結果が得られますが、時間がかかります',
      },
      rotate: {
        title: '回転 / 反転',
        rotation: '回転',
        rotateLeft: '左に90°回転',
        rotateRight: '右に90°回転',
        flip: '反転',
        horizontal: '水平',
        vertical: '垂直',
        resetTransform: '変換をリセット',
      },
      export: {
        title: 'エクスポート',
        webpNotSupported:
          'お使いのブラウザではWebPエクスポートがサポートされていません',
        quality: '品質',
        qualityTooltip:
          '高品質ほどファイルサイズが大きくなります（JPEG/WebPのみ）',
        smaller: '小さいファイル',
        better: '高品質',
        privacyDescription:
          'すべての処理はブラウザ内で行われます。画像がサーバーにアップロードされることはありません。',
      },
    },
    videoStudio: {
      description:
        '動画のトリミング、カット、切り抜き、サイズ変更、変換を行います。すべての処理はブラウザ内で行われます。',
      dropVideoHere: '動画ファイルをここにドロップするか、クリックして参照',
      supportedFormats: 'MP4, WebM, MOV, AVI, MKV対応',
      dropToReplace: '現在の動画を置き換えるにはドロップ',
      play: '再生',
      pause: '一時停止',
      mute: 'ミュート',
      unmute: 'ミュート解除',
      position: '再生位置',
      unsupportedFormat: 'サポートされていない動画形式',
      fileTooLarge: 'ファイルが大きすぎます。最大サイズは500MBです。',
      failedToLoadVideo: '動画の読み込みに失敗しました',
      videoMissing: '先に動画を選択してください。',
      timeRange: '{min}から{max}までの時間を入力してください。',
      exportInProgress: '動画のエクスポート中です。しばらくお待ちください。',
      thumbnailInProgress: 'サムネイル抽出中です。しばらくお待ちください。',
      leavePageWarning:
        '動画処理中です。このページを離れると処理がキャンセルされます。本当に移動しますか？',
      leavePageTitle: 'ページを離れますか？',
      stayOnPage: 'このページに留まる',
      leavePage: 'ページを離れる',
      cancelProcessingTitle: '処理をキャンセルしますか？',
      cancelProcessingWarning: '動画処理中です。本当にキャンセルしますか？',
      continueProcessing: '続行',
      cancelProcessing: '処理をキャンセル',
      mobileWarning:
        '大きな動画ファイルはモバイルデバイスでパフォーマンスの問題を引き起こす可能性があります。',
      loadingEngine: '動画処理エンジンを読み込み中…',
      preparing: '動画を準備中…',
      processing: '処理中…',
      processingTime: '処理中: {time}',
      finalizing: '出力を完了中…',
      complete: '処理完了',
      exportFailed: '動画のエクスポートに失敗しました',
      engineNotLoaded:
        '動画処理エンジンを読み込めませんでした。接続を確認して、もう一度お試しください。',
      outOfMemory:
        'ブラウザのメモリが不足しています。小さい動画を使うか、ほかのタブを閉じてください。',
      processingCancelled: '動画処理がキャンセルされました',
      thumbnail: {
        title: 'サムネイル抽出',
        description: '動画から1フレームを画像ファイルとして抽出します。',
        extractAt: '抽出位置',
        timeTooltip: 'サムネイルフレームを抽出する時間位置',
        start: '開始',
        end: '終了',
        quickSelect: 'クイック選択',
        format: '出力形式',
        extractButton: 'サムネイル抽出',
        extractFailed: 'サムネイル抽出に失敗しました',
        noFrame: 'この位置には映像がありません。別の時間を選択してください。',
      },
      trim: {
        title: 'トリミング',
        startTime: '開始時間',
        startTooltip: '保持する動画セグメントの開始位置',
        endTime: '終了時間',
        endTooltip: '保持する動画セグメントの終了位置',
        outputDuration: '出力時間',
        originalDuration: '元の時間',
        selectAll: 'すべて選択',
        first30s: '最初の30秒',
        last30s: '最後の30秒',
      },
      cut: {
        title: 'セグメント削除',
        segmentsToRemove: '削除するセグメント',
        addSegment: 'セグメント追加',
        segment: 'セグメント{number}',
        removeSegment: 'セグメント{number}を削除',
        length: '長さ: {time}',
        noSegments:
          'セグメントが追加されていません。「セグメント追加」をクリックして動画の一部を削除してください。',
        nothingLeft:
          '削除するセグメントが動画全体を占めているため、エクスポートする内容がありません。',
      },
      crop: {
        title: '切り抜き',
      },
      resize: {
        title: 'サイズ変更',
      },
      export: {
        title: 'エクスポート',
        quality: '品質プリセット',
        qualityTooltip:
          '高品質ほどファイルサイズが大きくなり、処理に時間がかかります',
        privacyDescription:
          'すべての処理はWebAssemblyを使用してブラウザ内で行われます。動画がサーバーにアップロードされることはありません。',
        performanceDescription:
          '動画処理は計算負荷が高いです。大きなファイルは処理に数分かかる場合があります。',
      },
    },
    sql: {
      description:
        'SQLを整形または圧縮します。MyBatisのプレースホルダーはそのまま残し、MyBatis、Hibernate(JPA)、p6spyのログの値をSQLに戻します。',
      restore: 'ログから復元',
      dialect: 'データベース',
      dialectTooltip: '引用符、コメント、演算子の規則はデータベースごとに異なります。',
      formatResult: '結果を整形',
      tab: 'タブ',
      keywordCase: 'キーワード',
      upper: '大文字',
      lower: '小文字',
      preserve: 'そのまま',
      sqlInput: 'SQL入力',
      logInput: 'SQLログ、または?を含むSQL',
      parametersInput: 'パラメータの個別入力',
      parametersTooltip:
        'ログ欄にない値を入れます。MyBatisは値(型)の形式で、nullには型を付けません。Hibernateはbinding parameterの行を入れます。',
      sqlPlaceholder: 'SELECT * FROM users WHERE id = #{id}',
      logPlaceholder:
        '==>  Preparing: SELECT * FROM users WHERE id = ?\n==> Parameters: 1(Long)\n\norg.hibernate.SQL : SELECT * FROM users WHERE id = ?\nbinding parameter (1:BIGINT) <- [1]',
      parametersPlaceholder: '1(Long), kim(String), null',
      notForQueries:
        '結果は確認とデバッグ用です。クエリを安全に組み立てる方法ではないため、プログラムでは引き続きパラメータをバインドしてください。',
      failed: 'SQLを処理できませんでした',
      line: '{line}行目',
      statement: 'SQL {number}（{line}行目）',
      checkStatements: '確認が必要なSQL',
      problem: {
        unclosed:
          '引用符またはコメントが閉じていません。閉じるか、正しいデータベースを選んでください。',
        xmlTags:
          '<if>や<foreach>などのマッパーXMLのタグが含まれています。このツールはタグを評価しません。タグを削除するか、ログのSQLを使ってください。',
        syntax:
          'フォーマッターがこの部分の構文を読めませんでした。括弧と選択したデータベースを確認してください。',
        notPreserved:
          '整形するとこの部分の意味が変わる可能性があるため、結果を出していません。この部分を除いて整形してください。',
        isLog: '通常のSQLではなくSQLのログです。',
      },
      issue: {
        countMismatch:
          'SQLのパラメータは{expected}個ですが、値は{found}個です。',
        commentHidesRest:
          'ログのSQLは1行なので、--コメントより後ろがすべてコメントになります。コメントを削除してやり直してください。',
        missingParameters: 'パラメータ{expected}個分の値がありません。',
        missingStatement: 'この値に対応するSQLがありません。MyBatisのPreparing行かorg.hibernate.SQLの行が必要です。',
        missingBindings: 'パラメータ{expected}個分の値がありません。logging.level.org.hibernate.orm.jdbc.bind=traceを設定してください（Hibernate 5はlogging.level.org.hibernate.type.descriptor.sql=trace）。',
        unreadableValues:
          '値を読み取れません。MyBatisの値は値(型)またはnullの形式にしてください。',
        ambiguousValues:
          '値にカンマや型の表記が含まれる可能性があり、複数の読み方ができます。値を1つずつ確認してください。',
        unclearPair:
          'どの値がこのSQLのものかログからは分からないため、個数と順序で対応させました。',
        notInLog:
          'ログには{type}型オブジェクトの参照だけがあり、内容はありません。',
        notFormatted: '整形できなかったため、元の形のまま表示します。',
        enumName: '{type}: ログには保存される数値ではなくenumの名前だけがあります。名前を数値に置き換えてください。',
        noFraction: 'ログのこの日時には秒未満の値がありません。',
        unbound:
          'ログに値がないパラメータ（{expected}個）は?のまま残します。Hibernate 5はlimitとoffsetの値をログに出力しません。',
      },
    },
    propertiesYaml: {
      description:
        '.propertiesとYAMLを、Spring Bootの読み方に従って相互に変換します。値やキーの意味が変わりうる箇所は警告します。',
      toYaml: 'Properties → YAML',
      toProperties: 'YAML → Properties',
      swap: '入力と結果を入れ替え',
      asciiOnly: '\\uXXXXで書く',
      asciiOnlyTooltip:
        'キーと値にあるASCII以外の文字を\\uXXXXで書きます。Spring Bootは.propertiesファイルを既定でISO-8859-1として読むためです。コメントはそのまま残します。',
      propertiesInput: 'Properties入力',
      propertiesOutput: 'Properties出力',
      yamlInput: 'YAML入力',
      yamlOutput: 'YAML出力',
      propertiesPlaceholder: 'server.port=8080',
      yamlPlaceholder: 'server:\n  port: 8080',
      failed: '変換できませんでした',
      line: '{line}行目',
      checkResult: '確認が必要な行',
      problem: {
        badUnicode:
          '{detail}は不完全です。\\uの後には16進数が4桁必要です。',
        rootNotMap:
          'Springの設定では、文書の最上位はリストや単独の値ではなくキーである必要があります。',
        badKey: 'キーは文字列か数値にしてください。空のキー、リスト、マップは使えません。',
        badAlias:
          '{detail}に入れるデータがありません。アンカーがないか、自分自身を含むか、マップではありません。',
        badTag: 'タグ{detail}は未対応か、値に合いません。',
        tooLarge: 'エイリアスを展開すると値が200,000個を超えます。',
      },
      warning: {
        duplicateKey:
          '同じマップで{key}が複数回定義されています。Spring BootはこのYAMLでは起動しません。結果には最後の値を使っています。',
        repeatedName: '{key}が複数回定義されています。最後の値を使います。',
        inputNotAscii:
          'ASCII以外の文字が最初に出てくる行です。Spring Bootは.propertiesファイルを既定でISO-8859-1として読むため、現在のプログラムでは文字化けします。YAMLには見えているとおりに書きます。',
        outputNotAscii:
          'ASCII以外の文字が最初に出てくる行です。Spring Bootは.propertiesファイルを既定でISO-8859-1として読むため、文字化けします。「\\uXXXXで書く」をオンにしてください。',
        valueAndParent:
          '{key}には値があり、下位のキーもあります。Springが両方をバインドできない場合があります。',
        listGap:
          '{key}の番号に抜けがあるため、YAMLのリストにはしていません。Springは番号の抜けたリストをバインドできません。',
        mixedList:
          '{key}には番号とほかのキーが混在しているため、YAMLのリストにはしていません。',
        separatorIgnored:
          '上または下の行が同じ文字で始まるコメントなので、この---は文書を区切りません。',
        versionsDiffer:
          '{key}: Spring Boot（YAML 1.1）は{value}を{read}と読みますが、YAML 1.2は{other}と読みます。文字列なら引用符で囲んでください。',
        valueChanged:
          '{key}: {value}は{read}と読まれます。文字列なら引用符で囲んでください。',
        date: '{key}: Spring Bootは{value}を文字列として読みますが、ほかのYAML 1.1パーサーは日付として読みます。',
        keyRead:
          'キー{key}は文字列ではないため、Springでは{read}という名前になります。名前を保つには引用符で囲んでください。',
        aliasExpanded: '{key}: エイリアス{value}をデータのコピーに置き換えました。',
        mergeExpanded: 'マージキー<<をデータのコピーに置き換えました。',
        emptyList:
          '{key}: propertiesには空のリストがありません。Springは空の値として読みます。',
        emptyMap:
          '{key}: propertiesには空のマップがありません。Springは空の値として読みます。',
        commentMoved:
          'Spring Bootはコメントと隣り合う区切り行を無視するため、{key}のコメントをその下に移しました。',
      },
    },
    apiBurstTest: {
      description: 'シンプルなブラウザベース負荷テストツール',
      run: '実行',
      stop: '停止',
      reset: 'リセット',
      running: '実行中…',
      target: 'ターゲット',
      urlPlaceholder: 'https://api.example.com/endpoint',
      method: 'メソッド',
      params: 'パラメータ',
      addParam: 'パラメータ追加',
      maxParamsReached: '最大パラメータ数に達しました',
      loadConfig: '負荷設定',
      http2Mode: 'HTTP/2モード',
      concurrency: '同時接続数',
      loadMode: '負荷モード',
      mode: {
        requests: 'リクエスト数',
        duration: '期間',
      },
      requestsCount: '総リクエスト数',
      duration: '期間',
      seconds: '秒',
      maxRequests: '最大:',
      maxDuration: '最大:',
      concurrencyLimit: '(最大: {n})',
      rateLimit: { label: 'レート制限', none: 'なし', global: 'グローバル', perWorker: 'ワーカーごと' },
      qps: 'req/s',
      rpsUnit: 'req/s',
      timeoutSeconds: 'タイムアウト',
      // Cookie option
      includeCookies: 'Cookie',
      includeCookiesTooltip: 'リクエストにCookieを含めます。Chrome拡張機能が接続されている場合のみ利用可能です。認証が必要なエンドポイントのテストに便利です。',
      tooltip: {
        http2Mode:
          'HTTP/2マルチプレクシングを有効にして高い同時接続数をサポート。ターゲットサーバーがHTTP/2をサポートしている必要があります。',
        concurrency:
          '同時に送信される並列リクエスト数。値が高いほど負荷が増します。',
        loadModeRequests:
          '固定された総リクエスト数を送信します。すべてのリクエストが完了するとテストが終了します。',
        loadModeDuration:
          '固定された期間中、継続的にリクエストを送信します。時間が経過するとテストが終了します。',
        rateLimitNone: 'レート制限なし。可能な限り高速でリクエストを送信します。',
        rateLimitGlobal:
          'すべてのワーカー全体で1秒あたりの総リクエスト数を制限します。一貫したスループットを提供します。',
        rateLimitPerWorker:
          '各同時ワーカーがこのレートに制限されます。総QPS = ワーカー数 × レート。',
        timeout:
          '各リクエストの完了を待つ最大時間。これを超えるリクエストはタイムアウトエラーとしてマークされます。',
        p50: '50パーセンタイル（中央値）。リクエストの半分がこれより速く完了しました。',
        p90: '90パーセンタイル。リクエストの90%がこれより速く完了しました。',
        p95: '95パーセンタイル。リクエストの5%だけがこれより長くかかりました。一般的なSLA指標です。',
        p99: '99パーセンタイル。リクエストの1%だけがこれより長くかかりました。テールレイテンシを捉えます。',
        rps: '1秒あたりのリクエスト数。スループット測定 - 毎秒完了したリクエスト数。',
        errorRate: '失敗したリクエストの割合（タイムアウト、ネットワークエラー、HTTP 4xx/5xx）。',
        bodyHandling: 'レスポンスボディの処理方法。パフォーマンスとメモリ使用量に影響します。',
        networkTiming: 'Resource Timing APIからのネットワークタイミング。Timing-Allow-Originヘッダーのないクロスオリジンリクエストでは利用できない場合があります。',
        protocol: '検出されたHTTPプロトコル（h2、http/1.1、h3）。クロスオリジンはTiming-Allow-Originヘッダーが必要。',
        stalledTime: 'リクエストが送信される前にブラウザキューで待機した時間。高い値は接続プール飽和を示します。',
      },
      bodyHandling: {
        label: 'レスポンスボディ',
        cancel: 'スキップ',
        stream: 'ストリーム',
        full: 'フル',
        cancelDesc: 'ボディダウンロードを完全にスキップ（最速、最小メモリ）',
        streamDesc: 'テキストデコードなしでボディサイズを読み取り（中間）',
        fullDesc: 'フルボディを読み取りデコード（最遅、最も正確なサイズ）',
      },
      headers: 'ヘッダー',
      addHeader: 'ヘッダー追加',
      maxHeadersReached: '最大ヘッダー数に達しました',
      body: {
        label: 'ボディ',
        placeholder: 'リクエストボディ…',
        notSupported: 'GET/HEADリクエストではボディは使用できません',
        raw: 'Raw',
        json: 'JSON',
        form: 'Form',
        rawHint: 'プレーンテキストボディ',
        jsonHint: 'JSON形式（Content-Typeを自動設定）',
        formHint: 'URLエンコードフォームデータ（key=value&…）',
      },
      results: {
        summary: '概要',
        details: '詳細',
        totalRequests: '合計',
        rps: 'RPS',
        p95Latency: 'p95',
        errorRate: 'エラー',
        histogram: '応答時間ヒストグラム',
        latencyDistribution: 'レイテンシ分布',
        statusCodes: 'ステータスコード分布',
        errors: 'エラー分析',
        noData: 'データなし',
        noErrors: 'エラーなし',
        perSecond: '/秒',
        withinDuration: '{duration}以内',
        avg: '平均',
        min: '最小',
        max: '最大',
        // Detailed summary
        detailedSummary: 'テスト概要',
        totalTime: '合計時間',
        fastest: '最速',
        slowest: '最遅',
        average: '平均',
        requestsPerSec: '平均RPS',
        totalData: '合計データ',
        successFailure: '成功 / 失敗',
        startTime: '開始',
        endTime: '終了',
        peakRps: 'ピークRPS',
      },
      // Time series graphs
      graph: {
        rps: 'RPS推移',
        latency: 'レイテンシ推移',
      },
      errors: {
        type: 'エラータイプ',
        count: '件数',
        percentage: '%',
        total: '合計',
        timeout: 'タイムアウト',
        cors: 'CORSブロック',
        network: 'ネットワークエラー',
        aborted: '中断',
        http4xx: 'HTTP 4xx',
        http5xx: 'HTTP 5xx',
      },
      error: {
        concurrencyExceedsRequests: '同時リクエスト数が総リクエスト数を超えることはできません',
        bodyTooLarge: 'ボディが1MBを超えています。短くしてから実行してください。',
        runFailed: 'テストを実行できませんでした。設定を確認して、もう一度お試しください。',
      },
      export: { json: 'JSON', csv: 'CSV', copySummary: '概要をコピー', copyHeyCommand: 'hey CLIコマンドをコピー' },
      warning: {
        responsibleUse: '責任ある使用について',
        responsibleUseDesc:
          'このツールは、所有または明示的な許可があるAPIのテスト用です。無許可の負荷テストは利用規約または法律に違反する可能性があります。すべてのリクエストはブラウザから発信され、IPがターゲットサーバーに公開されます。',
        highConcurrency: '高い同時接続数はブラウザとターゲットサーバーに影響を与える可能性があります',
        largeRequests: '大量のリクエストです。このエンドポイントをテストする権限があることを確認してください。',
        longDuration: '長時間のテストです。ブラウザのメモリ使用量を監視してください。',
        highQps: '高いQPSはブラウザまたはネットワークで制限される可能性があります',
        browserLimitations: 'ブラウザベースの制限',
        maxConnections: 'HTTP/1.1: 最大{max}接続 | HTTP/2モード: 最大{maxHttp2}（サーバーサポート必要）',
        performanceGap: '⚠️ CLIツール（hey, wrk, ab）と比較して5倍以上の性能差 - 簡易確認のみに使用',
        tabHidden: 'テストの実行が遅くなっています - タブが非表示',
        tabHiddenDesc: 'テストは続行されますが、ブラウザはバックグラウンドタブを制限します。正確な結果を得るために、このタブを表示状態に保ってください。',
        preflightWarning: 'CORS Preflight警告',
        preflightDesc: 'これらの設定はOPTIONS preflightリクエストを発生させ、レイテンシが2倍になります:',
        preflightMethod: 'HTTPメソッド "{method}" がpreflightを引き起こします',
        preflightAuth: 'Authorizationヘッダーがpreflightを引き起こします',
        preflightHeader: 'カスタムヘッダー "{header}" がpreflightを引き起こします',
        preflightContentType: 'Content-Type "{type}" がpreflightを引き起こします',
        preflightJsonBody: 'JSONボディのContent-Type "{type}" がpreflightを引き起こします',
        preflightCountOne: '{count}件の設定がpreflightを引き起こします',
        preflightCount: '{count}件の設定がpreflightを引き起こします',
        preflightTip: 'ヒント: preflightを避けるには、シンプルなリクエスト（GET/POSTとtext/plain）を使用するか、CORS-freeリクエストにはChrome拡張機能を使用してください。',
      },
      networkTiming: {
        title: 'ネットワークタイミング',
        protocol: 'プロトコル',
        protocolUnknown: '不明',
        protocolNote: '(Timing-Allow-Origin必要)',
        avgNetworkLatency: '平均ネットワークレイテンシ',
        avgStalled: '平均キュー時間',
        sampleCount: 'タイミングサンプル',
        noData: 'ネットワークタイミング利用不可',
        noDataNote: 'クロスオリジンリクエストはTiming-Allow-Originヘッダーが必要',
        toolLatency: 'ツールレイテンシ',
        toolLatencyNote: '(ブラウザキュー時間を含む)',
        highQueueTime: 'キュー時間が長くなっています',
        limitedData: '(データに制限あり - Timing-Allow-Originなし)',
      },
      acknowledgment: {
        title: '確認が必要',
        subtitle: 'テスト前に確認してください',
        warning: '無許可の負荷テストは違法であり、利用規約に違反する可能性があります。',
        permission: 'このエンドポイントをテストする権限があります',
        ipVisible: '私のIPアドレスからリクエストが送信されることを理解しています',
        confirm: '理解しました、テスト実行',
      },
      emptyState: 'ターゲットURLを設定してテストを実行してください',
      toRun: 'テスト実行',
    },
  },
  meta: {
    home: {
      title: '開発者向けオンラインツール集',
      description:
        'JSON整形、UNIXタイムスタンプやBase64の変換、正規表現とAPIのテスト、JWTのデコードに。入力内容はブラウザ内で処理します。',
    },
    json: {
      title: 'JSON整形・検証・ビューア',
      description:
        'JSONを見やすく整形し、構文エラーをチェックします。ツリー表示、検索、キーの並べ替え、圧縮に対応。結果はコピーやダウンロードができます。',
    },
    url: {
      title: 'URLエンコード・デコード',
      description:
        '日本語や記号を含む文字列をURLエンコードし、%E3のような文字列は元の文字にデコードします。スペースを+に変換する設定もあります。',
    },
    base64: {
      title: 'Base64エンコード・デコード',
      description:
        'テキストをBase64にエンコード、Base64をテキストにデコードします。日本語や絵文字（UTF-8）とURLセーフ形式に対応しています。',
    },
    time: {
      title: 'UNIXタイムスタンプ変換',
      description:
        '秒・ミリ秒のUNIX時間（エポック秒）を日時に、ISO 8601の日時をUNIX時間に変換します。日本時間やUTCなどをまとめて表示します。',
    },
    yaml: {
      title: 'YAML・JSON相互変換',
      description:
        'YAMLからJSON、JSONからYAMLへ変換します。YAMLの構文エラーは行番号付きで表示。ファイルの読み込みと結果のダウンロードもできます。',
    },
    diff: {
      title: 'テキスト比較・差分チェック',
      description:
        '2つのテキストを比較し、追加・削除・変更された箇所を文字単位で表示します。左右に並べた表示と統合表示、空白や大文字小文字の無視に対応。',
    },
    cron: {
      title: 'cron式の解析・次回実行日時',
      description:
        'cron式の意味を日本語で説明し、次回以降の実行日時を一覧表示します。UNIX、Quartz、AWS、Kubernetes、Jenkinsの書式に対応。',
    },
    hash: {
      title: 'SHA256・MD5ハッシュ生成',
      description:
        'テキストや100MBまでのファイルのMD5、SHA-1、SHA-256、SHA-512を計算します。HMAC署名の生成と検証もできます。',
    },
    uuid: {
      title: 'UUID・ULID生成ツール',
      description:
        'ランダムなUUID v4、時刻順に並ぶUUID v7、ULIDを生成します。一度に100個まで作成でき、大文字・小文字を選んでまとめてコピーできます。',
    },
    password: {
      title: 'ランダムパスワード生成',
      description:
        '4〜128文字のパスワードをランダムに生成します。英大文字・小文字、数字、記号を選び、紛らわしい文字を除外できます。強度も表示します。',
    },
    urlParser: {
      title: 'URL解析・クエリパラメータ分解',
      description:
        'URLをプロトコル、ホスト、パス、クエリパラメータ、フラグメントに分解します。デコード後の値と元の値を確認し、項目ごとにコピーできます。',
    },
    regex: {
      title: '正規表現テスト・チェッカー',
      description:
        'JavaScriptの正規表現を入力すると、一致した箇所をすぐに強調表示します。キャプチャグループや名前付きグループ、置換結果も確認できます。',
    },
    jwtDecoder: {
      title: 'JWTデコード・署名検証',
      description:
        'JWTのヘッダーとペイロードをデコードし、有効期限を確認します。HMACの秘密鍵、またはRSA・ECDSAの公開鍵で署名も検証できます。',
    },
    jwtEncoder: {
      title: 'JWT生成・エンコード',
      description:
        'ヘッダーとペイロードを入力し、HS256、HS384、HS512で署名したJWTを作成します。トークンはブラウザ内で生成されます。',
    },
    stringLength: {
      title: '文字数カウント・バイト数計算',
      description:
        'スペースを含む文字数と除いた文字数、単語数、行数、UTF-8のバイト数を数えます。貼り付けのほか、ファイルやURLからも読み込めます。',
    },
    curl: {
      title: 'curlコマンド解析',
      description:
        'curlコマンドを貼り付けると、メソッド、URL、ヘッダー、Cookie、ボディに分けて表示します。値をコピーしたり、API Testerで開いたりできます。',
    },
    apiTester: {
      title: 'APIテスト・HTTPクライアント',
      description:
        'ブラウザからGET、POST、PUT、PATCH、DELETEリクエストを送信し、JSONレスポンスを確認できます。curlの貼り付けと履歴に対応。',
    },
    apiDiff: {
      title: 'APIレスポンス比較・差分',
      description:
        '同じリクエストを2つのドメインに送り、JSONレスポンスを並べて比較します。値の違いや片方にしかない項目を強調表示します。',
    },
    imageStudio: {
      title: '画像リサイズ・切り抜き・変換',
      description:
        '画像の切り抜き、リサイズ、回転をして、PNG、JPEG、WebPで保存できます。画像はアップロードされず、ブラウザ内で処理されます。',
    },
    videoStudio: {
      title: '動画トリミング・変換',
      description:
        '動画の必要な部分だけを切り出し、画面の切り抜きやサイズ変更をしてMP4やWebMで保存します。アップロード不要でブラウザ内で処理します。',
    },
    sql: {
      title: 'SQL整形・MyBatis・JPA',
      description:
        'SQLを整形・圧縮。MyBatis、Hibernate(JPA)、p6spyのログの?に値を入れて読みやすいSQLに戻します。',
    },
    propertiesYaml: {
      title: 'Properties・YAML変換',
      description:
        'Spring Bootのapplication.propertiesとYAMLを相互に変換。コメントを残し、値の読み方が変わる場合は警告します。',
    },
    apiBurstTest: {
      title: 'API負荷テストツール',
      description:
        '自分のAPIに対して、ブラウザから簡単な負荷テストを実行します。秒間リクエスト数、p50〜p99の応答時間、ステータスコード、エラーを表示。',
    },
  },
  ads: {
    label: '広告',
  },
} as const satisfies I18nResource;
