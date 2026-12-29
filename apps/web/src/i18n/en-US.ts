// English (en-US) - Source of Truth
export const enUS = {
  common: {
    copy: 'Copy',
    copyItem: 'Copy {name}',
    copyAll: 'Copy All',
    copied: 'Copied!',
    copyFailed: 'Failed to copy',
    paste: 'Paste',
    clear: 'Clear',
    reset: 'Reset',
    share: 'Share',
    actions: 'Actions',
    error: 'Error',
    loading: 'Loading',
    download: 'Download',
    downloaded: 'Downloaded!',
    downloadJson: 'Download JSON',
    upload: 'Upload',
    changeFile: 'Change File',
    export: 'Export',
    import: 'Import',
    save: 'Save',
    cancel: 'Cancel',
    confirm: 'Confirm',
    close: 'Close',
    minimize: 'Minimize',
    expand: 'Expand',
    search: 'Search',
    filter: 'Filter',
    apply: 'Apply',
    ok: 'OK',
    yes: 'Yes',
    no: 'No',
    resetTool: 'Reset Tool',
    shareState: 'Share State',
    input: 'Input',
    output: 'Output',
    result: 'Result',
    options: 'Options',
    encode: 'Encode',
    decode: 'Decode',
    convert: 'Convert',
    format: 'Format',
    minify: 'Minify',
    validate: 'Validate',
    generate: 'Generate',
    parse: 'Parse',
    indent: 'Indent',
    spaces2: '2 spaces',
    spaces4: '4 spaces',
    copiedResult: 'Result copied.',
    copiedToClipboard: 'Copied to clipboard',
    fullscreen: 'Fullscreen',
    exitFullscreen: 'Exit Fullscreen',
    processingLargeData: 'Processing large data...',
    workerTimeout:
      'Processing took longer than {seconds} seconds and was stopped. The input may be too large.',
    workerCrash: 'Background processing stopped unexpectedly. Please try again.',
    noDataFound: 'No data found',
    moreItems: 'And {count} more',
    invalidInput: 'Invalid input',
    // File operations
    fileDownloadSuccess: 'File downloaded successfully',
    fileDownloadFailed: 'Failed to download file',
    fileTooLarge: 'File is too large. Maximum size is {size}MB',
    fileLoadedSuccess: 'File "{name}" loaded successfully',
    fileReadFailed: 'Failed to read file',
    loadingFile: 'Loading file...',
    accepted: 'Accepted',
    allTextFiles: 'All text files',
    max: 'Max',
    chooseFile: 'Choose File',
    fileTypeNotAccepted: 'File type not supported. Accepted: {types}',
    allFiles: 'All files',
    // Fields
    numberRange: 'Enter a whole number from {min} to {max}.',
    decimalRange: 'Enter a number from {min} to {max}.',
    secretKey: {
      show: 'Show key',
      hide: 'Hide key',
      remember: 'Remember the key in this browser',
      notRemembered:
        'The key is not saved. It is gone when you reload or close the page.',
      remembered:
        'The key is saved unencrypted in this browser until you turn this off or press “Reset Tool”.',
      legacyTitle: 'Your saved key has been removed from the browser',
      legacy:
        'An earlier version saved it here unencrypted. You can still use it until you reload or close the page. To keep it, turn on “Remember the key in this browser”.',
    },
    // Shared controls
    selectPlaceholder: 'Select...',
    resizePanels: 'Resize panels',
    resizeEditor: 'Resize editor',
    dragToResize: 'Drag to resize',
    dragToResizeOrReset: 'Drag to resize, double-click to reset',
    moveDividerLeft: 'Move divider left',
    moveDividerRight: 'Move divider right',
    makeEditorShorter: 'Make editor shorter',
    makeEditorTaller: 'Make editor taller',
    jsonItems: '{count} items',
    jsonKeys: '{count} keys',
    // Share/clipboard
    shareLinkCopied: 'Share link copied.',
    unableToCopyShareLink: 'Unable to copy share link.',
    sharedSuccessfully: 'Shared successfully.',
    unableToShare: 'Unable to share.',
    sharedUrlInvalid: 'Shared URL is invalid. Restoring default state.',
    unableToCopy: 'Unable to copy to clipboard.',
    // Loading parts of the app
    toolLoadFailed: 'This tool could not be loaded.',
    toolLoadFailedHint:
      'Check your connection and try again. If that does not help, reload the page.',
    languageLoadFailed:
      'The language could not be loaded. Check your connection and try again. If that does not help, save your work and reload the page.',
    tryAgain: 'Try again',
    reloadPage: 'Reload page',
    changeNotSaved:
      'Your browser could not save this change. It is kept until you reload or close this page.',
    storedDataKept:
      'The data saved here earlier cannot be read, so it was not replaced. New changes are kept until you reload or close this page. To save again, delete the old data in the “Local storage manager”.',
    openInJsonViewer: 'Open in JSON Viewer',
    // Rows of parameters and headers
    keyValue: {
      key: 'Key',
      value: 'Value',
      parameter: 'Parameter',
      header: 'Header',
      add: 'Add',
      remove: 'Remove',
      empty: '(empty)',
      disabled: 'disabled',
    },
    // Request tools
    request: {
      method: 'Method',
      url: 'URL',
      urlMissing: 'Enter the URL of the request.',
      urlInvalid: 'Enter a complete URL that starts with http:// or https://.',
      stop: 'Stop',
      response: 'Response',
    },
    undo: 'Undo',
    // Pipeline/Processing
    enable: 'Enable',
    disable: 'Disable',
    processing: 'Processing...',
    copying: 'Copying...',
    help: 'Help',
    details: 'Details',
    mode: 'Mode',
    view: 'View',
    moreActions: 'More actions',
    editorTabHint: 'To leave the editor, press Escape and then Tab.',
    load: 'Load',
    // Common options for Image/Video Studio
    aspectRatio: {
      free: 'Free',
      square: 'Square',
      custom: 'Custom',
    },
    resizeMode: {
      contain: 'Contain',
      containDesc: 'Fit within bounds, may have padding/letterbox',
      cover: 'Cover',
      coverDesc: 'Fill bounds, may crop edges',
      stretch: 'Stretch',
      stretchDesc: 'Ignore aspect ratio',
    },
    quality: {
      low: 'Low (Fast)',
      medium: 'Medium',
      high: 'High (Best)',
    },
    // Image Studio and Video Studio
    studio: {
      pipeline: 'Pipeline',
      stepsOn: 'Steps on: {count}',
      resetPipeline: 'Reset pipeline settings',
      runExport: 'Run & Export',
      preview: 'Preview',
      aspectRatio: 'Aspect Ratio',
      aspectRatioHelp: 'The selection keeps this ratio of width to height.',
      ratioWidth: 'Ratio width',
      ratioHeight: 'Ratio height',
      width: 'Width (px)',
      height: 'Height (px)',
      selectAll: 'Select All',
      cropHint:
        'Drag the selection in the preview, or move it with the arrow keys: by 1 pixel, with Shift by 10.',
      moveSelection: 'Move selection',
      corner: {
        nw: 'Top left corner of the selection',
        ne: 'Top right corner of the selection',
        sw: 'Bottom left corner of the selection',
        se: 'Bottom right corner of the selection',
      },
      lockAspect: 'Lock aspect ratio',
      resizeMode: 'Resize Mode',
      resizeModeHelp: 'How to handle aspect ratio differences',
      resizePresets: 'Common sizes',
      useOriginal: 'Use original ({size})',
      format: 'Format',
      suffix: 'File Name Suffix',
      suffixHelp: 'Text to append to the original filename',
      outputFileName: 'Output File Name',
    },
    // Chrome Extension Status (shared across tools)
    extension: {
      checking: 'Checking...',
      notConnected: 'Not Connected',
      permissionRequired: 'Permission Required',
      connected: 'CORS Bypass Ready',
      tooltipChecking: 'Verifying extension connection. Please wait...',
      tooltipNotConnected:
        'Extension not detected. Install the CORS Helper extension to bypass CORS restrictions. Click to retry detection.',
      tooltipPermissionRequired:
        'Extension detected but needs permission for this domain. Click the extension icon and allow access to continue.',
      tooltipConnected:
        'Extension connected and ready! CORS restrictions will be bypassed automatically when needed.',
      install: 'Install Extension',
      installTooltip:
        'Install extension to bypass CORS restrictions. Not needed if the API allows cross-origin requests.',
    },
    videoQuality: {
      fast: 'Fast',
      fastDesc: 'Faster encoding, larger file size',
      balanced: 'Balanced',
      balancedDesc: 'Good balance of speed and quality',
      highQuality: 'High Quality',
      highQualityDesc: 'Best quality, slower encoding',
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
      managePresets: 'Manage Presets',
      privacyNotice:
        'Presets are stored locally in your browser only. They are never sent to any server. Use Export/Import to back up or transfer your presets.',
      saveCurrentSettings: 'Save Current Settings as Preset',
      namePlaceholder: 'Preset name (e.g., "Social Media 1080p")',
      descriptionPlaceholder: 'Description (optional)',
      nameRequired: 'Preset name is required',
      savePreset: 'Save Preset',
      savedPresets: 'Saved Presets',
      noPresets: 'No presets saved yet. Save your first preset above!',
      load: 'Load',
      remove: 'Remove',
      added: 'Preset saved successfully',
      loaded: 'Loaded preset: {name}',
      removed: 'Preset removed',
      clearedAll: 'All presets cleared',
      clearQuestion: 'Clear all presets?',
      clearWarning: 'Saved presets: {count}. All of them are deleted. This cannot be undone.',
      clearAll: 'Clear All',
      exportAll: 'Export all presets to file',
      importAll: 'Import presets from file',
      importSuccess: 'Imported {count} presets successfully',
      importFailed: 'Failed to import presets',
      invalidFormat: 'Invalid file format',
      invalidJson: 'Failed to parse JSON',
    },
  },
  shareModal: {
    title: 'Share {toolName}',
    sensitiveWarningTitle: 'Sensitive Data Warning',
    sensitiveWarningDescription:
      'This tool may contain sensitive information. Only share links with trusted parties. The shared data will be visible to anyone with the link.',
    includedInShareLink: 'Included in share link:',
    excludedUiOnly: 'Excluded (UI-only):',
    notShared: 'not shared',
    footerNote:
      'The share link will be copied to your clipboard. Your input is stored only in the link itself and is not sent to our servers.',
    generateShareLink: 'Generate Share Link',
    copyLink: 'Copy Link',
    urlTooLongTitle: 'Share Link Too Long',
    urlTooLongDescription:
      'The share link is too long ({length} characters, max {maxLength}). Please reduce the input data to create a shareable link.',
    secretsFound: 'Your input seems to contain passwords, keys, tokens or cookies.',
    secretsTitle: 'Secrets found',
    secretsDescription:
      'Without secrets, the link keeps these names and leaves their values empty. Your own input does not change. With secrets, everyone who has the link can read them.',
    tooLongWithSecrets: 'With secrets, the link would be too long.',
    copyWithoutSecrets: 'Copy without secrets',
    copyWithSecrets: 'Copy with secrets',
    shareWithoutSecrets: 'Share without secrets',
    shareWithSecrets: 'Share with secrets',
    secretKind: {
      header: 'header',
      parameter: 'parameter',
      path: 'URL path',
      cookie: 'cookies',
      credentials: 'user name and password',
      body: 'body',
      option: 'cURL option',
      key: 'key',
    },
  },
  pwa: {
    appReadyOffline: 'App is ready to work offline',
    youAreOffline: 'You are currently offline',
    newVersionAvailable: 'New version available',
    newVersionDescription:
      'Update now to get the latest version. Otherwise it is applied the next time you open the app.',
    updateNow: 'Update now',
    updating: 'Updating...',
    later: 'Later',
    installApp: 'Install App',
    installAppDescription:
      'Install this app on your device for quick access and offline use.',
    install: 'Install',
    notNow: 'Not now',
  },
  sidebar: {
    appName: "Yowu's DevTools",
    goToYowuDev: 'Go to yowu.dev',
    favorites: 'Favorites',
    recentTools: 'Recent',
    allTools: 'All Tools',
    suggestFeature: 'Suggest a feature',
    reportBug: 'Report a bug',
    removeFromFavorites: 'Remove from favorites',
    addToFavorites: 'Add to favorites',
    removeToolFromFavorites: 'Remove {tool} from favorites',
    addToolToFavorites: 'Add {tool} to favorites',
    home: 'Home',
    skipToContent: 'Skip to content',
    theme: 'Theme',
    toolOrder: 'Order of tools in the sidebar',
    lightMode: 'Light Mode',
    systemMode: 'System Mode',
    darkMode: 'Dark Mode',
    language: 'Language',
    selectLanguage: 'Select Language',
    settings: 'Settings',
    storageManager: 'Local storage manager',
    storageManagerDescription: 'Inspect or clear saved local data for each menu.',
    storageMenuLabel: 'Menu',
    storageMenuAll: 'All menus',
    storageMenuUnknown: 'general',
    storageGroupCommon: 'Common settings',
    storageGroupShared: 'Shared cache',
    storageGroupTool: 'Tool: {tool}',
    storageGroupLegacy: 'Legacy / other',
    storageSummary: '{count} items · {size}',
    storageKey: 'Key',
    storageValuePreview: 'Preview',
    storageSize: 'Size',
    storageDeleteKey: 'Delete key',
    storageDeleteMenu: 'Delete menu data',
    storageDeleteQuestion: 'Delete saved data?',
    storageDeleteKeyConfirm: 'Delete "{key}"? This action cannot be undone.',
    storageDeleteMenuConfirm: 'Delete all {count} items for "{menu}"? This cannot be undone.',
    storageNoData: 'No local storage entries found.',
    storageEmptyValue: '(empty)',
    storageRefresh: 'Refresh',
    // License info
    license: 'License',
    sourceCode: 'Source',
    noWarranty: 'No Warranty',
    // Sort options
    sortAlphabetical: 'Alphabetical',
    sortAdded: 'Default order',
    sortNewest: 'Newest first',
    // Collapse/Expand
    collapseSidebar: 'Collapse sidebar',
    expandSidebar: 'Expand sidebar',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    // Beta badge
    beta: 'Beta',
    betaTooltip:
      'This feature is experimental and may be unstable. We are actively testing and improving it.',
  },
  commandPalette: {
    navigate: 'Navigate',
    select: 'Select',
    close: 'Close',
  },
  toolSearch: {
    label: 'Search tools',
    example: 'Example: json, hash, compare',
    found: 'Tools found: {count}. Enter opens the first one.',
    empty:
      'No tool found for "{query}". Try another word, for example json or compare.',
    showAll: 'Show all tools',
  },
  toolCategory: {
    convert: 'Convert and format',
    text: 'Text and expressions',
    security: 'Security and generators',
    api: 'API and HTTP',
    media: 'Images and video',
  },
  // One short line per tool, for the home page and the command palette. About 30
  // characters fit into one line of a card.
  toolSummary: {
    json: 'Format, validate, browse JSON',
    url: 'Encode and decode URL text',
    base64: 'Encode and decode Base64',
    time: 'Convert timestamps and dates',
    yaml: 'Convert YAML and JSON',
    diff: 'Compare two texts',
    cron: 'Explain cron, list next runs',
    hash: 'Hash text and files, HMAC',
    uuid: 'Generate UUIDs and ULIDs',
    password: 'Generate random passwords',
    urlParser: 'Split a URL into its parts',
    regex: 'Test patterns, replace text',
    jwtDecoder: 'Read JWTs, verify signatures',
    jwtEncoder: 'Create signed JWTs',
    stringLength: 'Count characters and bytes',
    curl: 'Explain a cURL command',
    apiTester: 'Send HTTP requests',
    apiDiff: 'Compare two API responses',
    imageStudio: 'Crop, resize, convert images',
    videoStudio: 'Trim, crop, convert videos',
    apiBurstTest: 'Measure an API under load',
    sql: 'Format SQL and MyBatis logs',
    propertiesYaml: 'Convert Spring Boot config',
  },
  homepage: {
    intro:
      'Everyday developer tools that process your input in your browser, not on our servers.',
    heroDescription:
      'A privacy-first toolbox for developers who want to keep their data on their own machines. Your input is processed in your browser and never sent to our servers. Open source and auditable, with more than 20 tools including JSON viewer, API tester, cURL parser, regex tester, hash generator, and more. Fast, secure, and trustworthy.',
    whyItExists: 'Why it exists',
    privacyFirst: 'Privacy-first',
    privacyFirstDescription:
      'tools process your input in your browser, and we never collect it. We use Google Analytics for aggregate usage statistics (such as which tool was opened) and Google AdSense for ads.',
    fastEfficient: 'Fast and efficient',
    fastEfficientDescription:
      'Command Palette for quick navigation, file drag & drop support, and Web Workers for handling large datasets without freezing your browser.',
    installablePwa: 'Installable PWA',
    installablePwaDescription:
      'works offline, installs as a standalone app, and automatically updates when new versions are available.',
    openAuditable: 'Open and auditable',
    openAuditableDescription:
      'every line of code is public. You can verify what each tool does and how it processes your data.',
    hostedOn:
      'Hosted on GitHub Pages as a static site. All processing happens in your browser.',
    viewOnGithub: 'View on GitHub',
  },
  tool: {
    json: {
      description:
        'Format, validate, and navigate JSON with tree view and syntax highlighting.',
      inputTitle: 'Input JSON',
      inputPlaceholder: '{"key": "value"}',
      sortKeys: 'Sort keys',
      treeDepth: 'Tree Depth',
      expandAllLevels: 'Expand all levels',
      setToLevel: 'Set to level {n}',
      viewTree: 'Tree',
      viewPretty: 'Pretty',
      viewMinified: 'Minified',
      searchPlaceholder: 'Search...',
      searchPosition: 'Match {position} of {count}',
      searchNoMatch: 'No matches. Try a shorter text.',
      searchPrevious: 'Previous match',
      searchNext: 'Next match',
      inputNotSaved:
        'This input is too large to save in your browser. After a reload you have to open it again.',
      treeView: 'Tree View',
      prettyJson: 'Pretty JSON',
      minifiedJson: 'Minified JSON',
      pasteJsonHint: 'Paste JSON into the input to see the result.',
      processingLargeJson: 'Processing large JSON data...',
      jsonParsingFailed: 'JSON parsing failed',
      copiedJson: 'JSON copied.',
      copyJson: 'Copy JSON',
      copyPrettyJson: 'Copy Pretty JSON',
      copyMinifiedJson: 'Copy Minified JSON',
      copiedPrettyJson: 'Pretty JSON copied.',
      copiedMinifiedJson: 'Minified JSON copied.',
      downloadPretty: 'Download Pretty',
      downloadMinified: 'Download Minified',
      indentTooltip:
        'Choose how many spaces to use when pretty-printing JSON output.',
      sortKeysTooltip: 'Order object keys alphabetically before formatting.',
      treeDepthTooltip:
        'Control how many nesting levels automatically expand in the tree view.',
    },
    url: {
      description:
        'Encode special characters and decode percent-encoded URLs instantly.',
      inputPlaceholder: 'Type or paste content here...',
      resultPlaceholder: 'Result will appear here...',
      useSpacePlus: 'Use + for spaces',
      useSpacePlusTooltip:
        "Encode spaces as '+' instead of '%20', like HTML forms.",
      inputOutputSwap: 'Input/Output Swap',
      encodingFailed: 'Encoding failed',
      decodingFailed: 'Decoding failed',
    },
    base64: {
      description:
        'Encode text to Base64 or decode Base64 strings with UTF-8 and URL-safe support.',
      textInput: 'Text Input',
      base64Input: 'Base64 Input',
      textPlaceholder: 'Type text to encode...',
      base64Placeholder: 'Paste Base64 string...',
      resultPlaceholder: 'Result will appear here...',
      urlSafe: 'URL Safe',
      urlSafeTooltip:
        'Use the URL-safe Base64 alphabet (- and _) and omit padding.',
      inputOutputSwap: 'Input/Output Swap',
      conversionFailed: 'Base64 conversion failed',
      notUtf8:
        'This data is not valid UTF-8 text. Bytes that could not be read are shown as \uFFFD.',
    },
    time: {
      description:
        'Convert between Unix timestamps and ISO 8601 dates with timezone support.',
      epochTimestamp: 'Epoch Timestamp',
      epochPlaceholder: 'e.g. 1704067200000',
      isoDate: 'ISO 8601 Date',
      isoPlaceholder: 'e.g. 2024-01-01T00:00:00.000Z',
      epochUnit: 'Unit',
      milliseconds: 'milliseconds',
      seconds: 'seconds',
      local: 'Local',
      utc: 'UTC',
      localTimezone: 'Local timezone',
      utcTimezone: 'UTC timezone',
      setToNow: 'Set to Now',
      basicFormats: 'Basic Formats',
      standardFormats: 'Standard Formats',
      humanReadable: 'Human Readable',
      timezoneFormats: 'Timezone Formats',
      localTime: 'Local Time',
      unixSeconds: 'Unix (seconds)',
      unixMilliseconds: 'Unix (milliseconds)',
      humanReadableGlobal: 'Human Readable (Global)',
      humanReadableKorea: 'Human Readable (Korea)',
      dayOfWeek: 'Day of Week',
      usEastern: 'US Eastern',
      usPacific: 'US Pacific',
      uk: 'UK',
      koreaJapan: 'Korea/Japan',
      china: 'China',
      epochInputError: 'Epoch input error',
      isoInputError: 'ISO input error',
      pleaseEnterNumeric: 'Please enter a numeric value.',
      numberOutOfRange: 'Number is out of range.',
      epochValueInvalid: 'Epoch value is invalid.',
      isoFormatInvalid: 'ISO 8601 format is invalid.',
      epochTooltip:
        'Epoch timestamp is the number of seconds or milliseconds since January 1, 1970 UTC.',
      isoTooltip:
        'ISO 8601 is an international standard for date and time representation.',
      msTooltip:
        'Interpret as milliseconds since 1970-01-01 UTC (JavaScript Date format).',
      secTooltip:
        'Interpret as seconds since 1970-01-01 UTC (Unix timestamp format).',
      localTooltip: 'Display conversions relative to your local timezone.',
      utcTooltip:
        'Display conversions relative to UTC (Coordinated Universal Time).',
    },
    yaml: {
      description:
        'Convert between YAML and JSON formats bidirectionally with syntax validation.',
      yamlInput: 'YAML Input',
      jsonInput: 'JSON Input',
      yamlOutput: 'YAML Output',
      jsonOutput: 'JSON Output',
      switchDirection: 'Switch Direction',
      conversionFailed: 'Conversion failed',
      convertingLargeFile: 'Converting large file...',
      copiedOutput: 'Output copied.',
      indentTooltip: 'Adjust the indentation width for converted output.',
    },
    diff: {
      description:
        'Compare two texts side-by-side and highlight additions, deletions, and changes.',
      original: 'Original',
      modified: 'Modified',
      splitView: 'Split View',
      unifiedView: 'Unified View',
      hunkView: 'Hunk View',
      ignoreWhitespace: 'Ignore Whitespace',
      ignoreCase: 'Ignore Case',
      ignoreWhitespaceTooltip:
        'Ignore whitespace changes within lines. Added or removed line breaks still count.',
      ignoreCaseTooltip: 'Compare case-insensitively.',
      downloadUnified: 'Download Unified',
      diffResult: 'Diff Result',
      addedChars: '+{n} chars',
      removedChars: '-{n} chars',
      addedLines: '+{n} lines',
      removedLines: '-{n} lines',
      bothIdentical: 'Both inputs are identical.',
      calculatingDiff: 'Calculating diff for large text...',
      comparisonFailed: 'Could not compare the texts',
      copiedUnifiedDiff: 'Unified diff output copied.',
      contextLines: 'Context',
      contextLinesTooltip:
        'Number of unchanged lines to show around each change.',
      expandCollapsed: 'Expand {n} hidden lines',
      collapseLines: 'Collapse',
    },
    cron: {
      description:
        'Parse cron expressions, explain schedules in plain English, and preview next runs.',
      cronExpression: 'Cron Expression',
      humanReadable: 'Human readable',
      nextScheduledDates: 'Next Scheduled Dates',
      includeSeconds: 'Include seconds field',
      timezone: 'Timezone',
      nextRuns: 'Next runs',
      items10: '10 items',
      items20: '20 items',
      items50: '50 items',
      cronParsingError: 'Cron parsing error',
      pleaseEnterCron: 'Enter a cron expression.',
      expectedFields: 'Expected {n} fields but received {m}.',
      invalidField: 'Invalid value "{value}" in the "{field}" field.',
      noUpcomingRuns: 'This schedule has no upcoming runs.',
      secondsTooltip:
        'Switch to 6-field cron format with a leading seconds column.',
      timezoneTooltip: 'Choose the timezone for calculating upcoming runs.',
      nextRunsTooltip: 'Set how many future executions to preview.',
      // v1.3.2 - Spec/Dialect support
      spec: 'Spec',
      specTooltip: 'Select the cron dialect/specification format.',
      specAuto: 'Auto Detect',
      specAutoDesc: 'Automatically detect the cron format',
      specUnix: 'UNIX/Vixie',
      specUnixDesc: 'Standard 5-field cron',
      specUnixSeconds: 'UNIX + Seconds',
      specUnixSecondsDesc: '6-field cron with seconds',
      specQuartz: 'Quartz',
      specQuartzDesc: 'Quartz Scheduler format (supports ? L W #)',
      specAws: 'AWS EventBridge',
      specAwsDesc: 'AWS cron format with cron(...) wrapper',
      specK8s: 'Kubernetes',
      specK8sDesc: 'K8s CronJob format (supports @hourly, @daily)',
      specJenkins: 'Jenkins',
      specJenkinsDesc: 'Jenkins Pipeline cron with H hash token',
      // Normalized display
      normalized: 'Normalized',
      awsFormat: 'AWS format',
      // From datetime
      fromDateTime: 'From',
      fromDateTimeTooltip: 'Set the base datetime for calculating next runs.',
      now: 'Now',
      // Field breakdown
      fieldBreakdown: 'Field Breakdown',
      fieldSeconds: 'Seconds',
      fieldMinutes: 'Minutes',
      fieldHours: 'Hours',
      fieldDom: 'Day of Month',
      fieldMonth: 'Month',
      fieldDow: 'Day of Week',
      fieldYear: 'Year',
      fieldDescription: {
        every: 'every',
        noSpecificValue: 'no specific value',
        everyN: 'every {n}',
        hash: 'hash-distributed value',
        lastWeekdayOfMonth: 'last weekday of month',
        beforeLastDayOfMonth: '{n} days before the last day of month',
        range: '{start} through {end}',
        lastDayOfMonth: 'last day of month',
        lastDayOfWeek: 'last day of week',
        nearestWeekday: 'nearest weekday to {day}',
        nth1: '1st occurrence of day {day}',
        nth2: '2nd occurrence of day {day}',
        nth3: '3rd occurrence of day {day}',
        nth4: '4th occurrence of day {day}',
        nth5: '5th occurrence of day {day}',
        lastOccurrence: 'last occurrence of day {day}',
      },
      // Warnings
      warnings: 'Notes',
      warningDomDowOr:
        'UNIX cron: When both day-of-month and day-of-week are specified, they use OR semantics (runs if either matches).',
      warningDomDowExclusive:
        'Must use ? in either day-of-month or day-of-week field.',
      warningAwsDomDow:
        'AWS EventBridge: Cannot use * in both day-of-month and day-of-week. Use ? in one field.',
      warningJenkinsHash:
        'Jenkins H token: Short intervals may cause irregular execution at month boundaries.',
      jenkinsHashSample:
        'Jenkins derives H from the job name. The times shown here use fixed sample values.',
      warningAwsTz:
        'AWS EventBridge schedules use UTC by default. Specify a timezone in the schedule if needed.',
      warningK8sTz:
        'Kubernetes CronJob: Use .spec.timeZone field for timezone support.',
      // Special tokens
      specialTokens: 'Special Tokens',
      tokenQuestion: '? - No specific value (placeholder)',
      tokenL: 'L - Last day of month/week',
      tokenW: 'W - Nearest weekday',
      tokenHash: '# - Nth weekday of month (e.g., 2#1 = first Monday)',
      tokenH: 'H - Hash-based value for load distribution',
      // Copy formats
      copyIso: 'Copy as ISO',
      copyRfc3339: 'Copy as RFC3339',
      copyEpoch: 'Copy as Epoch',
      copiedNextRuns: 'Next runs copied.',
    },
    hash: {
      description:
        'Calculate hash values and HMAC signatures for text or files',
      modeHash: 'Hash',
      modeHmac: 'HMAC',
      mode: 'Mode',
      text: 'Text',
      algorithm: 'Algorithm',
      outputEncoding: 'Output Encoding',
      keyEncoding: 'Key Encoding',
      hmacKey: 'HMAC Key',
      enterHmacKeyPlaceholder: 'Enter HMAC key...',
      hmacKeyRequired: 'Enter a key to calculate the HMAC.',
      invalidHexKey:
        'Invalid key encoding: Invalid hex key: only 0-9 and a-f are allowed',
      oddHexKey:
        'Invalid key encoding: Invalid hex key: length must be even',
      invalidBase64Key: 'Invalid key encoding: Invalid Base64 key',
      verification: 'Verification',
      verificationTooltip: 'Verify hash/HMAC against an expected value.',
      enterExpectedMacPlaceholder: 'Enter expected MAC to verify...',
      generateRandom: 'Generate Random',
      hashResult: 'Hash Result',
      file: 'File',
      fileSize: 'Size',
      modified: 'Modified',
      removeFile: 'Remove file',
      verificationSuccess: 'Match: MAC verification successful',
      verificationFailed: 'Mismatch: MAC verification failed',
      randomKeyGenerated: 'Random key generated',
      failedToGenerateKey: 'Failed to generate random key',
      fileSharingNotSupported:
        'A file cannot be shared. Remove it to share the text and the settings.',
      enterTextPlaceholder: 'Enter text to hash...',
      resultPlaceholder: 'Hash result will appear here...',
      note: 'Note',
      securityNote:
        'For checksum verification only. Not suitable for security purposes.',
      securityWarning: 'Security Warning',
      algorithmWarning:
        '{algorithm} is cryptographically broken and should not be used for security purposes. Use SHA-256 or SHA-512.',
      rawTextUtf8: 'Raw Text (UTF-8)',
      modeTooltip:
        'Select normal Hash or HMAC (Hash-based Message Authentication Code).',
      algorithmTooltip:
        'Select hash algorithm. SHA-256 is recommended for most use cases.',
      outputEncodingTooltip:
        'Select output format. Hex is human-readable, Base64 is compact.',
      keyEncodingTooltip: 'HMAC key encoding format.',
      failedToCalculateHash: 'Failed to calculate hash',
      failedToCalculateFileHash: 'Failed to calculate file hash',
    },
    uuid: {
      description: 'Generate UUID v4, UUID v7, and ULID identifiers',
      type: 'Type',
      count: 'Count',
      format: 'Format',
      uuidV4: 'UUID v4 (random)',
      uuidV7: 'UUID v7 (timestamp-based)',
      ulid: 'ULID (shorter timestamp-based)',
      uuidV4Desc:
        'Completely random UUID. Best for unique identifiers where ordering does not matter.',
      uuidV7Desc:
        'Timestamp-based UUID. Naturally sortable by generation time.',
      ulidDesc:
        '26-character identifier. Lexicographically sortable, shorter than UUID.',
      lowercase: 'lowercase',
      uppercase: 'UPPERCASE',
      regenerate: 'Regenerate',
      generatedIds: 'Generated IDs',
      idCopied: 'ID copied to clipboard',
      allIdsCopied: 'All IDs copied to clipboard',
      typeTooltip:
        'Select ID type (UUID v4: random, UUID v7: timestamp-based, ULID: shorter).',
      countTooltip: 'Number of IDs to generate (1-100).',
      formatTooltip: 'Output format (lowercase or uppercase).',
      countHint: 'Max 100 at once',
      formatHint: 'Case style for output',
      resultPlaceholder: 'Generated ID will appear here',
    },
    password: {
      description:
        'Generate cryptographically secure passwords with custom length and character rules.',
      length: 'Length',
      characterTypes: 'Character Types',
      characterTypesTooltip:
        'Select which character sets to include in the password. Using multiple types increases security.',
      exclusionOptions: 'Exclusion Options',
      exclusionOptionsTooltip:
        'Exclude characters that may be confusing or problematic in certain contexts.',
      uppercase: 'Uppercase (A-Z)',
      lowercase: 'Lowercase (a-z)',
      numbers: 'Numbers (0-9)',
      symbols: 'Symbols (!@#$...)',
      excludeSimilar: 'Exclude similar characters (i, l, 1, L, o, 0, O)',
      excludeSimilarTooltip:
        'Remove characters that look similar to each other (i/l/1/I, o/0/O) to avoid confusion when reading passwords.',
      excludeAmbiguous: 'Exclude ambiguous symbols',
      excludeAmbiguousTooltip:
        'Remove symbols that may be hard to distinguish or cause issues in some systems: {}[]()/\\\'"`~,;:.<>',
      count: 'Count',
      regenerate: 'Regenerate',
      generatedPasswords: 'Generated Passwords',
      strength: 'Strength',
      strengthTooltip:
        'Password strength is calculated based on entropy - the combination of length and character set size.',
      weak: 'Weak',
      medium: 'Medium',
      strong: 'Strong',
      veryStrong: 'Very Strong',
      passwordCopied: 'Password copied to clipboard',
      allPasswordsCopied: 'All passwords copied to clipboard',
      atLeastOneCharType: 'At least one character type must be selected',
      lengthError: 'Password length must be between 4 and 128',
      failedToGenerate: 'Failed to generate password',
      resultPlaceholder: 'Generated password will appear here',
      lengthTooltip:
        'Password length (4-128 characters). Longer passwords are more secure.',
      countTooltip: 'Number of passwords to generate at once (1-20).',
    },
    urlParser: {
      description:
        'Break down URLs into protocol, host, path, query parameters, and fragment.',
      inputPlaceholder:
        'Enter a URL or query string (e.g., https://example.com/search?q=laptop)...',
      urlOrQueryString: 'URL or Query String',
      urlInformation: 'URL Information',
      parameters: 'Parameters',
      protocol: 'Protocol',
      host: 'Host',
      path: 'Path',
      fragment: 'Fragment',
      key: 'Key',
      value: 'Value',
      actions: 'Actions',
      showDecodedValues: 'Show decoded values',
      showRawValues: 'Show raw values',
      showDecodedTooltip: 'Show decoded (readable) values.',
      showRawTooltip: 'Show raw (encoded) values alongside decoded values.',
      encoded: 'Encoded',
      raw: 'Raw',
      empty: '(empty)',
      parsingFailed: 'Parsing failed',
      noQueryStringFound:
        'No query string found. Please enter a URL with query parameters.',
      noParametersFound: 'No query parameters found.',
      emptyState: 'Enter a URL or query string to see its parts.',
      copiedProtocol: 'Protocol copied.',
      copiedHost: 'Host copied.',
      copiedPath: 'Path copied.',
      copiedFragment: 'Fragment copied.',
      copyQueryString: 'Copy query string',
      copiedQueryString: 'Query string copied.',
      copiedParameter: 'Parameter "{key}" copied.',
    },
    regex: {
      description:
        'Test regex patterns with live match highlighting, group capture, and replacements.',
      pattern: 'Pattern',
      patternPlaceholder: 'Enter regular expression pattern...',
      flags: 'Flags',
      testText: 'Test Text',
      testTextPlaceholder: 'Enter text to test against the pattern...',
      replacement: 'Replacement',
      replaceMode: 'Matches to replace',
      replacementPreview: 'Replacement Preview',
      replacementPlaceholder:
        'Enter replacement string (use $1, $2, $<name> for groups)...',
      replacementResult: 'Replacement Result',
      matches: 'Matches',
      presets: 'Presets',
      first: 'First',
      all: 'All',
      replaceFirst: 'First',
      replaceAll: 'All',
      validation: 'Validation',
      extraction: 'Extraction',
      formatting: 'Formatting',
      matchNumber: 'Match #{n}',
      matchInfo: 'Match #{n} at index {index} (length: {length})',
      atIndex: 'at index {n}',
      lengthLabel: 'length: {n}',
      groups: 'Groups',
      namedGroups: 'Named Groups',
      noMatches:
        'No matches found. Enter a pattern and test text to see results.',
      noMatchesFound:
        'No matches found. Enter a pattern and test text to see results.',
      appliedPreset: 'Applied preset: {name}',
      presetApplied: 'Applied preset: {name}',
      patternFeatures: 'Pattern Features',
      note: 'Note',
      securityNote:
        'This tool uses the JavaScript RegExp engine of your browser. It stops a search that takes longer than {seconds} seconds.',
      searchStopped: 'The search was stopped after {seconds} seconds.',
      searchStoppedHint:
        'The pattern needs too many attempts on this text. The usual reason is a repetition inside a repetition, such as (a+)+. Write it without the inner repetition, for example a+, or test a shorter text.',
      searchUnavailable: 'This browser cannot run the search in the background.',
      searchUnavailableHint:
        'Web workers are missing or blocked. Without them, a slow pattern could freeze the page, so nothing was searched. Allow them for this site or use another browser.',
      replacementTooLong:
        'The result is too long to show. Shorten the text or the replacement.',
      flagsTooltip:
        'g=global, i=ignore case, m=multiline, s=dotAll, u=unicode, y=sticky',
      // Regex spec categories
      specCharacterClasses: 'Character Classes',
      specCharacterClassesDesc:
        'Predefined character sets for matching specific types of characters',
      specQuantifiers: 'Quantifiers',
      specQuantifiersDesc:
        'Specify how many times a character, group, or character class should be matched',
      specAnchors: 'Anchors',
      specAnchorsDesc:
        'Assert positions in the string without consuming characters',
      specGroups: 'Groups',
      specGroupsDesc:
        'Group parts of a pattern together and capture or reference them',
      specCharacterSets: 'Character Sets',
      specCharacterSetsDesc: 'Match any one of a set of characters',
      specFlags: 'Flags',
      specFlagsDesc: 'Modify the behavior of the regular expression',
      specUnicode: 'Unicode Features',
      specUnicodeDesc: 'Unicode-specific matching capabilities',
      // Pattern descriptions - Character Classes
      patternDigitName: 'Digit',
      patternDigitDesc: 'Matches any digit (0-9). Equivalent to [0-9].',
      patternDigitExample: '\\d+ matches one or more digits',
      patternNonDigitName: 'Non-digit',
      patternNonDigitDesc:
        'Matches any character that is not a digit. Equivalent to [^0-9].',
      patternNonDigitExample: '\\D+ matches one or more non-digit characters',
      patternWordCharName: 'Word Character',
      patternWordCharDesc:
        'Matches any word character (alphanumeric plus underscore). Equivalent to [A-Za-z0-9_].',
      patternWordCharExample: '\\w+ matches one or more word characters',
      patternNonWordCharName: 'Non-word Character',
      patternNonWordCharDesc:
        'Matches any non-word character. Equivalent to [^A-Za-z0-9_].',
      patternNonWordCharExample: '\\W+ matches one or more non-word characters',
      patternWhitespaceName: 'Whitespace',
      patternWhitespaceDesc:
        'Matches any whitespace character (space, tab, newline, etc.).',
      patternWhitespaceExample:
        '\\s+ matches one or more whitespace characters',
      patternNonWhitespaceName: 'Non-whitespace',
      patternNonWhitespaceDesc: 'Matches any non-whitespace character.',
      patternNonWhitespaceExample:
        '\\S+ matches one or more non-whitespace characters',
      patternDotEscapedName: 'Dot (Escaped)',
      patternDotEscapedDesc:
        'Matches a literal dot character. The dot (.) without escape matches any character except newline.',
      patternDotEscapedExample: '\\. matches a literal dot',
      patternNewlineName: 'Newline',
      patternNewlineDesc: 'Matches a newline character.',
      patternNewlineExample: '\\n matches a newline',
      patternTabName: 'Tab',
      patternTabDesc: 'Matches a tab character.',
      patternTabExample: '\\t matches a tab',
      patternCarriageReturnName: 'Carriage Return',
      patternCarriageReturnDesc: 'Matches a carriage return character.',
      patternCarriageReturnExample: '\\r matches a carriage return',
      // Pattern descriptions - Quantifiers
      patternZeroOrMoreName: 'Zero or More',
      patternZeroOrMoreDesc:
        'Matches zero or more occurrences of the preceding element.',
      patternZeroOrMoreExample: "a* matches zero or more 'a' characters",
      patternOneOrMoreName: 'One or More',
      patternOneOrMoreDesc:
        'Matches one or more occurrences of the preceding element.',
      patternOneOrMoreExample: "a+ matches one or more 'a' characters",
      patternZeroOrOneName: 'Zero or One',
      patternZeroOrOneDesc:
        'Matches zero or one occurrence of the preceding element (makes it optional).',
      patternZeroOrOneExample: "a? matches zero or one 'a' character",
      patternExactlyNName: 'Exactly N',
      patternExactlyNDesc:
        'Matches exactly n occurrences of the preceding element.',
      patternExactlyNExample: "a{3} matches exactly three 'a' characters",
      patternNOrMoreName: 'N or More',
      patternNOrMoreDesc:
        'Matches n or more occurrences of the preceding element.',
      patternNOrMoreExample: "a{3,} matches three or more 'a' characters",
      patternBetweenNMName: 'Between N and M',
      patternBetweenNMDesc:
        'Matches between n and m occurrences of the preceding element.',
      patternBetweenNMExample:
        "a{3,5} matches between three and five 'a' characters",
      patternLazyZeroOrMoreName: 'Lazy Zero or More',
      patternLazyZeroOrMoreDesc:
        'Non-greedy (lazy) version of *. Matches as few characters as possible.',
      patternLazyZeroOrMoreExample:
        "a*? matches zero or more 'a' characters (lazy)",
      patternLazyOneOrMoreName: 'Lazy One or More',
      patternLazyOneOrMoreDesc:
        'Non-greedy (lazy) version of +. Matches as few characters as possible.',
      patternLazyOneOrMoreExample:
        "a+? matches one or more 'a' characters (lazy)",
      patternLazyZeroOrOneName: 'Lazy Zero or One',
      patternLazyZeroOrOneDesc: 'Non-greedy (lazy) version of ?.',
      patternLazyZeroOrOneExample:
        "a?? matches zero or one 'a' character (lazy)",
      // Pattern descriptions - Anchors
      patternStartOfStringName: 'Start of String',
      patternStartOfStringDesc:
        "Matches the start of the string (or start of line with 'm' flag).",
      patternStartOfStringExample:
        "^abc matches 'abc' at the start of the string",
      patternEndOfStringName: 'End of String',
      patternEndOfStringDesc:
        "Matches the end of the string (or end of line with 'm' flag).",
      patternEndOfStringExample: "abc$ matches 'abc' at the end of the string",
      patternWordBoundaryName: 'Word Boundary',
      patternWordBoundaryDesc:
        'Matches a word boundary (between a word character and a non-word character).',
      patternWordBoundaryExample: "\\bword\\b matches 'word' as a whole word",
      patternNonWordBoundaryName: 'Non-word Boundary',
      patternNonWordBoundaryDesc:
        'Matches a position that is not a word boundary.',
      patternNonWordBoundaryExample:
        "\\Bword\\B matches 'word' not at word boundaries",
      // Pattern descriptions - Groups
      patternCapturingGroupName: 'Capturing Group',
      patternCapturingGroupDesc:
        'Groups and captures the matched text. Can be referenced with $1, $2, etc.',
      patternCapturingGroupExample: "(abc) captures 'abc' as group 1",
      patternNonCapturingGroupName: 'Non-capturing Group',
      patternNonCapturingGroupDesc:
        'Groups without capturing. Useful for applying quantifiers without creating a capture group.',
      patternNonCapturingGroupExample: "(?:abc) groups 'abc' without capturing",
      patternNamedCapturingGroupName: 'Named Capturing Group',
      patternNamedCapturingGroupDesc:
        'Creates a named capture group that can be referenced by name.',
      patternNamedCapturingGroupExample:
        "(?<name>abc) captures 'abc' as group named 'name'",
      patternPositiveLookaheadName: 'Positive Lookahead',
      patternPositiveLookaheadDesc:
        "Asserts that what follows matches the pattern, but doesn't consume characters.",
      patternPositiveLookaheadExample:
        "abc(?=def) matches 'abc' only if followed by 'def'",
      patternNegativeLookaheadName: 'Negative Lookahead',
      patternNegativeLookaheadDesc:
        'Asserts that what follows does NOT match the pattern.',
      patternNegativeLookaheadExample:
        "abc(?!def) matches 'abc' only if NOT followed by 'def'",
      patternPositiveLookbehindName: 'Positive Lookbehind',
      patternPositiveLookbehindDesc:
        "Asserts that what precedes matches the pattern, but doesn't consume characters.",
      patternPositiveLookbehindExample:
        "(?<=abc)def matches 'def' only if preceded by 'abc'",
      patternNegativeLookbehindName: 'Negative Lookbehind',
      patternNegativeLookbehindDesc:
        'Asserts that what precedes does NOT match the pattern.',
      patternNegativeLookbehindExample:
        "(?<!abc)def matches 'def' only if NOT preceded by 'abc'",
      patternBackreferenceName: 'Backreference',
      patternBackreferenceDesc:
        'References a previously captured group by number.',
      patternBackreferenceExample: "(abc)\\1 matches 'abcabc'",
      patternNamedBackreferenceName: 'Named Backreference',
      patternNamedBackreferenceDesc:
        'References a previously captured named group.',
      patternNamedBackreferenceExample:
        "(?<name>abc)\\k<name> matches 'abcabc'",
      // Pattern descriptions - Character Sets
      patternCharacterClassName: 'Character Class',
      patternCharacterClassDesc:
        'Matches any one character from the set. Use ^ at the start to negate.',
      patternCharacterClassExample: "[abc] matches 'a', 'b', or 'c'",
      patternNegatedCharacterClassName: 'Negated Character Class',
      patternNegatedCharacterClassDesc: 'Matches any character NOT in the set.',
      patternNegatedCharacterClassExample:
        "[^abc] matches any character except 'a', 'b', or 'c'",
      patternCharacterRangeName: 'Character Range',
      patternCharacterRangeDesc: 'Matches a range of characters.',
      patternCharacterRangeExample: '[a-z] matches any lowercase letter',
      // Pattern descriptions - Flags
      patternGlobalFlagName: 'Global',
      patternGlobalFlagDesc:
        'Find all matches rather than stopping after the first match.',
      patternGlobalFlagExample: '/pattern/g finds all occurrences',
      patternCaseInsensitiveFlagName: 'Case Insensitive',
      patternCaseInsensitiveFlagDesc: 'Case-insensitive matching.',
      patternCaseInsensitiveFlagExample:
        "/pattern/i matches 'Pattern', 'PATTERN', etc.",
      patternMultilineFlagName: 'Multiline',
      patternMultilineFlagDesc:
        'Makes ^ and $ match the start/end of each line, not just the string.',
      patternMultilineFlagExample:
        "/^pattern$/m matches 'pattern' at the start of any line",
      patternDotAllFlagName: 'DotAll',
      patternDotAllFlagDesc: 'Makes . match newline characters as well.',
      patternDotAllFlagExample: '/pattern./s allows . to match newlines',
      patternUnicodeFlagName: 'Unicode',
      patternUnicodeFlagDesc:
        'Enables full Unicode matching. Treats pattern as a sequence of Unicode code points.',
      patternUnicodeFlagExample: '/\\u{1F600}/u matches Unicode emoji',
      patternStickyFlagName: 'Sticky',
      patternStickyFlagDesc:
        'Matches only from the index indicated by the lastIndex property.',
      patternStickyFlagExample: '/pattern/y matches only at lastIndex',
      patternHasIndicesFlagName: 'HasIndices',
      patternHasIndicesFlagDesc: 'Generates indices for substring matches.',
      patternHasIndicesFlagExample:
        '/pattern/d includes indices in match results',
      patternUnicodeSetsFlagName: 'UnicodeSets',
      patternUnicodeSetsFlagDesc:
        'Enables Unicode set mode with improved character class handling.',
      patternUnicodeSetsFlagExample:
        '/[\\p{Letter}]/v matches Unicode letter properties',
      // Pattern descriptions - Unicode
      patternUnicodeEscapeName: 'Unicode Escape',
      patternUnicodeEscapeDesc:
        'Matches a Unicode character by its code point.',
      patternUnicodeEscapeExample: "\\u0041 matches 'A'",
      patternUnicodeCodePointName: 'Unicode Code Point',
      patternUnicodeCodePointDesc:
        "Matches a Unicode character by its code point (requires 'u' flag).",
      patternUnicodeCodePointExample: '\\u{1F600} matches 😀',
      patternUnicodePropertyName: 'Unicode Property',
      patternUnicodePropertyDesc:
        "Matches characters with a specific Unicode property (requires 'u' or 'v' flag).",
      patternUnicodePropertyExample: '\\p{Letter} matches any Unicode letter',
      patternNegatedUnicodePropertyName: 'Negated Unicode Property',
      patternNegatedUnicodePropertyDesc:
        'Matches characters without a specific Unicode property.',
      patternNegatedUnicodePropertyExample:
        '\\P{Letter} matches any non-letter character',
    },
    jwtDecoder: {
      description:
        'Decode JWTs to inspect header, payload, expiration, and verify signatures.',
      jwtToken: 'JWT Token',
      jwtTokenTooltip:
        'JSON Web Token (JWT) is a compact, URL-safe token format used for securely transmitting information between parties as a JSON object.',
      tokenPlaceholder:
        'Paste JWT token (e.g., eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...)',
      validationStatus: 'Validation Status',
      validationStatusTooltip:
        'Checks if the token is expired (exp), not yet valid (nbf), and shows when it was issued (iat).',
      signatureVerification: 'Signature Verification',
      signatureVerificationTooltip:
        'Verifies that the token was signed with the expected key and has not been tampered with.',
      header: 'Header',
      headerTooltip:
        'Contains metadata about the token type and signing algorithm (e.g., alg, typ).',
      payload: 'Payload',
      payloadTooltip:
        'Contains the claims - statements about the user and additional data (e.g., sub, name, exp, iat).',
      signature: 'Signature',
      signatureTooltip:
        'Cryptographic signature to verify the token integrity. Created using the header, payload, and a secret key.',
      verificationKey: 'Verification Key',
      verificationKeyTooltip:
        'For HMAC (HS256/384/512): enter the secret key. For RSA/ECDSA: enter the public key in PEM format.',
      verificationKeyPlaceholder: 'Enter verification key',
      enterVerificationKey: 'Enter verification key',
      hmacKeyPlaceholder: 'Enter HMAC secret key (for HS256, HS384, HS512)',
      publicKeyPlaceholder:
        'Enter public key (PEM format for RS256/RS384/RS512/PS256/PS384/PS512/ES256/ES384/ES512)',
      valid: 'Valid',
      invalid: 'Invalid',
      verified: 'Verified',
      failed: 'Failed',
      notVerified: 'Not verified',
      tokenExpired: 'Token has expired',
      expiredAt: 'Expired at {time}',
      tokenNotYetValid: 'Token is not yet valid',
      validFrom: 'Valid from {time}',
      tokenValid: 'Token is valid (not expired)',
      tokenIsValid: 'Token is valid (not expired)',
      issuedAt: 'Issued at: {time}',
      signatureValid: 'Signature is valid',
      signatureVerificationFailed:
        'Signature verification failed. The token may have been tampered with or the key is incorrect.',
      enterKeyToVerify: 'Enter a key above to verify the signature',
      invalidJwtFormat:
        'Invalid JWT format. Expected 3 parts separated by dots (header.payload.signature).',
      invalidJwtFormatDetails:
        'Invalid JWT format. Expected 3 parts separated by dots (header.payload.signature).',
      failedToDecodeHeader:
        'Failed to decode JWT header. Invalid Base64URL encoding.',
      failedToDecodePayload:
        'Failed to decode JWT payload. Invalid Base64URL encoding.',
      headerNotObject: 'The JWT header must be a JSON object.',
      payloadNotObject: 'The JWT payload must be a JSON object.',
      enterJwtToDecode: 'Enter a JWT token to decode it.',
      enterTokenToDecode: 'Enter a JWT token to decode it.',
      signatureNote:
        'Note: Decoding does not check the signature. Enter a key under Signature Verification to verify it in your browser.',
      signatureIsValid: 'Signature is valid.',
      verificationFailed: 'Verification failed',
      raw: 'Raw',
    },
    jwtEncoder: {
      description:
        'Create signed JWTs with custom header, payload, and HMAC algorithms.',
      headerJson: 'Header (JSON)',
      headerJsonTooltip:
        'JWT header contains metadata: "alg" specifies the signing algorithm, "typ" is usually "JWT".',
      headerPlaceholder: '{"alg":"HS256","typ":"JWT"}',
      payloadJson: 'Payload (JSON)',
      payloadJsonTooltip:
        'JWT payload contains claims. Common claims: "sub" (subject), "exp" (expiration), "iat" (issued at), "iss" (issuer).',
      payloadPlaceholder: '{"sub":"1234567890","name":"John Doe"}',
      algorithm: 'Algorithm',
      algorithmTooltip:
        'HS256/384/512 use HMAC with SHA-256/384/512. "none" creates an unsigned token (not recommended for production).',
      algorithmNote: 'Also changes “alg” in the header.',
      secretKey: 'Secret Key',
      secretKeyTooltip:
        'The secret key used to sign the JWT. Keep this secure - anyone with this key can create valid tokens.',
      secretKeyPlaceholder: 'Enter secret key for signing',
      encodedJwtToken: 'Encoded JWT Token',
      noneUnsigned: 'None (unsigned)',
      invalidHeaderJson: 'Invalid JSON in header',
      invalidPayloadJson: 'Invalid JSON in payload',
      secretKeyRequired: 'Secret key is required for signing',
      unsupportedAlgorithm:
        'Unsupported algorithm: {alg}. Only HS256, HS384, HS512, none are supported.',
    },
    stringLength: {
      description: 'Count characters, words, lines, and bytes in your text.',
      inputPlaceholder: 'Enter or paste text here...',
      statistics: 'Statistics',
      characters: 'Characters',
      charactersNoSpaces: 'Without Spaces',
      words: 'Words',
      lines: 'Lines',
      bytes: 'Bytes (UTF-8)',
      loadFromUrl: 'Load from URL',
      loadSample: 'Sample',
      urlInputLabel: 'Enter URL',
      invalidUrl: 'Invalid URL format.',
      urlProtocolError: 'Only HTTP and HTTPS URLs are supported.',
      urlLoadedSuccess: 'Text loaded from URL.',
      urlLoadFailed: 'Failed to load from URL.',
      sampleLoaded: 'Sample text loaded.',
      corsWarningTitle: 'CORS Restrictions',
      corsWarningDescription:
        'Some websites may block requests from other domains. If loading fails, try downloading the file manually.',
      loadButton: 'Load',
    },
    curl: {
      description:
        'Parse cURL commands into method, URL, headers, cookies, and body components.',
      pasteHint: 'Paste cURL command',
      placeholder:
        'curl -X POST https://api.example.com/v1/users -H "Content-Type: application/json" -d \'{"name":"John"}\'',
      parse: 'Parse',
      parseSuccess: 'cURL command parsed successfully',
      parseFailed: 'Failed to parse cURL command',
      openInApiTester: 'Open in API Tester',
      requestSummary: 'Request Summary',
      queryParams: 'Query Parameters',
      headers: 'Headers',
      cookies: 'Cookies',
      body: 'Body',
      options: 'cURL Options',
      warnings: 'Warnings',
      method: 'Method',
      url: 'URL',
      urlDecodeInDisplay: 'URL Decode in display',
      urlDecodeTooltip: 'Decode URL-encoded values for better readability',
      cookieDecode: 'Cookie decode',
      cookieDecodeTooltip: 'Decode URL-encoded cookie values',
      emptyState: 'Paste a cURL command to parse and visualize',
      noQueryParams: 'No query parameters',
      noHeaders: 'No headers',
      noBody: 'No body',
      disabled: 'disabled',
      raw: 'Raw',
      parsed: 'Parsed',
      code: 'Code',
      followRedirects: 'Follow redirects',
      insecureTLSBrowser: 'Insecure TLS - not supported in browser',
      compressed: 'Compressed',
      charCount: '{n} chars',
      basicAuth: 'Basic Auth',
      unsupportedFileNote: 'unsupported - select file in API Tester',
      file: 'File',
      // Copy-related keys
      copiedMethod: 'Method copied to clipboard!',
      copiedUrl: 'URL copied to clipboard!',
      copiedParam: 'Parameter "{key}" copied to clipboard!',
      copiedAllParams: 'All parameters copied to clipboard!',
      copyAllParams: 'Copy all parameters',
      copiedHeader: 'Header "{key}" copied to clipboard!',
      copiedAllHeaders: 'All headers copied to clipboard!',
      copyAllHeaders: 'Copy all headers',
      copiedCookie: 'Cookie "{key}" copied to clipboard!',
      copiedAllCookies: 'All cookies copied to clipboard!',
      copyAllCookies: 'Copy all cookies',
      copiedBody: 'Body copied to clipboard!',
      copyBody: 'Copy body',
      copiedBodyField: 'Field "{key}" copied to clipboard!',
      // By the code of the warning
      warning: {
        SHELL_EXPANSION:
          'The shell would replace the variables in “{value}”. Here they stay as they are.',
        UNSUPPORTED_METHOD:
          'API Tester does not support the method {value} and uses GET instead.',
        UNSUPPORTED_COOKIE_FILE:
          'The cookie file {value} cannot be read. Paste the cookies into the command.',
        UNSUPPORTED_DATA_FILE:
          'The data file {value} cannot be read. Paste its content into the command.',
        UNSUPPORTED_CONFIG_FILE:
          'The config file {value} cannot be read. Paste its options into the command.',
        INSECURE_TLS:
          'The browser always checks the TLS certificate, so -k has no effect.',
      },
    },
    apiTester: {
      description:
        'Build and send HTTP requests with headers, body, and CORS bypass via extension.',
      urlPlaceholder: 'Enter URL or paste cURL command',
      send: 'Send',
      cancel: 'Cancel',
      history: 'History',
      favorites: 'Favorites',
      recent: 'Recent',
      clearHistory: 'Clear All',
      clearHistoryQuestion: 'Clear the history?',
      clearHistoryWarning:
        'Requests to delete: {count}. Favorites are kept. This cannot be undone.',
      noHistory: 'No requests yet',
      showHistory: 'Show History',
      hideHistory: 'Hide History',
      searchHistory: 'Search history...',
      noMatchingRequests: 'No matching requests',
      queryParams: 'Query Parameters',
      headers: 'Headers',
      body: 'Body',
      response: 'Response',
      mode: 'Mode',
      direct: 'Direct',
      extension: 'Extension',
      copyAsCurl: 'Copy as cURL',
      extensionConnected: 'CORS Bypass Ready',
      extensionNotConnected: 'Not Connected',
      installExtension: 'Install Extension',
      installExtensionTooltip:
        'Install extension to bypass CORS restrictions. Not needed if the API allows cross-origin requests.',
      extensionPermissionRequired: 'Permission Required',
      extensionChecking: 'Checking...',
      extensionTooltipChecking:
        'Verifying extension connection. Please wait...',
      extensionTooltipNotConnected:
        'Extension not detected. Install the CORS Helper extension to bypass CORS restrictions. Click to retry detection.',
      extensionTooltipPermissionRequired:
        'Extension detected but needs permission for this domain. Click the extension icon and allow access to continue.',
      extensionTooltipConnected:
        'Extension connected and ready! CORS restrictions will be bypassed automatically when needed.',
      retryWithExtension: 'Retry with Extension',
      corsErrorTitle: 'CORS Error Detected',
      corsErrorDescription:
        "This request was blocked by the browser's CORS policy.",
      corsErrorExplanation:
        "Browsers block requests to different domains for security. APIs must explicitly allow cross-origin requests, but many don't when accessed from web apps.",
      corsWhyExtension: 'Why use an extension?',
      corsWhyExtensionDesc:
        "The browser extension can bypass CORS restrictions by making requests from the extension context, which isn't subject to the same security rules as web pages.",
      corsRetryWithExtension: 'Retry with Extension',
      corsInstallExtension: 'Install Chrome Extension',
      corsMobileNotSupported:
        'Chrome extensions are not available on mobile devices',
      corsMobileUseDesktop:
        'Please use the desktop version of Chrome to access APIs with CORS restrictions.',
      corsRememberChoice: 'Remember for this domain',
      corsRememberChoiceDesc: 'Automatically use extension for {origin}',
      sendToApiDiff: 'Send to API Diff',
      setAsDomainA: 'Set as Domain A',
      setAsDomainB: 'Set as Domain B',
      sentToApiDiff: 'Sent to API Diff as Domain {domain}',
      sendToBurstTest: 'Burst Test',
      sentToBurstTest: 'Sent to API Burst Test',
      multipartNotSent:
        'The multipart body was left out, because the receiving tool does not support it.',
      learnMoreCors: 'Learn more about CORS',
      corsAllowedOrigins: 'Allowed Origins',
      corsAllowedOriginsDesc:
        'API Tester and API Diff send requests to these origins through the extension. Removing one does not change the permissions of the extension in Chrome.',
      corsClearAllowlist: 'Remove all',
      corsRemoveOrigin: 'Remove {origin}',
      corsNoAllowedOrigins:
        'No origins yet. When the browser blocks a request, you can allow its origin.',
      bodyNone: 'none',
      bodyRaw: 'raw',
      bodyJson: 'JSON',
      bodyUrlencoded: 'x-www-form-urlencoded',
      bodyFormData: 'form-data',
      validJson: 'Valid JSON',
      invalidJson: 'Invalid JSON',
      formatJson: 'Format',
      minifyJson: 'Minify',
      addText: '+ Add Text',
      addFile: '+ Add File',
      chooseFile: 'Choose File',
      responseBody: 'Body',
      responseHeaders: 'Headers',
      viewTree: 'Tree',
      viewPretty: 'Pretty',
      viewRaw: 'Raw',
      downloadBinary: 'Download',
      binaryResponse: 'Binary response',
      sendingRequest: 'Sending request...',
      sendRequestToSee: 'Send a request to see the response',
      viaMethod: 'via {method}',
      // Error messages
      errorTimeout: 'Request timeout after {ms}ms',
      errorCancelled: 'Request cancelled',
      errorCors:
        'Request failed. This may be due to CORS restrictions. Try using Extension mode.',
      errorNetwork: 'Network error',
      errorUnknown: 'An unknown error occurred',
      errorPermissionDenied:
        'Permission denied for {origin}. Please grant permission and try again.',
      errorExtension: 'Extension request failed',
      rename: 'Rename',
      openInYamlConverter: 'Open in YAML Converter',
      processing: 'Processing...',
      delete: 'Delete',
      requestName: 'Request name',
      requestBody: 'Request Body',
      noBody: 'This request does not have a body',
      fieldText: 'Text',
      fieldFile: 'File',
      noFile: 'No file chosen',
      bodyType: 'Type',
      justNow: 'just now',
      minutesAgo: '{n}m ago',
      hoursAgo: '{n}h ago',
      daysAgo: '{n}d ago',
      curlApplied: 'cURL parsed and applied',
      curlFilesLeftOut:
        'The files of these fields were left out, because a web page cannot open them: {names}. Add them again in the body.',
      curlFailed: 'cURL parse failed: {message}',
      pasteAsUrl: 'Paste as URL',
      timeoutError: 'Request timeout after {ms}ms',
      networkError: 'Network error',
      permissionDenied:
        'Permission denied for {origin}. Please grant permission and try again.',
      // Include Cookies option
      includeCookies: 'Include Cookies',
      includeCookiesTooltip:
        'Include browser cookies in the request. When enabled, cookies stored in your browser for the target domain will be automatically sent with the request.',
    },
    apiDiff: {
      description:
        'Call two API endpoints simultaneously and highlight JSON response differences.',
      domainA: 'Domain A',
      domainB: 'Domain B',
      execute: 'Execute',
      comparison: 'Comparison',
      nothingToCompare:
        'Run the request to compare the responses of both domains.',
      responsesIdentical: 'Responses are identical',
      responsesDifferent: 'Responses are different',
      noFieldDiffers:
        'No field differs. The order of the keys in an object does not count.',
      onlyStatusDiffers: 'The bodies are identical. Only the status differs.',
      bodyMissing:
        'There is nothing to compare, because at least one response has no body.',
      resizeTable: 'Resize comparison',
      tableShorter: 'Make comparison shorter',
      tableTaller: 'Make comparison taller',
      compareInTextDiff: 'Compare in Text Diff',
      path: 'Path',
      valueA: 'Value A',
      valueB: 'Value B',
      noResponseYet: 'No response yet',
      notValidJson:
        'Response is not valid JSON. View the Raw tab to see the content.',
      viaExtension: 'via Extension',
      viaDirect: 'via Direct',
      viewTree: 'Tree',
      viewPretty: 'Pretty',
      includeCookies: 'Include Cookies',
      includeCookiesTooltip:
        'Include browser cookies when making requests via extension. Cookies from the current browser session will be sent with the request.',
      parameters: 'Parameters',
      headers: 'Headers',
      body: 'Body (JSON)',
      response: 'Response',
      tabs: {
        body: 'Body',
        headers: 'Headers',
        raw: 'Raw',
        curl: 'Curl',
      },
      noHeaders: 'No headers',
      noBody: 'No body',
      missing: 'missing',
      timeout: 'No response within {seconds} seconds, so the request was stopped.',
      preset: {
        title: 'Domain Presets',
        open: 'Presets',
        addNew: 'Add New Preset',
        titlePlaceholder: 'Title (e.g., Production)',
        domainPlaceholder: 'https://api.example.com',
        add: 'Add',
        selected: 'Domain selected',
        fillBothFields: 'Please fill both title and domain',
      },
      validation: {
        pathRequired: 'Please enter a path',
        domainsRequired: 'Please enter both domains',
      },
      history: {
        title: 'History',
        empty: 'No history yet',
        clearAll: 'Clear All',
        clearQuestion: 'Clear the history?',
        clearWarning: 'Saved requests: {count}. All of them are deleted. This cannot be undone.',
        loaded: 'Configuration loaded from history',
        search: 'Search history...',
        show: 'Show history',
        hide: 'Hide history',
        noMatch: 'No matching history',
        delete: 'Delete',
      },
    },
    imageStudio: {
      description:
        'Crop, resize, rotate, and convert images. All processing happens in your browser.',
      pipeline: 'Pipeline',
      stepsEnabled: 'steps enabled',
      resetPipeline: 'Reset pipeline settings',
      runExport: 'Run & Export',
      savePreset: 'Save Preset',
      loadPreset: 'Load Preset',
      dropImageHere: 'Drop an image here or click to browse',
      supportedFormats: 'PNG, JPEG, WebP, GIF, BMP supported',
      pasteFromClipboard: 'Or paste from clipboard (Ctrl/⌘ + V)',
      dropToReplace: 'Drop to replace current image',
      unsupportedFormat: 'Unsupported image format',
      fileTooLarge: 'File is too large. Maximum size is 50MB.',
      failedToLoadImage: 'Failed to load image',
      noImageLoaded: 'No image loaded',
      exportNotImplemented:
        'Export functionality will be implemented in the next phase',
      presetNotImplemented:
        'Preset functionality will be implemented in the next phase',
      exportFailed: 'Failed to export image',
      copyToClipboard: 'Copy to Clipboard',
      copiedToClipboard: 'Image copied to clipboard',
      copyFailed: 'Failed to copy image to clipboard',
      crop: {
        title: 'Crop',
        aspectRatio: 'Aspect Ratio',
        aspectRatioTooltip: 'Lock crop selection to a specific aspect ratio',
        coordinates: 'Coordinates',
        width: 'Width',
        height: 'Height',
        selectAll: 'Select All',
      },
      resize: {
        title: 'Resize',
        dimensions: 'Dimensions',
        dimensionsTooltip: 'Output image dimensions in pixels',
        width: 'Width',
        height: 'Height',
        lockAspect: 'Lock aspect ratio',
        unlockAspect: 'Unlock aspect ratio',
        mode: 'Resize Mode',
        modeTooltip: 'How to handle aspect ratio differences',
        quality: 'Interpolation Quality',
        qualityTooltip:
          'Higher quality produces better results but takes longer',
        presets: 'Presets',
        useOriginal: 'Use original',
      },
      rotate: {
        title: 'Rotate / Flip',
        rotation: 'Rotation',
        rotateLeft: 'Rotate 90° left',
        rotateRight: 'Rotate 90° right',
        left: 'Left',
        right: 'Right',
        flip: 'Flip',
        horizontal: 'Horizontal',
        vertical: 'Vertical',
        resetTransform: 'Reset Transform',
      },
      export: {
        title: 'Export',
        format: 'Format',
        formatTooltip: 'Output image format',
        formatNotSupported: 'Format not supported by your browser',
        webpNotSupported: 'WebP export is not supported by your browser',
        quality: 'Quality',
        qualityTooltip: 'Higher quality produces larger files (JPEG/WebP only)',
        smaller: 'Smaller file',
        better: 'Better quality',
        suffix: 'File Name Suffix',
        suffixTooltip: 'Text to append to the original filename',
        outputFileName: 'Output File Name',
        privacyNote: 'Privacy',
        privacyDescription:
          'All processing happens in your browser. Your images are never uploaded to any server.',
      },
    },
    videoStudio: {
      description:
        'Trim, cut, crop, resize, and convert videos. All processing happens in your browser.',
      pipeline: 'Pipeline',
      stepsEnabled: 'steps enabled',
      resetPipeline: 'Reset pipeline settings',
      runExport: 'Run & Export',
      savePreset: 'Save Preset',
      loadPreset: 'Load Preset',
      dropVideoHere: 'Drop a video file here or click to browse',
      supportedFormats: 'MP4, WebM, MOV, AVI, MKV supported',
      dropToReplace: 'Drop to replace current video',
      play: 'Play',
      pause: 'Pause',
      mute: 'Mute',
      unmute: 'Unmute',
      position: 'Playback position',
      unsupportedFormat: 'Unsupported video format',
      fileTooLarge: 'File is too large. Maximum size is 500MB.',
      failedToLoadVideo: 'Failed to load video',
      videoMissing: 'Choose a video first.',
      timeRange: 'Enter a time from {min} to {max}.',
      exportInProgress: 'Video export is in progress. Please wait.',
      thumbnailInProgress: 'Thumbnail extraction is in progress. Please wait.',
      leavePageWarning:
        'Video processing is in progress. If you leave this page, the processing will be cancelled. Are you sure you want to leave?',
      leavePageTitle: 'Leave Page?',
      stayOnPage: 'Stay on Page',
      leavePage: 'Leave Page',
      cancelProcessingTitle: 'Cancel Processing?',
      cancelProcessingWarning:
        'Video processing is in progress. Are you sure you want to cancel?',
      continueProcessing: 'Continue',
      cancelProcessing: 'Cancel Processing',
      mobileWarning:
        'Large video files may cause performance issues on mobile devices.',
      loadingEngine: 'Loading video processing engine...',
      preparing: 'Preparing video...',
      processing: 'Processing...',
      processingTime: 'Processing: {time}',
      finalizing: 'Finalizing output...',
      complete: 'Processing complete',
      exportFailed: 'Failed to export video',
      engineNotLoaded:
        'The video engine could not be loaded. Check your connection and try again.',
      outOfMemory:
        'The browser ran out of memory. Try a smaller video or close other tabs.',
      processingCancelled: 'Video processing was cancelled',
      thumbnail: {
        title: 'Extract Thumbnail',
        description: 'Extract a single frame from the video as an image file.',
        extractAt: 'Extract at',
        timeTooltip: 'Time position to extract the thumbnail frame',
        start: 'Start',
        end: 'End',
        quickSelect: 'Quick Select',
        format: 'Output Format',
        extractButton: 'Extract Thumbnail',
        extracting: 'Extracting...',
        extractFailed: 'Failed to extract thumbnail',
        noFrame: 'There is no picture at this time. Choose another time.',
        note: 'Thumbnail extraction is a separate action from the video pipeline. It outputs an image file, not a processed video.',
      },
      trim: {
        title: 'Trim',
        startTime: 'Start Time',
        startTooltip: 'Beginning of the video segment to keep',
        endTime: 'End Time',
        endTooltip: 'End of the video segment to keep',
        preview: 'Preview',
        outputDuration: 'Output Duration',
        originalDuration: 'Original Duration',
        selectAll: 'Select All',
        first30s: 'First 30s',
        last30s: 'Last 30s',
      },
      cut: {
        title: 'Remove Segments',
        segmentsToRemove: 'Segments to Remove',
        addSegment: 'Add Segment',
        segment: 'Segment {number}',
        removeSegment: 'Remove segment {number}',
        length: 'Length: {time}',
        noSegments:
          'No segments added. Click "Add Segment" to remove parts of the video.',
        nothingLeft:
          'The segments cover the whole video, so there is nothing left to export.',
        removeHint:
          'Add time segments you want to remove from the video. Multiple segments can be removed at once.',
      },
      crop: {
        title: 'Crop',
        aspectRatio: 'Aspect Ratio',
        aspectRatioTooltip: 'Lock crop selection to a specific aspect ratio',
        coordinates: 'Coordinates',
        width: 'Width',
        height: 'Height',
        selectAll: 'Select All',
        outputResolution: 'Output Resolution',
      },
      resize: {
        title: 'Resize',
        dimensions: 'Dimensions',
        dimensionsTooltip: 'Output video dimensions in pixels',
        width: 'Width',
        height: 'Height',
        lockAspect: 'Lock aspect ratio',
        unlockAspect: 'Unlock aspect ratio',
        mode: 'Resize Mode',
        modeTooltip: 'How to handle aspect ratio differences',
        presets: 'Presets',
        useOriginal: 'Use original',
      },
      export: {
        title: 'Export',
        format: 'Format',
        formatTooltip: 'Output video format and codec',
        quality: 'Quality Preset',
        qualityTooltip:
          'Higher quality produces larger files and takes longer to process',
        suffix: 'File Name Suffix',
        suffixTooltip: 'Text to append to the original filename',
        outputFileName: 'Output File Name',
        privacyNote: 'Privacy',
        privacyDescription:
          'All processing happens in your browser using WebAssembly. Your videos are never uploaded to any server.',
        performanceNote: 'Performance',
        performanceDescription:
          'Video processing is computationally intensive. Large files may take several minutes to process.',
      },
    },
    sql: {
      description:
        'Format or minify SQL, keep MyBatis placeholders as they are, and put the parameters of a MyBatis log back into its statements.',
      restore: 'Restore from log',
      dialect: 'Database',
      dialectTooltip: 'Quotes, comments and operators depend on the database.',
      formatResult: 'Format the result',
      tab: 'Tab',
      keywordCase: 'Keywords',
      upper: 'UPPERCASE',
      lower: 'lowercase',
      preserve: 'Keep as is',
      sqlInput: 'SQL input',
      logInput: 'MyBatis log or SQL with ?',
      parametersInput: 'Separate parameters',
      parametersTooltip:
        'Only for a statement without a Parameters line. Write value(Type), and null without a type.',
      sqlPlaceholder: 'SELECT * FROM users WHERE id = #{id}',
      logPlaceholder:
        '==>  Preparing: SELECT * FROM users WHERE id = ?\n==> Parameters: 1(Long)',
      parametersPlaceholder: '1(Long), kim(String), null',
      notForQueries:
        'The result is for reading and debugging. It is not a safe way to build queries: in your program, keep using parameters.',
      failed: 'The SQL could not be processed',
      line: 'Line {line}',
      statement: 'Statement {number} (line {line})',
      checkStatements: 'Check these statements',
      problem: {
        unclosed:
          'A quote or comment is not closed. Close it, or select the right database.',
        xmlTags:
          'The text contains tags of a mapper file, such as <if> or <foreach>, which this tool does not evaluate. Remove them, or use the SQL from the log.',
        syntax:
          'The formatter does not know the syntax here. Check the brackets and the selected database.',
        notPreserved:
          'Formatting could change the meaning of the SQL here, so there is no result. Leave this part out and format the rest.',
        isLog: 'This is a MyBatis log, not plain SQL.',
      },
      issue: {
        countMismatch:
          'Parameters in the statement: {expected}. Values: {found}.',
        commentHidesRest:
          'The log has the SQL in one line, so a -- comment hides the rest of it. Remove the comment and try again.',
        missingParameters: 'Parameters without a value: {expected}.',
        missingStatement: 'The Preparing line for these values is missing.',
        unreadableValues:
          'The values cannot be read. They must look like value(Type), or null.',
        ambiguousValues:
          'The values can be read in more than one way, because a value may contain a comma or a type itself. Check each value.',
        unclearPair:
          'The log does not show which values belong to this statement. They were matched by number and order.',
        notInLog:
          'The log has only a reference to an object of type {type}, not its content.',
        notFormatted: 'Could not be formatted and is shown as it was.',
      },
    },
    propertiesYaml: {
      description:
        'Convert .properties files to YAML and YAML to .properties as Spring Boot reads them, with a warning wherever a value or key could mean something else.',
      toYaml: 'Properties → YAML',
      toProperties: 'YAML → Properties',
      swap: 'Swap input and result',
      asciiOnly: 'Write \\uXXXX',
      asciiOnlyTooltip:
        'Writes letters outside ASCII in keys and values as \\uXXXX, because Spring Boot reads .properties files as ISO-8859-1 by default. Comments stay readable.',
      propertiesInput: 'Properties input',
      propertiesOutput: 'Properties output',
      yamlInput: 'YAML input',
      yamlOutput: 'YAML output',
      propertiesPlaceholder: 'server.port=8080',
      yamlPlaceholder: 'server:\n  port: 8080',
      failed: 'The text could not be converted',
      line: 'Line {line}',
      checkResult: 'Check these lines',
      problem: {
        badUnicode:
          '{detail} is not complete: \\u needs four hexadecimal digits.',
        rootNotMap:
          'Spring expects keys at the top of a document, not a list or a single value.',
        badKey: 'A key must be text or a number, not empty, a list or a map.',
        badAlias:
          '{detail} does not lead to usable data. The anchor is missing, contains itself or is not a map.',
        badTag: 'The tag {detail} is not supported or does not fit the value.',
        tooLarge: 'The aliases expand to more than 200,000 values.',
      },
      warning: {
        duplicateKey:
          '{key} is defined more than once in the same map. Spring Boot does not start with this YAML. The result has the last value.',
        repeatedName: '{key} is defined more than once. The last value is used.',
        inputNotAscii:
          'This is the first line with letters outside ASCII. Spring Boot reads .properties files as ISO-8859-1 by default, so your program gets other letters today. The YAML has the text as you see it.',
        outputNotAscii:
          'This is the first line with letters outside ASCII. Spring Boot reads .properties files as ISO-8859-1 by default, so your program gets other letters. Turn on “Write \\uXXXX” to avoid this.',
        valueAndParent:
          '{key} has a value and is also the parent of other keys. Spring may not bind both.',
        listGap:
          'The indexes of {key} have gaps, so it is not a list in YAML. Spring cannot bind a list with gaps.',
        mixedList:
          '{key} has indexes and other keys, so it is not a list in YAML.',
        separatorIgnored:
          'This --- does not separate documents, because the line above or below is a comment with the same character.',
        versionsDiffer:
          '{key}: Spring Boot (YAML 1.1) reads {value} as {read}, but YAML 1.2 reads {other}. Use quotes to keep the text.',
        valueChanged:
          '{key}: {value} is read as {read}. Use quotes to keep the text.',
        date: '{key}: Spring Boot reads {value} as text, but other YAML 1.1 parsers read a date.',
        keyRead:
          'The key {key} is not text, so Spring calls it {read}. Use quotes to keep the name.',
        aliasExpanded:
          '{key}: The alias {value} is replaced by a copy of its data.',
        mergeExpanded: 'The merge key << is replaced by copies of its data.',
        emptyList:
          '{key}: Properties have no empty list. Spring reads this as an empty value.',
        emptyMap:
          '{key}: Properties have no empty map. Spring reads this as an empty value.',
        commentMoved:
          'The comments of {key} were moved below it, because Spring Boot ignores a separator next to a comment.',
      },
    },
    apiBurstTest: {
      description: 'Simple browser-based load testing for quick API checks',
      // Controls
      run: 'Run',
      stop: 'Stop',
      reset: 'Reset',
      running: 'Running...',
      // Target
      target: 'Target',
      urlPlaceholder: 'https://api.example.com/endpoint',
      method: 'Method',
      // Query Parameters
      params: 'Parameters',
      addParam: 'Add Parameter',
      maxParamsReached: 'Maximum parameters reached',
      // Load config
      loadConfig: 'Load Configuration',
      http2Mode: 'HTTP/2 Mode',
      concurrency: 'Concurrency',
      loadMode: 'Load Mode',
      mode: {
        requests: 'Requests',
        duration: 'Duration',
      },
      requestsCount: 'Total Requests',
      duration: 'Duration',
      seconds: 'sec',
      maxRequests: 'Max:',
      maxDuration: 'Max:',
      concurrencyLimit: '(max: {n})',
      // Rate limit
      rateLimit: {
        label: 'Rate Limit',
        none: 'None',
        global: 'Global',
        perWorker: 'Per Worker',
      },
      qps: 'req/s',
      rpsUnit: 'req/s',
      timeoutSeconds: 'Timeout',
      // Cookie option
      includeCookies: 'Cookies',
      includeCookiesTooltip: 'Include cookies in requests. Only available when Chrome Extension is connected. Useful for testing authenticated endpoints.',
      // Tooltips for technical terms
      tooltip: {
        http2Mode:
          'Enable HTTP/2 multiplexing for higher concurrency. Target server must support HTTP/2.',
        concurrency:
          'Number of parallel requests. Higher values generate more load.',
        loadModeRequests:
          'Send a fixed number of total requests. Test completes when all requests finish.',
        loadModeDuration:
          'Send requests continuously for a fixed duration. Test completes when time expires.',
        rateLimitNone: 'No rate limiting. Requests are sent as fast as possible.',
        rateLimitGlobal:
          'Limit total requests per second across all workers. Provides consistent throughput.',
        rateLimitPerWorker:
          'Each concurrent worker is limited to this rate. Total QPS = workers × rate.',
        timeout:
          'Maximum time to wait for each request to complete. Requests exceeding this are marked as timeout errors.',
        p50: '50th percentile (median). Half of requests completed faster than this.',
        p90: '90th percentile. 90% of requests completed faster than this.',
        p95: '95th percentile. Only 5% of requests took longer than this. Common SLA metric.',
        p99: '99th percentile. Only 1% of requests took longer than this. Captures tail latency.',
        rps: 'Requests per second. Measures throughput - how many requests completed each second.',
        errorRate: 'Percentage of requests that failed (timeouts, network errors, HTTP 4xx/5xx).',
        bodyHandling: 'How to handle response body. Affects performance and memory usage.',
        bodyCancel: 'Cancel body stream immediately (fastest). No body data captured. Best for latency testing.',
        bodyStream: 'Read body as stream (medium). Captures size but skips text decoding.',
        bodyFull: 'Read and decode full body (slowest). Required for content validation.',
        networkTiming: 'Network timing from Resource Timing API. May be unavailable for cross-origin requests without Timing-Allow-Origin header.',
        protocol: 'Detected HTTP protocol (h2, http/1.1, h3). Requires Timing-Allow-Origin header for cross-origin.',
        stalledTime: 'Time spent waiting in browser queue before request was sent. High values indicate connection pool saturation.',
      },
      // Body Handling Mode
      bodyHandling: {
        label: 'Response Body',
        cancel: 'Skip',
        stream: 'Stream',
        full: 'Full',
        cancelDesc: 'Skip body download entirely (fastest, lowest memory)',
        streamDesc: 'Read body size without text decoding (medium)',
        fullDesc: 'Read and decode full body (slowest, most accurate size)',
      },
      // Headers
      headers: 'Headers',
      addHeader: 'Add Header',
      maxHeadersReached: 'Maximum headers reached',
      // Body
      body: {
        label: 'Body',
        placeholder: 'Request body...',
        notSupported: 'Body is not available for GET/HEAD requests',
        raw: 'Raw',
        json: 'JSON',
        form: 'Form',
        rawHint: 'Plain text body',
        jsonHint: 'JSON format (auto sets Content-Type)',
        formHint: 'URL-encoded form data (key=value&...)',
      },
      // Results
      results: {
        summary: 'Summary',
        details: 'Details',
        totalRequests: 'Total',
        rps: 'RPS',
        p95Latency: 'p95',
        errorRate: 'Errors',
        histogram: 'Response time histogram',
        latencyDistribution: 'Latency distribution',
        statusCodes: 'Status code distribution',
        errors: 'Errors breakdown',
        noData: 'No data available',
        noErrors: 'No errors occurred',
        perSecond: '/sec',
        withinDuration: 'in {duration}',
        avg: 'Average',
        min: 'Fastest',
        max: 'Slowest',
        // Detailed summary
        detailedSummary: 'Test Summary',
        totalTime: 'Total Time',
        fastest: 'Fastest',
        slowest: 'Slowest',
        average: 'Average',
        requestsPerSec: 'Avg RPS',
        peakRps: 'Peak RPS',
        totalData: 'Total Data',
        sizePerRequest: 'Size/Request',
        successFailure: 'Success / Failure',
        startTime: 'Start',
        endTime: 'End',
      },
      // Time series graphs
      graph: {
        rps: 'RPS Over Time',
        latency: 'Latency Over Time',
        errors: 'Errors Over Time',
      },
      // Errors
      errors: {
        type: 'Error Type',
        count: 'Count',
        percentage: '%',
        total: 'Total',
        timeout: 'Timeout',
        cors: 'CORS Blocked',
        network: 'Network Error',
        aborted: 'Aborted',
        http4xx: 'HTTP 4xx',
        http5xx: 'HTTP 5xx',
      },
      // Validation Errors
      error: {
        concurrencyExceedsRequests: 'Concurrency cannot exceed total requests',
        bodyTooLarge: 'The body is larger than 1 MB. Shorten it to run the test.',
        runFailed: 'The test could not be run. Check the settings and try again.',
      },
      // Export
      export: {
        json: 'JSON',
        csv: 'CSV',
        copySummary: 'Copy Summary',
        copyHeyCommand: 'Copy hey CLI Command',
      },
      shareLink: 'Share',
      // Warnings
      warning: {
        responsibleUse: 'Responsible Use Notice',
        responsibleUseDesc:
          'This tool is for testing APIs you own or have explicit permission to test. Unauthorized load testing may violate terms of service or laws. All requests originate from your browser - your IP will be visible to the target server.',
        highConcurrency: 'High concurrency may affect browser performance and target server',
        largeRequests: 'Large number of requests. Ensure you have permission to test this endpoint.',
        longDuration: 'Long-duration test. Monitor browser memory usage.',
        highQps: 'High QPS may be throttled by browser or network',
        externalDomain: 'Testing external domains may violate their terms of service',
        // Browser limitations
        browserLimitations: 'Browser-Based Limitations',
        maxConnections: 'HTTP/1.1: max {max} connections | HTTP/2 mode: up to {maxHttp2} (requires server support)',
        jsOverhead: 'JavaScript runtime overhead affects throughput vs native tools (hey, wrk)',
        notProduction: 'Not suitable for production load testing - use CLI tools for accurate results',
        performanceGap: '⚠️ Results may differ 5x or more from CLI tools (hey, wrk, ab) - use for quick checks only',
        // Tab visibility warning
        tabHidden: 'Test is running slower - tab is hidden',
        tabHiddenDesc: 'The test continues, but the browser throttles background tabs. Keep this tab visible for accurate results.',
        // Preflight warnings
        preflightWarning: 'CORS Preflight Warning',
        preflightDesc: 'These settings will trigger OPTIONS preflight requests, doubling latency:',
        preflightMethod: 'HTTP method "{method}" triggers preflight',
        preflightAuth: 'Authorization header triggers preflight',
        preflightHeader: 'Custom header "{header}" triggers preflight',
        preflightContentType: 'Content-Type "{type}" triggers preflight',
        preflightJsonBody: 'JSON body implies Content-Type "{type}", which triggers preflight',
        preflightCountOne: '{count} setting will trigger preflight',
        preflightCount: '{count} settings will trigger preflight',
        preflightTip: 'Tip: Use simple requests (GET/POST with text/plain) to avoid preflight, or use the Chrome Extension for CORS-free requests.',
      },
      // Network timing info
      networkTiming: {
        title: 'Network Timing',
        protocol: 'Protocol',
        protocolUnknown: 'Unknown',
        protocolNote: '(requires Timing-Allow-Origin)',
        avgNetworkLatency: 'Avg Network Latency',
        avgStalled: 'Avg Queued Time',
        sampleCount: 'Timing Samples',
        noData: 'Network timing unavailable',
        noDataNote: 'Cross-origin requests require Timing-Allow-Origin header',
        toolLatency: 'Tool Latency',
        toolLatencyNote: '(includes browser queue time)',
        highQueueTime: 'High queue time',
        limitedData: '(limited data - missing Timing-Allow-Origin)',
      },
      // Acknowledgment modal
      acknowledgment: {
        title: 'Confirmation Required',
        subtitle: 'Please acknowledge before testing',
        warning: 'Unauthorized load testing may be illegal and violate terms of service.',
        permission: 'I have permission to test this endpoint',
        ipVisible: 'I understand requests will be sent from my IP address',
        confirm: 'I Understand, Run Test',
      },
      // Empty state
      emptyState: 'Configure a target URL and run the test',
      toRun: 'to run test',
      // CORS notice
      corsNotice: 'CORS-enabled APIs only. Browser restrictions apply.',
    },
  },
  // Page titles and descriptions for search results and browser tabs, used by
  // the build and the app through lib/seo.ts, which appends the site name.
  // Start with the words people search for. With the site name, a title has up
  // to 60 characters (35 in ko, ja, zh), a description up to 155 (80).
  meta: {
    home: {
      title: 'Free Online Developer Tools',
      description:
        'Online tools for developers: format JSON, convert Unix timestamps and Base64, test regex and APIs, decode JWTs. Your input is processed in your browser.',
    },
    json: {
      title: 'JSON Formatter & Viewer',
      description:
        'Format, validate and view JSON online. Browse it as a collapsible tree, search, sort keys, minify, and copy or download the result.',
    },
    url: {
      title: 'URL Encoder & Decoder',
      description:
        'Percent-encode text for URLs or decode encoded URLs back to readable text. Handles Unicode as UTF-8 and can write spaces as + instead of %20.',
    },
    base64: {
      title: 'Base64 Encode & Decode',
      description:
        'Encode text to Base64 or decode Base64 to text online. Supports UTF-8, including emoji and CJK characters, and URL-safe Base64.',
    },
    time: {
      title: 'Unix Timestamp Converter: Epoch to Date',
      description:
        'Convert Unix timestamps in seconds or milliseconds to dates, and ISO 8601 dates back to epoch time. Shows local time, UTC and other time zones.',
    },
    yaml: {
      title: 'YAML to JSON & JSON to YAML Converter',
      description:
        'Convert YAML to JSON or JSON to YAML online. Points to the line of a YAML syntax error. Open a file, set the indent, copy or download.',
    },
    diff: {
      title: 'Text Compare & Diff Checker',
      description:
        'Compare two texts online and see what was added, removed or changed, down to the character. Split or unified view, ignore case or whitespace.',
    },
    cron: {
      title: 'Cron Expression Parser & Next Run Times',
      description:
        'Explain a cron expression in plain English and list its next run times. Supports UNIX, Quartz, AWS EventBridge, Kubernetes and Jenkins syntax.',
    },
    hash: {
      title: 'SHA-256, MD5 Hash & HMAC Generator',
      description:
        'Generate MD5, SHA-1, SHA-256 and SHA-512 hashes for text or files up to 100 MB. Create and verify HMAC signatures with your own key.',
    },
    uuid: {
      title: 'UUID Generator: v4, v7 & ULID',
      description:
        'Generate random UUID v4, time-ordered UUID v7 and ULID online. Create up to 100 IDs at once in lowercase or uppercase and copy them all.',
    },
    password: {
      title: 'Random Password Generator',
      description:
        'Generate random passwords of 4 to 128 characters. Choose letters, numbers and symbols, leave out look-alike characters, and see the strength.',
    },
    urlParser: {
      title: 'URL Parser & Query String Viewer',
      description:
        'Split a URL into protocol, host, path, query parameters and fragment. See decoded and raw parameter values and copy any part.',
    },
    regex: {
      title: 'Regex Tester for JavaScript',
      description:
        'Test JavaScript regular expressions as you type. See matches highlighted, inspect capture groups and named groups, and preview replacements.',
    },
    jwtDecoder: {
      title: 'JWT Decoder & Signature Verifier',
      description:
        'Decode a JWT online to read its header and payload and check its expiry. Verify the signature with an HMAC secret or an RSA or ECDSA public key.',
    },
    jwtEncoder: {
      title: 'JWT Encoder & Generator (HS256)',
      description:
        'Create a JWT from your own header and payload and sign it with HS256, HS384 or HS512. The token is generated in your browser.',
    },
    stringLength: {
      title: 'Character Counter: String Length & Bytes',
      description:
        'Count characters with and without spaces, words, lines and UTF-8 bytes. Type or paste text, open a file, or load text from a URL.',
    },
    curl: {
      title: 'cURL Command Parser & Viewer',
      description:
        'Paste a cURL command to see its method, URL, query parameters, headers, cookies and body. Copy single values or open the request in the API Tester.',
    },
    apiTester: {
      title: 'Online API Tester & REST Client',
      description:
        'Send GET, POST, PUT, PATCH and DELETE requests from your browser. Edit headers and body, paste cURL, view JSON responses and keep a history.',
    },
    apiDiff: {
      title: 'Compare API Responses (JSON Diff)',
      description:
        'Send the same request to two domains and compare the JSON responses side by side. Different values and missing fields are highlighted.',
    },
    imageStudio: {
      title: 'Image Resizer, Cropper & Converter',
      description:
        'Crop, resize, rotate and flip images, then export them as PNG, JPEG or WebP. Images are edited in your browser and never uploaded.',
    },
    videoStudio: {
      title: 'Video Trimmer, Cropper & Converter',
      description:
        'Trim videos, remove parts, crop, resize and export them as MP4 or WebM. Videos are processed in your browser and never uploaded.',
    },
    sql: {
      title: 'SQL Formatter & MyBatis Log to SQL',
      description:
        'Format or minify SQL for MySQL, PostgreSQL, Oracle, SQL Server and SQLite. Turn MyBatis Preparing and Parameters log lines into readable SQL.',
    },
    propertiesYaml: {
      title: 'Properties to YAML & YAML to Properties',
      description:
        'Convert Spring Boot application.properties to YAML and back. Keeps comments, quotes risky values and warns where YAML 1.1 and 1.2 disagree.',
    },
    apiBurstTest: {
      title: 'HTTP API Load Testing Tool',
      description:
        'Run a quick load test on your own API from the browser. See requests per second, p50 to p99 latency, status codes and errors.',
    },
  },
  ads: {
    label: 'Advertisement',
  },
} as const;

// Helper type to convert literal string types to string
type DeepStringify<T> = T extends string
  ? string
  : T extends object
  ? { [K in keyof T]: DeepStringify<T[K]> }
  : T;

// Export type derived from en-US (source of truth)
// DeepStringify converts all literal string types to 'string' to allow translations
export type I18nResource = DeepStringify<typeof enUS>;
