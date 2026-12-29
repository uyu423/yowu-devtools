// Spanish (es-ES)
import type { I18nResource } from './en-US';

export const esES = {
  common: {
    copy: 'Copiar',
    copyItem: 'Copiar {name}',
    copyAll: 'Copiar todo',
    copied: '¡Copiado!',
    copyFailed: 'Error al copiar',
    paste: 'Pegar',
    clear: 'Borrar',
    reset: 'Restablecer',
    share: 'Compartir',
    actions: 'Acciones',
    error: 'Error',
    loading: 'Cargando',
    download: 'Descargar',
    downloaded: '¡Descargado!',
    downloadJson: 'Descargar JSON',
    upload: 'Subir',
    changeFile: 'Cambiar archivo',
    export: 'Exportar',
    import: 'Importar',
    save: 'Guardar',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    close: 'Cerrar',
    minimize: 'Minimizar',
    expand: 'Expandir',
    search: 'Buscar',
    filter: 'Filtrar',
    apply: 'Aplicar',
    ok: 'OK',
    yes: 'Sí',
    no: 'No',
    resetTool: 'Restablecer herramienta',
    shareState: 'Compartir estado',
    input: 'Entrada',
    output: 'Salida',
    result: 'Resultado',
    options: 'Opciones',
    encode: 'Encode',
    decode: 'Decode',
    convert: 'Convertir',
    format: 'Formatear',
    minify: 'Minificar',
    validate: 'Validar',
    generate: 'Generar',
    parse: 'Analizar',
    indent: 'Sangría',
    spaces2: '2 espacios',
    spaces4: '4 espacios',
    copiedResult: 'Resultado copiado.',
    copiedToClipboard: 'Copiado al portapapeles',
    fullscreen: 'Pantalla completa',
    exitFullscreen: 'Salir de pantalla completa',
    processingLargeData: 'Procesando datos grandes...',
    workerTimeout:
      'El procesamiento superó los {seconds} segundos y se detuvo. Puede que la entrada sea demasiado grande.',
    workerCrash:
      'El procesamiento en segundo plano se detuvo inesperadamente. Inténtalo de nuevo.',
    noDataFound: 'No se encontraron datos',
    moreItems: 'Y {count} más',
    invalidInput: 'Entrada no válida',
    // File operations
    fileDownloadSuccess: 'Archivo descargado correctamente',
    fileDownloadFailed: 'Error al descargar el archivo',
    fileTooLarge:
      'El archivo es demasiado grande. El tamaño máximo es {size}MB',
    fileLoadedSuccess: 'Archivo "{name}" cargado correctamente',
    fileReadFailed: 'Error al leer el archivo',
    loadingFile: 'Cargando archivo...',
    accepted: 'Aceptados',
    allTextFiles: 'Todos los archivos de texto',
    max: 'Máx',
    chooseFile: 'Elegir archivo',
    fileTypeNotAccepted: 'Tipo de archivo no admitido. Aceptados: {types}',
    allFiles: 'Todos los archivos',
    // Fields
    numberRange: 'Introduce un número entero de {min} a {max}.',
    decimalRange: 'Introduce un número de {min} a {max}.',
    secretKey: {
      show: 'Mostrar clave',
      hide: 'Ocultar clave',
      remember: 'Recordar la clave en este navegador',
      notRemembered:
        'La clave no se guarda. Desaparece al recargar o cerrar la página.',
      remembered:
        'La clave queda guardada sin cifrar en este navegador hasta que desactives esta opción o pulses «Restablecer herramienta».',
      legacyTitle: 'La clave guardada se ha eliminado del navegador',
      legacy:
        'Una versión anterior la guardó aquí sin cifrar. Puedes seguir usándola hasta que recargues o cierres la página. Para conservarla, activa «Recordar la clave en este navegador».',
    },
    // Shared controls
    selectPlaceholder: 'Seleccionar...',
    resizePanels: 'Cambiar el tamaño de los paneles',
    resizeEditor: 'Cambiar el tamaño del editor',
    dragToResize: 'Arrastra para cambiar el tamaño',
    dragToResizeOrReset: 'Arrastra para cambiar el tamaño, haz doble clic para restablecer',
    moveDividerLeft: 'Mover el divisor a la izquierda',
    moveDividerRight: 'Mover el divisor a la derecha',
    makeEditorShorter: 'Reducir la altura del editor',
    makeEditorTaller: 'Aumentar la altura del editor',
    jsonItems: '{count} elementos',
    jsonKeys: '{count} claves',
    // Share/clipboard
    shareLinkCopied: 'Enlace de compartir copiado.',
    unableToCopyShareLink: 'No se pudo copiar el enlace de compartir.',
    sharedSuccessfully: 'Compartido correctamente.',
    unableToShare: 'No se pudo compartir.',
    sharedUrlInvalid:
      'La URL compartida no es válida. Restaurando estado por defecto.',
    unableToCopy: 'No se pudo copiar al portapapeles.',
    // Loading parts of the app
    toolLoadFailed: 'No se pudo cargar esta herramienta.',
    toolLoadFailedHint:
      'Comprueba la conexión e inténtalo de nuevo. Si no funciona, recarga la página.',
    languageLoadFailed:
      'No se pudo cargar el idioma. Comprueba la conexión e inténtalo de nuevo. Si no funciona, guarda tu trabajo y recarga la página.',
    tryAgain: 'Intentar de nuevo',
    reloadPage: 'Recargar la página',
    changeNotSaved:
      'El navegador no pudo guardar este cambio. Se conserva hasta que recargues o cierres esta página.',
    storedDataKept:
      'Los datos guardados anteriormente no se pueden leer, así que no se han reemplazado. Los cambios nuevos se conservan hasta que recargues o cierres esta página. Para volver a guardar, elimina los datos antiguos en «Gestor de almacenamiento local».',
    openInJsonViewer: 'Abrir en JSON Viewer',
    // Rows of parameters and headers
    keyValue: {
      key: 'Clave',
      value: 'Valor',
      parameter: 'Parámetro',
      header: 'Encabezado',
      add: 'Añadir',
      remove: 'Eliminar',
      empty: '(vacío)',
      disabled: 'desactivado',
    },
    // Request tools
    request: {
      method: 'Método',
      url: 'URL',
      urlMissing: 'Introduce la URL de la solicitud.',
      urlInvalid: 'Introduce una URL completa que empiece por http:// o https://.',
      stop: 'Detener',
      response: 'Respuesta',
    },
    undo: 'Deshacer',
    // Pipeline/Processing
    enable: 'Habilitar',
    disable: 'Deshabilitar',
    processing: 'Procesando...',
    copying: 'Copiando...',
    help: 'Ayuda',
    details: 'Detalles',
    mode: 'Modo',
    view: 'Vista',
    moreActions: 'Más acciones',
    editorTabHint: 'Para salir del editor, pulsa Escape y después Tab.',
    load: 'Cargar',
    // Common options for Image/Video Studio
    aspectRatio: {
      free: 'Libre',
      square: 'Cuadrado',
      custom: 'Personalizado',
    },
    resizeMode: {
      contain: 'Contener',
      containDesc:
        'Ajustar dentro de los límites, puede tener relleno/letterbox',
      cover: 'Cubrir',
      coverDesc: 'Llenar límites, puede recortar bordes',
      stretch: 'Estirar',
      stretchDesc: 'Ignorar relación de aspecto',
    },
    quality: {
      low: 'Baja (Rápida)',
      medium: 'Media',
      high: 'Alta (Mejor)',
    },
    // Image Studio and Video Studio
    studio: {
      pipeline: 'Pipeline',
      stepsOn: 'Pasos activos: {count}',
      resetPipeline: 'Restablecer configuración del pipeline',
      runExport: 'Ejecutar y exportar',
      preview: 'Vista previa',
      aspectRatio: 'Relación de aspecto',
      aspectRatioHelp: 'La selección mantiene esta relación entre ancho y alto.',
      ratioWidth: 'Ancho de la relación',
      ratioHeight: 'Alto de la relación',
      width: 'Ancho (px)',
      height: 'Alto (px)',
      selectAll: 'Seleccionar todo',
      cropHint:
        'Arrastra la selección en la vista previa o muévela con las flechas: 1 píxel, o 10 con Mayús.',
      moveSelection: 'Mover la selección',
      corner: {
        nw: 'Esquina superior izquierda de la selección',
        ne: 'Esquina superior derecha de la selección',
        sw: 'Esquina inferior izquierda de la selección',
        se: 'Esquina inferior derecha de la selección',
      },
      lockAspect: 'Bloquear relación de aspecto',
      resizeMode: 'Modo de redimensionamiento',
      resizeModeHelp: 'Cómo manejar las diferencias de relación de aspecto',
      resizePresets: 'Tamaños habituales',
      useOriginal: 'Usar original ({size})',
      format: 'Formato',
      suffix: 'Sufijo del nombre de archivo',
      suffixHelp: 'Texto para añadir al nombre de archivo original',
      outputFileName: 'Nombre del archivo de salida',
    },
    // Chrome Extension Status (shared across tools)
    extension: {
      checking: 'Verificando...',
      notConnected: 'No conectado',
      permissionRequired: 'Permiso requerido',
      connected: 'CORS Bypass Listo',
      tooltipChecking: 'Verificando conexión de extensión...',
      tooltipNotConnected:
        'Extensión no detectada. Instala la extensión CORS Helper para evitar restricciones CORS. Haz clic para reintentar.',
      tooltipPermissionRequired:
        'Extensión detectada pero necesita permiso para este dominio. Haz clic en el icono de la extensión y permite el acceso.',
      tooltipConnected:
        '¡Extensión conectada! Las restricciones CORS se evitarán automáticamente cuando sea necesario.',
      install: 'Instalar extensión',
      installTooltip:
        'Instala la extensión para evitar restricciones CORS. No es necesario si la API permite solicitudes de origen cruzado.',
    },
    videoQuality: {
      fast: 'Rápido',
      fastDesc: 'Codificación más rápida, archivo más grande',
      balanced: 'Equilibrado',
      balancedDesc: 'Buen equilibrio de velocidad y calidad',
      highQuality: 'Alta calidad',
      highQualityDesc: 'Mejor calidad, codificación más lenta',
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
      managePresets: 'Gestionar preajustes',
      privacyNotice:
        'Los preajustes se almacenan solo localmente en su navegador. Nunca se envían a ningún servidor. Use Exportar/Importar para respaldar o transferir sus preajustes.',
      saveCurrentSettings: 'Guardar configuración actual como preajuste',
      namePlaceholder: 'Nombre del preajuste (ej: "Redes sociales 1080p")',
      descriptionPlaceholder: 'Descripción (opcional)',
      nameRequired: 'El nombre del preajuste es requerido',
      savePreset: 'Guardar preajuste',
      savedPresets: 'Preajustes guardados',
      noPresets:
        'Aún no hay preajustes guardados. ¡Guarde su primer preajuste arriba!',
      load: 'Cargar',
      remove: 'Eliminar',
      added: 'Preajuste guardado exitosamente',
      loaded: 'Preajuste cargado: {name}',
      removed: 'Preajuste eliminado',
      clearedAll: 'Todos los preajustes eliminados',
      clearQuestion: '¿Eliminar todos los preajustes?',
      clearWarning: 'Preajustes guardados: {count}. Se eliminan todos. No se puede deshacer.',
      clearAll: 'Eliminar todo',
      exportAll: 'Exportar todos los preajustes a archivo',
      importAll: 'Importar preajustes desde archivo',
      importSuccess: '{count} preajustes importados exitosamente',
      importFailed: 'Error al importar preajustes',
      invalidFormat: 'Formato de archivo no válido',
      invalidJson: 'No se pudo analizar el JSON',
    },
  },
  shareModal: {
    title: 'Compartir {toolName}',
    sensitiveWarningTitle: 'Advertencia de datos sensibles',
    sensitiveWarningDescription:
      'Esta herramienta puede contener información sensible. Comparta enlaces solo con partes de confianza. Los datos compartidos serán visibles para cualquier persona con el enlace.',
    includedInShareLink: 'Incluido en el enlace:',
    excludedUiOnly: 'Excluido (solo UI):',
    notShared: 'no compartido',
    footerNote:
      'El enlace de compartir se copiará a su portapapeles. Su contenido se guarda solo en el propio enlace y no se envía a nuestros servidores.',
    generateShareLink: 'Generar enlace para compartir',
    copyLink: 'Copiar enlace',
    urlTooLongTitle: 'Enlace demasiado largo',
    urlTooLongDescription:
      'El enlace es demasiado largo ({length} caracteres, máximo {maxLength}). Por favor, reduzca los datos de entrada para crear un enlace compartible.',
    secretsFound: 'Lo que has introducido parece contener contraseñas, claves, tokens o cookies.',
    secretsTitle: 'Secretos encontrados',
    secretsDescription:
      'Sin secretos, el enlace conserva estos nombres y deja vacíos sus valores. Lo que has introducido no cambia. Con secretos, cualquiera que tenga el enlace puede leerlos.',
    tooLongWithSecrets: 'Con secretos, el enlace sería demasiado largo.',
    copyWithoutSecrets: 'Copiar sin secretos',
    copyWithSecrets: 'Copiar con secretos',
    shareWithoutSecrets: 'Compartir sin secretos',
    shareWithSecrets: 'Compartir con secretos',
    secretKind: {
      header: 'encabezado',
      parameter: 'parámetro',
      path: 'ruta de la URL',
      cookie: 'cookies',
      credentials: 'usuario y contraseña',
      body: 'cuerpo',
      option: 'opción de cURL',
      key: 'clave',
    },
  },
  pwa: {
    appReadyOffline: 'La aplicación está lista para usar sin conexión',
    youAreOffline: 'Actualmente estás sin conexión',
    newVersionAvailable: 'Nueva versión disponible',
    newVersionDescription:
      'Actualiza ahora o se aplicará automáticamente la próxima vez que abras la aplicación.',
    updateNow: 'Actualizar ahora',
    updating: 'Actualizando...',
    later: 'Más tarde',
    installApp: 'Instalar aplicación',
    installAppDescription:
      'Instala esta aplicación en tu dispositivo para un acceso rápido y uso sin conexión.',
    install: 'Instalar',
    notNow: 'Ahora no',
  },
  sidebar: {
    appName: "Yowu's DevTools",
    goToYowuDev: 'Ir a yowu.dev',
    favorites: 'Favoritos',
    recentTools: 'Recientes',
    allTools: 'Todas las herramientas',
    suggestFeature: 'Sugerir una función',
    reportBug: 'Reportar un error',
    removeFromFavorites: 'Quitar de favoritos',
    addToFavorites: 'Añadir a favoritos',
    removeToolFromFavorites: 'Quitar {tool} de favoritos',
    addToolToFavorites: 'Añadir {tool} a favoritos',
    home: 'Inicio',
    skipToContent: 'Saltar al contenido',
    theme: 'Tema',
    toolOrder: 'Orden de las herramientas en la barra lateral',
    lightMode: 'Modo claro',
    systemMode: 'Modo sistema',
    darkMode: 'Modo oscuro',
    language: 'Idioma',
    selectLanguage: 'Seleccionar idioma',
    settings: 'Configuración',
    storageManager: 'Gestor de almacenamiento local',
    storageManagerDescription: 'Consulta o limpia los datos locales guardados por menú.',
    storageMenuLabel: 'Grupo',
    storageMenuAll: 'Todos los grupos',
    storageMenuUnknown: 'otros',
    storageGroupCommon: 'Configuración común',
    storageGroupShared: 'Caché compartida',
    storageGroupTool: 'Herramienta: {tool}',
    storageGroupLegacy: 'Legado/otros',
    storageSummary: '{count} ítems · {size}',
    storageKey: 'Clave',
    storageValuePreview: 'Vista previa',
    storageSize: 'Tamaño',
    storageDeleteKey: 'Eliminar clave',
    storageDeleteMenu: 'Eliminar datos del menú',
    storageDeleteQuestion: '¿Eliminar los datos guardados?',
    storageDeleteKeyConfirm: '¿Eliminar "{key}"? No se puede deshacer.',
    storageDeleteMenuConfirm: '¿Eliminar los {count} elementos de "{menu}"?',
    storageNoData: 'No hay entradas en el almacenamiento local.',
    storageEmptyValue: '(vacío)',
    storageRefresh: 'Actualizar',
    // License info
    license: 'Licencia',
    sourceCode: 'Código',
    noWarranty: 'Sin garantía',
    // Sort options
    sortAlphabetical: 'Alfabético',
    sortAdded: 'Orden predeterminado',
    sortNewest: 'Más reciente',
    // Collapse/Expand
    collapseSidebar: 'Contraer barra lateral',
    expandSidebar: 'Expandir barra lateral',
    openMenu: 'Abrir menú',
    closeMenu: 'Cerrar menú',
    // Beta badge
    beta: 'Beta',
    betaTooltip:
      'Esta función es experimental y puede ser inestable. La estamos probando y mejorando activamente.',
  },
  commandPalette: {
    navigate: 'Navegar',
    select: 'Seleccionar',
    close: 'Cerrar',
  },
  toolSearch: {
    label: 'Buscar herramientas',
    example: 'Ejemplo: json, hash, comparar',
    found: 'Herramientas encontradas: {count}. Enter abre la primera.',
    empty:
      'Ninguna herramienta coincide con "{query}". Prueba otra palabra, por ejemplo json o comparar.',
    showAll: 'Mostrar todas',
  },
  toolCategory: {
    convert: 'Conversión y formato',
    text: 'Texto y expresiones',
    security: 'Seguridad y generadores',
    api: 'API y HTTP',
    media: 'Imágenes y video',
  },
  // One short line per tool, for the home page and the command palette. About 30
  // characters fit into one line of a card.
  toolSummary: {
    json: 'Formatea y valida JSON',
    url: 'Codifica y decodifica URL',
    base64: 'Codifica y decodifica Base64',
    time: 'Convierte timestamps y fechas',
    yaml: 'Convierte entre YAML y JSON',
    diff: 'Compara dos textos',
    cron: 'Explica expresiones cron',
    hash: 'Calcula hashes y HMAC',
    uuid: 'Genera UUID y ULID',
    password: 'Genera contraseñas aleatorias',
    urlParser: 'Divide una URL en sus partes',
    regex: 'Prueba patrones y reemplazos',
    jwtDecoder: 'Lee JWT y verifica firmas',
    jwtEncoder: 'Crea JWT firmados',
    stringLength: 'Cuenta caracteres y bytes',
    curl: 'Explica un comando cURL',
    apiTester: 'Envía solicitudes HTTP',
    apiDiff: 'Compara dos respuestas de API',
    imageStudio: 'Recorta y convierte imágenes',
    videoStudio: 'Recorta y convierte videos',
    apiBurstTest: 'Mide una API bajo carga',
    sql: 'Formatea SQL y logs de MyBatis',
    propertiesYaml: 'Convierte archivos Spring Boot',
  },
  homepage: {
    intro:
      'Herramientas para desarrolladores que procesan tus datos en tu navegador, no en nuestros servidores.',
    heroDescription:
      'Una caja de herramientas con privacidad primero para desarrolladores que quieren mantener sus datos en sus propias máquinas. Lo que introduces se procesa en tu navegador y nunca se envía a nuestros servidores. Código abierto y auditable, con más de 20 herramientas incluyendo visor JSON, probador de API, analizador cURL, probador de regex, generador de hash y más. Rápido, seguro y confiable.',
    whyItExists: 'Por qué existe',
    privacyFirst: 'Privacidad primero',
    privacyFirstDescription:
      'lo que introduces se procesa en tu navegador y no lo recopilamos. Usamos Google Analytics para estadísticas de uso agregadas (como qué herramienta se abrió) y Google AdSense para los anuncios.',
    fastEfficient: 'Rápido y eficiente',
    fastEfficientDescription:
      'Command Palette para navegación rápida, soporte de arrastrar y soltar archivos, y Web Workers para manejar grandes conjuntos de datos sin congelar tu navegador.',
    installablePwa: 'PWA instalable',
    installablePwaDescription:
      'funciona sin conexión, se instala como una aplicación independiente, y se actualiza automáticamente cuando hay nuevas versiones disponibles.',
    openAuditable: 'Abierto y auditable',
    openAuditableDescription:
      'cada línea de código es pública. Puedes verificar qué hace cada herramienta y cómo procesa tus datos.',
    hostedOn:
      'Alojado en GitHub Pages como un sitio estático. Todo el procesamiento ocurre en tu navegador.',
    viewOnGithub: 'Ver en GitHub',
  },
  tool: {
    json: {
      description:
        'Formatea JSON instantáneamente y explora la estructura en árbol.',
      inputTitle: 'Entrada JSON',
      inputPlaceholder: '{"key": "value"}',
      sortKeys: 'Ordenar Keys',
      treeDepth: 'Profundidad del árbol',
      expandAllLevels: 'Expandir todo',
      setToLevel: 'Establecer en nivel {n}',
      viewTree: 'Tree',
      viewPretty: 'Pretty',
      viewMinified: 'Minified',
      searchPlaceholder: 'Buscar...',
      searchPosition: 'Coincidencia {position} de {count}',
      searchNoMatch: 'No hay coincidencias. Prueba con un texto más corto.',
      searchPrevious: 'Coincidencia anterior',
      searchNext: 'Coincidencia siguiente',
      inputNotSaved:
        'Esta entrada es demasiado grande para guardarla en el navegador. Si recargas la página, tendrás que abrirla de nuevo.',
      treeView: 'Tree View',
      prettyJson: 'Pretty JSON',
      minifiedJson: 'Minified JSON',
      pasteJsonHint: 'Pega JSON en la entrada para ver el resultado.',
      processingLargeJson: 'Procesando JSON grande...',
      jsonParsingFailed: 'Error al analizar JSON',
      copiedJson: 'JSON copiado.',
      copyJson: 'Copiar JSON',
      copyPrettyJson: 'Copiar Pretty JSON',
      copyMinifiedJson: 'Copiar Minified JSON',
      copiedPrettyJson: 'Pretty JSON copiado.',
      copiedMinifiedJson: 'Minified JSON copiado.',
      downloadPretty: 'Descargar Pretty',
      downloadMinified: 'Descargar Minified',
      indentTooltip: 'Elige cuántos espacios usar al formatear JSON.',
      sortKeysTooltip:
        'Ordena las keys del objeto alfabéticamente antes de formatear.',
      treeDepthTooltip:
        'Controla cuántos niveles se expanden automáticamente en la vista de árbol.',
    },
    url: {
      description:
        'Transforma parámetros de consulta o segmentos de ruta de forma segura.',
      inputPlaceholder: 'Escribe o pega contenido aquí...',
      resultPlaceholder: 'El resultado aparecerá aquí...',
      useSpacePlus: 'Usar + para espacios',
      useSpacePlusTooltip:
        "Codifica espacios como '+' en lugar de '%20', como los formularios HTML.",
      inputOutputSwap: 'Intercambiar entrada/salida',
      encodingFailed: 'Error al codificar',
      decodingFailed: 'Error al decodificar',
    },
    base64: {
      description: 'Codifica o decodifica texto UTF-8, incluyendo Base64URL.',
      textInput: 'Entrada de texto',
      base64Input: 'Entrada Base64',
      textPlaceholder: 'Escribe texto para codificar...',
      base64Placeholder: 'Pega cadena Base64...',
      resultPlaceholder: 'El resultado aparecerá aquí...',
      urlSafe: 'URL Safe',
      urlSafeTooltip:
        'Usa el alfabeto Base64 seguro para URL (- y _), omitiendo el relleno.',
      inputOutputSwap: 'Intercambiar entrada/salida',
      conversionFailed: 'Error en conversión Base64',
      notUtf8:
        'Estos datos no son texto UTF-8 válido. Los bytes que no se pudieron leer se muestran como \uFFFD.',
    },
    time: {
      description: 'Convierte entre timestamps Epoch y cadenas ISO8601.',
      epochTimestamp: 'Epoch Timestamp',
      epochPlaceholder: 'Ej: 1704067200000',
      isoDate: 'Fecha ISO 8601',
      isoPlaceholder: 'Ej: 2024-01-01T00:00:00.000Z',
      epochUnit: 'Unidad',
      milliseconds: 'milisegundos',
      seconds: 'segundos',
      local: 'Local',
      utc: 'UTC',
      localTimezone: 'Zona horaria local',
      utcTimezone: 'Zona horaria UTC',
      setToNow: 'Establecer ahora',
      basicFormats: 'Formatos básicos',
      standardFormats: 'Formatos estándar',
      humanReadable: 'Legible',
      timezoneFormats: 'Formatos por zona horaria',
      localTime: 'Hora local',
      unixSeconds: 'Unix (segundos)',
      unixMilliseconds: 'Unix (milisegundos)',
      humanReadableGlobal: 'Legible (Global)',
      humanReadableKorea: 'Legible (Corea)',
      dayOfWeek: 'Día de la semana',
      usEastern: 'Este de EE.UU.',
      usPacific: 'Pacífico de EE.UU.',
      uk: 'Reino Unido',
      koreaJapan: 'Corea/Japón',
      china: 'China',
      epochInputError: 'Error de entrada Epoch',
      isoInputError: 'Error de entrada ISO',
      pleaseEnterNumeric: 'Por favor ingresa un valor numérico.',
      numberOutOfRange: 'El número está fuera de rango.',
      epochValueInvalid: 'El valor Epoch no es válido.',
      isoFormatInvalid: 'El formato ISO 8601 no es válido.',
      epochTooltip:
        'El timestamp Epoch es el número de segundos o milisegundos desde el 1 de enero de 1970 UTC.',
      isoTooltip:
        'ISO 8601 es un estándar internacional para la representación de fechas y horas.',
      msTooltip:
        'Interpreta el valor como milisegundos desde 1970-01-01 UTC (formato JavaScript Date).',
      secTooltip:
        'Interpreta el valor como segundos desde 1970-01-01 UTC (formato Unix timestamp).',
      localTooltip:
        'Muestra las conversiones relativas a tu zona horaria local.',
      utcTooltip:
        'Muestra las conversiones relativas a UTC (Tiempo Universal Coordinado).',
    },
    yaml: {
      description:
        'Convierte en ambas direcciones e inspecciona errores de análisis rápidamente.',
      yamlInput: 'Entrada YAML',
      jsonInput: 'Entrada JSON',
      yamlOutput: 'Salida YAML',
      jsonOutput: 'Salida JSON',
      switchDirection: 'Cambiar dirección',
      conversionFailed: 'Error en conversión',
      convertingLargeFile: 'Convirtiendo archivo grande...',
      copiedOutput: 'Salida copiada.',
      indentTooltip: 'Ajusta el ancho de sangría para la salida convertida.',
    },
    diff: {
      description:
        'Detecta diferencias entre dos bloques de texto al instante.',
      original: 'Original',
      modified: 'Modificado',
      splitView: 'Vista dividida',
      unifiedView: 'Vista unificada',
      hunkView: 'Vista Hunk',
      ignoreWhitespace: 'Ignorar espacios',
      ignoreCase: 'Ignorar mayúsculas',
      ignoreWhitespaceTooltip:
        'Ignora los cambios de espacios dentro de las líneas. Los saltos de línea añadidos o eliminados sí cuentan.',
      ignoreCaseTooltip: 'Compara sin distinguir mayúsculas de minúsculas.',
      downloadUnified: 'Descargar Unified',
      diffResult: 'Resultado del Diff',
      addedChars: '+{n} caracteres',
      removedChars: '-{n} caracteres',
      addedLines: '+{n} líneas',
      removedLines: '-{n} líneas',
      bothIdentical: 'Ambas entradas son idénticas.',
      calculatingDiff: 'Calculando diff para texto grande...',
      comparisonFailed: 'No se pudieron comparar los textos',
      copiedUnifiedDiff: 'Salida unified diff copiada.',
      contextLines: 'Contexto',
      contextLinesTooltip:
        'Número de líneas sin cambios que se muestran alrededor de cada cambio.',
      expandCollapsed: 'Expandir {n} líneas ocultas',
      collapseLines: 'Contraer',
    },
    cron: {
      description:
        'Explica expresiones cron y previsualiza las próximas ejecuciones.',
      cronExpression: 'Expresión Cron',
      humanReadable: 'Explicación legible',
      nextScheduledDates: 'Próximas ejecuciones programadas',
      includeSeconds: 'Incluir campo de segundos',
      timezone: 'Zona horaria',
      nextRuns: 'Próximas ejecuciones',
      items10: '10 elementos',
      items20: '20 elementos',
      items50: '50 elementos',
      cronParsingError: 'Error de análisis Cron',
      pleaseEnterCron: 'Por favor ingresa una expresión cron.',
      expectedFields: 'Se esperaban {n} campos pero se recibieron {m}.',
      invalidField: 'Valor "{value}" no válido en el campo "{field}".',
      noUpcomingRuns: 'Esta programación no tiene próximas ejecuciones.',
      secondsTooltip:
        'Cambia al formato cron de 6 campos que incluye una columna de segundos.',
      timezoneTooltip:
        'Elige la zona horaria para calcular las próximas ejecuciones.',
      nextRunsTooltip:
        'Establece cuántas ejecuciones futuras mostrar en la tabla.',
      // v1.3.2 - Spec/Dialect support
      spec: 'Especificación',
      specTooltip: 'Selecciona el dialecto/formato de especificación cron.',
      specAuto: 'Detección automática',
      specAutoDesc: 'Detectar automáticamente el formato cron',
      specUnix: 'UNIX/Vixie',
      specUnixDesc: 'Cron estándar de 5 campos',
      specUnixSeconds: 'UNIX + Segundos',
      specUnixSecondsDesc: 'Cron de 6 campos con segundos',
      specQuartz: 'Quartz',
      specQuartzDesc: 'Formato Quartz Scheduler (soporta ? L W #)',
      specAws: 'AWS EventBridge',
      specAwsDesc: 'Formato cron AWS con envoltorio cron(...)',
      specK8s: 'Kubernetes',
      specK8sDesc: 'Formato CronJob K8s (soporta @hourly, @daily)',
      specJenkins: 'Jenkins',
      specJenkinsDesc: 'Cron Jenkins Pipeline con token hash H',
      // Normalized display
      normalized: 'Normalizado',
      awsFormat: 'Formato AWS',
      // From datetime
      fromDateTime: 'Desde',
      fromDateTimeTooltip:
        'Establece la fecha/hora base para calcular próximas ejecuciones.',
      now: 'Ahora',
      // Field breakdown
      fieldBreakdown: 'Desglose de campos',
      fieldSeconds: 'Segundos',
      fieldMinutes: 'Minutos',
      fieldHours: 'Horas',
      fieldDom: 'Día del mes',
      fieldMonth: 'Mes',
      fieldDow: 'Día de la semana',
      fieldYear: 'Año',
      fieldDescription: {
        every: 'todos los valores',
        noSpecificValue: 'sin valor específico',
        everyN: 'cada {n}',
        hash: 'valor distribuido por hash',
        lastWeekdayOfMonth: 'último día laborable del mes',
        beforeLastDayOfMonth: '{n} días antes del último día del mes',
        range: 'de {start} a {end}',
        lastDayOfMonth: 'último día del mes',
        lastDayOfWeek: 'último día de la semana',
        nearestWeekday: 'día laborable más cercano al {day}',
        nth1: '1.ª aparición del día {day}',
        nth2: '2.ª aparición del día {day}',
        nth3: '3.ª aparición del día {day}',
        nth4: '4.ª aparición del día {day}',
        nth5: '5.ª aparición del día {day}',
        lastOccurrence: 'última aparición del día {day}',
      },
      // Warnings
      warnings: 'Notas',
      warningDomDowOr:
        'UNIX cron: Cuando se especifican día del mes y día de la semana, usan semántica OR (se ejecuta si cualquiera coincide).',
      warningDomDowExclusive:
        'Debe usar ? en el campo de día del mes o día de la semana.',
      warningAwsDomDow:
        'AWS EventBridge: No se puede usar * en ambos campos. Use ? en uno de ellos.',
      warningJenkinsHash:
        'Token H de Jenkins: Intervalos cortos pueden causar ejecuciones irregulares al final del mes.',
      jenkinsHashSample:
        'Jenkins obtiene H del nombre del job. Las horas mostradas aquí usan valores de ejemplo fijos.',
      warningAwsTz:
        'AWS EventBridge usa UTC por defecto. Especifica una zona horaria si es necesario.',
      warningK8sTz:
        'Kubernetes CronJob: Use el campo .spec.timeZone para soporte de zona horaria.',
      // Special tokens
      specialTokens: 'Tokens especiales',
      tokenQuestion: '? - Sin valor específico (marcador de posición)',
      tokenL: 'L - Último día del mes/semana',
      tokenW: 'W - Día laborable más cercano',
      tokenHash:
        '# - N-ésimo día de la semana del mes (ej: 2#1 = primer lunes)',
      tokenH: 'H - Valor basado en hash para distribución de carga',
      // Copy formats
      copyIso: 'Copiar como ISO',
      copyRfc3339: 'Copiar como RFC3339',
      copyEpoch: 'Copiar como Epoch',
      copiedNextRuns: 'Próximas ejecuciones copiadas.',
    },
    hash: {
      description: 'Calcula valores hash y firmas HMAC para texto o archivos',
      modeHash: 'Hash',
      modeHmac: 'HMAC',
      mode: 'Modo',
      text: 'Texto',
      algorithm: 'Algoritmo',
      outputEncoding: 'Codificación de salida',
      keyEncoding: 'Codificación de Key',
      hmacKey: 'Key HMAC',
      enterHmacKeyPlaceholder: 'Ingresa key HMAC...',
      hmacKeyRequired: 'Ingresa una key para calcular el HMAC.',
      invalidHexKey:
        'Codificación de key no válida: la key hex solo admite 0-9 y a-f',
      oddHexKey:
        'Codificación de key no válida: la longitud de la key hex debe ser par',
      invalidBase64Key:
        'Codificación de key no válida: la key Base64 no es correcta',
      verification: 'Verificación',
      verificationTooltip: 'Verifica hash/HMAC contra un valor esperado.',
      enterExpectedMacPlaceholder: 'Ingresa MAC esperado para verificar...',
      generateRandom: 'Generar aleatoria',
      hashResult: 'Resultado Hash',
      file: 'Archivo',
      fileSize: 'Tamaño',
      modified: 'Modificado',
      removeFile: 'Quitar archivo',
      verificationSuccess: 'Coincide: Verificación MAC exitosa',
      verificationFailed: 'No coincide: Verificación MAC fallida',
      randomKeyGenerated: 'Key aleatoria generada',
      failedToGenerateKey: 'Error al generar key aleatoria',
      fileSharingNotSupported:
        'No se puede compartir un archivo. Quítalo para compartir el texto y los ajustes.',
      enterTextPlaceholder: 'Ingresa texto para hashear...',
      resultPlaceholder: 'El resultado hash aparecerá aquí...',
      note: 'Nota',
      securityNote:
        'Solo para verificación de checksum. No apto para propósitos de seguridad.',
      securityWarning: 'Advertencia de seguridad',
      algorithmWarning:
        '{algorithm} está criptográficamente comprometido y no debe usarse para seguridad. Usa SHA-256 o SHA-512.',
      rawTextUtf8: 'Texto Raw (UTF-8)',
      modeTooltip:
        'Selecciona Hash normal o HMAC (Código de Autenticación de Mensajes basado en Hash).',
      algorithmTooltip:
        'Selecciona el algoritmo hash. Se recomienda SHA-256 para la mayoría de casos.',
      outputEncodingTooltip:
        'Selecciona el formato de salida. Hex es legible, Base64 es compacto.',
      keyEncodingTooltip: 'Formato de codificación de la key HMAC.',
      failedToCalculateHash: 'Error al calcular hash',
      failedToCalculateFileHash: 'Error al calcular hash del archivo',
    },
    uuid: {
      description: 'Genera identificadores UUID v4, UUID v7 y ULID',
      type: 'Tipo',
      count: 'Cantidad',
      format: 'Formato',
      uuidV4: 'UUID v4 (aleatorio)',
      uuidV7: 'UUID v7 (basado en timestamp)',
      ulid: 'ULID (timestamp más corto)',
      uuidV4Desc:
        'UUID completamente aleatorio. Ideal para identificadores únicos sin ordenamiento.',
      uuidV7Desc:
        'UUID basado en tiempo. Se ordena naturalmente por tiempo de creación.',
      ulidDesc:
        'Identificador de 26 caracteres. Ordenable lexicográficamente, más corto que UUID.',
      lowercase: 'minúsculas',
      uppercase: 'MAYÚSCULAS',
      regenerate: 'Regenerar',
      generatedIds: 'IDs generados',
      idCopied: 'ID copiado al portapapeles',
      allIdsCopied: 'Todos los IDs copiados al portapapeles',
      typeTooltip:
        'Selecciona el tipo de ID (UUID v4: aleatorio, UUID v7: basado en timestamp, ULID: más corto).',
      countTooltip: 'Número de IDs a generar (1-100).',
      formatTooltip: 'Formato de salida (minúsculas o mayúsculas).',
      countHint: 'Genera hasta 100',
      formatHint: 'Estilo de mayúsculas/minúsculas',
      resultPlaceholder: 'Los IDs generados aparecerán aquí',
    },
    password: {
      description: 'Genera contraseñas seguras con opciones personalizables',
      length: 'Longitud',
      characterTypes: 'Tipos de caracteres',
      characterTypesTooltip:
        'Selecciona qué conjuntos de caracteres incluir en tu contraseña. Más tipos = mayor seguridad.',
      exclusionOptions: 'Opciones de exclusión',
      exclusionOptionsTooltip:
        'Excluye caracteres que pueden causar confusión o problemas en ciertos contextos.',
      uppercase: 'Mayúsculas (A-Z)',
      lowercase: 'Minúsculas (a-z)',
      numbers: 'Números (0-9)',
      symbols: 'Símbolos (!@#$...)',
      excludeSimilar: 'Excluir caracteres similares (i, l, 1, L, o, 0, O)',
      excludeSimilarTooltip:
        'Elimina caracteres visualmente similares (i/l/1/I, o/0/O) para evitar confusión al leer contraseñas.',
      excludeAmbiguous: 'Excluir símbolos ambiguos',
      excludeAmbiguousTooltip:
        'Elimina símbolos que pueden ser difíciles de distinguir o causar problemas: {}[]()/\\\'"`~,;:.<>',
      count: 'Cantidad',
      regenerate: 'Regenerar',
      generatedPasswords: 'Contraseñas generadas',
      strength: 'Fortaleza',
      strengthTooltip:
        'La fortaleza se basa en la entropía - una combinación de longitud y tamaño del conjunto de caracteres.',
      weak: 'Débil',
      medium: 'Media',
      strong: 'Fuerte',
      veryStrong: 'Muy fuerte',
      passwordCopied: 'Contraseña copiada al portapapeles',
      allPasswordsCopied: 'Todas las contraseñas copiadas al portapapeles',
      atLeastOneCharType: 'Se debe seleccionar al menos un tipo de carácter',
      lengthError: 'La longitud de la contraseña debe estar entre 4 y 128',
      failedToGenerate: 'Error al generar contraseña',
      resultPlaceholder: 'Las contraseñas generadas aparecerán aquí',
      lengthTooltip:
        'Longitud de la contraseña (4-128 caracteres). Más largo = más seguro.',
      countTooltip: 'Número de contraseñas a generar a la vez (1-20).',
    },
    urlParser: {
      description:
        'Analiza y visualiza componentes de URL incluyendo Protocol, Host, Path, Fragment y parámetros Query.',
      inputPlaceholder:
        'Ingresa URL o Query String (ej: https://example.com/search?q=laptop)...',
      urlOrQueryString: 'URL o Query String',
      urlInformation: 'Información de URL',
      parameters: 'Parámetros',
      protocol: 'Protocol',
      host: 'Host',
      path: 'Path',
      fragment: 'Fragment',
      key: 'Key',
      value: 'Valor',
      actions: 'Acciones',
      showDecodedValues: 'Mostrar valores decodificados',
      showRawValues: 'Mostrar valores raw',
      showDecodedTooltip: 'Muestra valores decodificados (legibles).',
      showRawTooltip:
        'Muestra valores raw (codificados) junto a los decodificados.',
      encoded: 'Codificado',
      raw: 'Raw',
      empty: '(vacío)',
      parsingFailed: 'Error de análisis',
      noQueryStringFound:
        'No se encontró Query String. Ingresa una URL con parámetros de consulta.',
      noParametersFound: 'No se encontraron parámetros Query.',
      emptyState: 'Introduce una URL o un Query String para ver sus partes.',
      copiedProtocol: 'Protocol copiado.',
      copiedHost: 'Host copiado.',
      copiedPath: 'Path copiado.',
      copiedFragment: 'Fragment copiado.',
      copyQueryString: 'Copiar Query String',
      copiedQueryString: 'Query String copiado.',
      copiedParameter: 'Parámetro "{key}" copiado.',
    },
    regex: {
      description:
        'Prueba y visualiza expresiones regulares con resaltado de coincidencias y vista previa de reemplazo',
      pattern: 'Patrón',
      patternPlaceholder: 'Ingresa patrón de expresión regular...',
      flags: 'Flags',
      testText: 'Texto de prueba',
      testTextPlaceholder: 'Ingresa texto para probar contra el patrón...',
      replacement: 'Texto de reemplazo',
      replaceMode: 'Coincidencias que se reemplazan',
      replacementPreview: 'Vista previa de reemplazo',
      replacementPlaceholder:
        'Ingresa cadena de reemplazo (usa $1, $2, $<nombre> para grupos)...',
      replacementResult: 'Resultado de reemplazo',
      matches: 'Coincidencias',
      presets: 'Presets',
      first: 'Primero',
      all: 'Todos',
      replaceFirst: 'Primero',
      replaceAll: 'Todos',
      validation: 'Validación',
      extraction: 'Extracción',
      formatting: 'Formateo',
      matchNumber: 'Coincidencia #{n}',
      matchInfo: 'Coincidencia #{n} en índice {index} (longitud: {length})',
      atIndex: 'índice {n}',
      lengthLabel: 'longitud: {n}',
      groups: 'Grupos',
      namedGroups: 'Grupos nombrados',
      noMatches:
        'No se encontraron coincidencias. Ingresa un patrón y texto de prueba.',
      noMatchesFound:
        'No se encontraron coincidencias. Ingresa un patrón y texto de prueba.',
      appliedPreset: 'Preset aplicado: {name}',
      presetApplied: 'Preset aplicado: {name}',
      patternFeatures: 'Características del patrón',
      note: 'Nota',
      securityNote:
        'Esta herramienta usa el motor RegExp de JavaScript de tu navegador. Detiene las búsquedas que duran más de {seconds} segundos.',
      searchStopped: 'La búsqueda se detuvo después de {seconds} segundos.',
      searchStoppedHint:
        'El patrón necesita demasiados intentos con este texto. La causa habitual es una repetición dentro de otra, como (a+)+. Escríbelo sin la repetición interior, por ejemplo a+, o prueba un texto más corto.',
      searchUnavailable:
        'Este navegador no puede ejecutar la búsqueda en segundo plano.',
      searchUnavailableHint:
        'Los web workers no existen o están bloqueados. Sin ellos, un patrón lento podría bloquear la página, así que no se buscó nada. Permítelos en este sitio o usa otro navegador.',
      replacementTooLong:
        'El resultado es demasiado largo para mostrarlo. Acorta el texto o el reemplazo.',
      flagsTooltip:
        'g=global, i=ignorar mayúsculas, m=multilínea, s=dotAll, u=unicode, y=sticky',
      // Regex spec categories
      specCharacterClasses: 'Clases de caracteres',
      specCharacterClassesDesc:
        'Conjuntos de caracteres predefinidos para coincidir con tipos específicos',
      specQuantifiers: 'Cuantificadores',
      specQuantifiersDesc:
        'Especifica cuántas veces debe coincidir un carácter, grupo o clase',
      specAnchors: 'Anclas',
      specAnchorsDesc: 'Afirma posiciones en la cadena sin consumir caracteres',
      specGroups: 'Grupos',
      specGroupsDesc: 'Agrupa partes de un patrón para capturar o referenciar',
      specCharacterSets: 'Conjuntos de caracteres',
      specCharacterSetsDesc: 'Coincide con cualquier carácter del conjunto',
      specFlags: 'Banderas',
      specFlagsDesc: 'Modifica el comportamiento de la expresión regular',
      specUnicode: 'Características Unicode',
      specUnicodeDesc: 'Capacidades de coincidencia específicas de Unicode',
      // Pattern descriptions - Character Classes
      patternDigitName: 'Dígito',
      patternDigitDesc:
        'Coincide con cualquier dígito (0-9). Equivalente a [0-9].',
      patternDigitExample: '\\d+ coincide con uno o más dígitos',
      patternNonDigitName: 'No dígito',
      patternNonDigitDesc:
        'Coincide con cualquier carácter que no sea un dígito. Equivalente a [^0-9].',
      patternNonDigitExample:
        '\\D+ coincide con uno o más caracteres no numéricos',
      patternWordCharName: 'Carácter de palabra',
      patternWordCharDesc:
        'Coincide con cualquier carácter de palabra (alfanumérico más guión bajo). Equivalente a [A-Za-z0-9_].',
      patternWordCharExample:
        '\\w+ coincide con uno o más caracteres de palabra',
      patternNonWordCharName: 'Carácter no de palabra',
      patternNonWordCharDesc:
        'Coincide con cualquier carácter que no sea de palabra. Equivalente a [^A-Za-z0-9_].',
      patternNonWordCharExample:
        '\\W+ coincide con uno o más caracteres no de palabra',
      patternWhitespaceName: 'Espacio en blanco',
      patternWhitespaceDesc:
        'Coincide con cualquier carácter de espacio en blanco (espacio, tabulación, nueva línea, etc.).',
      patternWhitespaceExample:
        '\\s+ coincide con uno o más espacios en blanco',
      patternNonWhitespaceName: 'No espacio en blanco',
      patternNonWhitespaceDesc:
        'Coincide con cualquier carácter que no sea espacio en blanco.',
      patternNonWhitespaceExample:
        '\\S+ coincide con uno o más caracteres no espacios en blanco',
      patternDotEscapedName: 'Punto (escapado)',
      patternDotEscapedDesc:
        'Coincide con un carácter de punto literal. El punto (.) sin escape coincide con cualquier carácter excepto nueva línea.',
      patternDotEscapedExample: '\\. coincide con un punto literal',
      patternNewlineName: 'Nueva línea',
      patternNewlineDesc: 'Coincide con un carácter de nueva línea.',
      patternNewlineExample: '\\n coincide con una nueva línea',
      patternTabName: 'Tabulación',
      patternTabDesc: 'Coincide con un carácter de tabulación.',
      patternTabExample: '\\t coincide con una tabulación',
      patternCarriageReturnName: 'Retorno de carro',
      patternCarriageReturnDesc:
        'Coincide con un carácter de retorno de carro.',
      patternCarriageReturnExample: '\\r coincide con un retorno de carro',
      // Pattern descriptions - Quantifiers
      patternZeroOrMoreName: 'Cero o más',
      patternZeroOrMoreDesc:
        'Coincide con cero o más ocurrencias del elemento anterior.',
      patternZeroOrMoreExample: "a* coincide con cero o más caracteres 'a'",
      patternOneOrMoreName: 'Uno o más',
      patternOneOrMoreDesc:
        'Coincide con una o más ocurrencias del elemento anterior.',
      patternOneOrMoreExample: "a+ coincide con uno o más caracteres 'a'",
      patternZeroOrOneName: 'Cero o uno',
      patternZeroOrOneDesc:
        'Coincide con cero o una ocurrencia del elemento anterior (lo hace opcional).',
      patternZeroOrOneExample: "a? coincide con cero o un carácter 'a'",
      patternExactlyNName: 'Exactamente N',
      patternExactlyNDesc:
        'Coincide exactamente con n ocurrencias del elemento anterior.',
      patternExactlyNExample:
        "a{3} coincide exactamente con tres caracteres 'a'",
      patternNOrMoreName: 'N o más',
      patternNOrMoreDesc:
        'Coincide con n o más ocurrencias del elemento anterior.',
      patternNOrMoreExample: "a{3,} coincide con tres o más caracteres 'a'",
      patternBetweenNMName: 'Entre N y M',
      patternBetweenNMDesc:
        'Coincide entre n y m ocurrencias del elemento anterior.',
      patternBetweenNMExample:
        "a{3,5} coincide entre tres y cinco caracteres 'a'",
      patternLazyZeroOrMoreName: 'Perezoso cero o más',
      patternLazyZeroOrMoreDesc:
        'Versión no codiciosa (perezosa) de *. Coincide con la menor cantidad de caracteres posible.',
      patternLazyZeroOrMoreExample:
        "a*? coincide con cero o más caracteres 'a' (perezoso)",
      patternLazyOneOrMoreName: 'Perezoso uno o más',
      patternLazyOneOrMoreDesc:
        'Versión no codiciosa (perezosa) de +. Coincide con la menor cantidad de caracteres posible.',
      patternLazyOneOrMoreExample:
        "a+? coincide con uno o más caracteres 'a' (perezoso)",
      patternLazyZeroOrOneName: 'Perezoso cero o uno',
      patternLazyZeroOrOneDesc: 'Versión no codiciosa (perezosa) de ?.',
      patternLazyZeroOrOneExample:
        "a?? coincide con cero o un carácter 'a' (perezoso)",
      // Pattern descriptions - Anchors
      patternStartOfStringName: 'Inicio de cadena',
      patternStartOfStringDesc:
        "Coincide con el inicio de la cadena (o inicio de línea con la bandera 'm').",
      patternStartOfStringExample:
        "^abc coincide con 'abc' al inicio de la cadena",
      patternEndOfStringName: 'Fin de cadena',
      patternEndOfStringDesc:
        "Coincide con el fin de la cadena (o fin de línea con la bandera 'm').",
      patternEndOfStringExample:
        "abc$ coincide con 'abc' al final de la cadena",
      patternWordBoundaryName: 'Límite de palabra',
      patternWordBoundaryDesc:
        'Coincide con un límite de palabra (entre un carácter de palabra y uno que no lo es).',
      patternWordBoundaryExample:
        "\\bword\\b coincide con 'word' como palabra completa",
      patternNonWordBoundaryName: 'No límite de palabra',
      patternNonWordBoundaryDesc:
        'Coincide con una posición que no es un límite de palabra.',
      patternNonWordBoundaryExample:
        "\\Bword\\B coincide con 'word' fuera de los límites de palabra",
      // Pattern descriptions - Groups
      patternCapturingGroupName: 'Grupo de captura',
      patternCapturingGroupDesc:
        'Agrupa y captura el texto coincidente. Se puede referenciar con $1, $2, etc.',
      patternCapturingGroupExample: "(abc) captura 'abc' como grupo 1",
      patternNonCapturingGroupName: 'Grupo sin captura',
      patternNonCapturingGroupDesc:
        'Agrupa sin capturar. Útil para aplicar cuantificadores sin crear un grupo de captura.',
      patternNonCapturingGroupExample: "(?:abc) agrupa 'abc' sin capturar",
      patternNamedCapturingGroupName: 'Grupo de captura con nombre',
      patternNamedCapturingGroupDesc:
        'Crea un grupo de captura con nombre que puede referenciarse por nombre.',
      patternNamedCapturingGroupExample:
        "(?<name>abc) captura 'abc' como grupo llamado 'name'",
      patternPositiveLookaheadName: 'Aserción positiva hacia adelante',
      patternPositiveLookaheadDesc:
        'Afirma que lo que sigue coincide con el patrón, pero no consume caracteres.',
      patternPositiveLookaheadExample:
        "abc(?=def) coincide con 'abc' solo si está seguido por 'def'",
      patternNegativeLookaheadName: 'Aserción negativa hacia adelante',
      patternNegativeLookaheadDesc:
        'Afirma que lo que sigue NO coincide con el patrón.',
      patternNegativeLookaheadExample:
        "abc(?!def) coincide con 'abc' solo si NO está seguido por 'def'",
      patternPositiveLookbehindName: 'Aserción positiva hacia atrás',
      patternPositiveLookbehindDesc:
        'Afirma que lo que precede coincide con el patrón, pero no consume caracteres.',
      patternPositiveLookbehindExample:
        "(?<=abc)def coincide con 'def' solo si está precedido por 'abc'",
      patternNegativeLookbehindName: 'Aserción negativa hacia atrás',
      patternNegativeLookbehindDesc:
        'Afirma que lo que precede NO coincide con el patrón.',
      patternNegativeLookbehindExample:
        "(?<!abc)def coincide con 'def' solo si NO está precedido por 'abc'",
      patternBackreferenceName: 'Referencia posterior',
      patternBackreferenceDesc:
        'Referencia un grupo capturado anteriormente por número.',
      patternBackreferenceExample: "(abc)\\1 coincide con 'abcabc'",
      patternNamedBackreferenceName: 'Referencia posterior con nombre',
      patternNamedBackreferenceDesc:
        'Referencia un grupo con nombre capturado anteriormente.',
      patternNamedBackreferenceExample:
        "(?<name>abc)\\k<name> coincide con 'abcabc'",
      // Pattern descriptions - Character Sets
      patternCharacterClassName: 'Clase de caracteres',
      patternCharacterClassDesc:
        'Coincide con cualquier carácter del conjunto. Use ^ al inicio para negar.',
      patternCharacterClassExample: "[abc] coincide con 'a', 'b' o 'c'",
      patternNegatedCharacterClassName: 'Clase de caracteres negada',
      patternNegatedCharacterClassDesc:
        'Coincide con cualquier carácter que NO esté en el conjunto.',
      patternNegatedCharacterClassExample:
        "[^abc] coincide con cualquier carácter excepto 'a', 'b' o 'c'",
      patternCharacterRangeName: 'Rango de caracteres',
      patternCharacterRangeDesc: 'Coincide con un rango de caracteres.',
      patternCharacterRangeExample:
        '[a-z] coincide con cualquier letra minúscula',
      // Pattern descriptions - Flags
      patternGlobalFlagName: 'Global',
      patternGlobalFlagDesc:
        'Encuentra todas las coincidencias en lugar de detenerse después de la primera.',
      patternGlobalFlagExample: '/pattern/g encuentra todas las ocurrencias',
      patternCaseInsensitiveFlagName: 'Sin distinción de mayúsculas',
      patternCaseInsensitiveFlagDesc:
        'Coincidencia sin distinción de mayúsculas y minúsculas.',
      patternCaseInsensitiveFlagExample:
        "/pattern/i coincide con 'Pattern', 'PATTERN', etc.",
      patternMultilineFlagName: 'Multilínea',
      patternMultilineFlagDesc:
        'Hace que ^ y $ coincidan con el inicio/fin de cada línea, no solo de la cadena.',
      patternMultilineFlagExample:
        "/^pattern$/m coincide con 'pattern' al inicio de cualquier línea",
      patternDotAllFlagName: 'DotAll',
      patternDotAllFlagDesc:
        'Hace que . también coincida con caracteres de nueva línea.',
      patternDotAllFlagExample:
        '/pattern./s permite que . coincida con nuevas líneas',
      patternUnicodeFlagName: 'Unicode',
      patternUnicodeFlagDesc:
        'Habilita la coincidencia Unicode completa. Trata el patrón como una secuencia de puntos de código Unicode.',
      patternUnicodeFlagExample: '/\\u{1F600}/u coincide con emoji Unicode',
      patternStickyFlagName: 'Fijo',
      patternStickyFlagDesc:
        'Coincide solo desde el índice indicado por la propiedad lastIndex.',
      patternStickyFlagExample: '/pattern/y coincide solo en lastIndex',
      patternHasIndicesFlagName: 'HasIndices',
      patternHasIndicesFlagDesc:
        'Genera índices para las coincidencias de subcadenas.',
      patternHasIndicesFlagExample:
        '/pattern/d incluye índices en los resultados de coincidencia',
      patternUnicodeSetsFlagName: 'UnicodeSets',
      patternUnicodeSetsFlagDesc:
        'Habilita el modo de conjuntos Unicode con manejo mejorado de clases de caracteres.',
      patternUnicodeSetsFlagExample:
        '/[\\p{Letter}]/v coincide con propiedades de letras Unicode',
      // Pattern descriptions - Unicode
      patternUnicodeEscapeName: 'Escape Unicode',
      patternUnicodeEscapeDesc:
        'Coincide con un carácter Unicode por su punto de código.',
      patternUnicodeEscapeExample: "\\u0041 coincide con 'A'",
      patternUnicodeCodePointName: 'Punto de código Unicode',
      patternUnicodeCodePointDesc:
        "Coincide con un carácter Unicode por su punto de código (requiere bandera 'u').",
      patternUnicodeCodePointExample: '\\u{1F600} coincide con 😀',
      patternUnicodePropertyName: 'Propiedad Unicode',
      patternUnicodePropertyDesc:
        "Coincide con caracteres con una propiedad Unicode específica (requiere bandera 'u' o 'v').",
      patternUnicodePropertyExample:
        '\\p{Letter} coincide con cualquier letra Unicode',
      patternNegatedUnicodePropertyName: 'Propiedad Unicode negada',
      patternNegatedUnicodePropertyDesc:
        'Coincide con caracteres sin una propiedad Unicode específica.',
      patternNegatedUnicodePropertyExample:
        '\\P{Letter} coincide con cualquier carácter no letra',
    },
    jwtDecoder: {
      description:
        'Decodifica JSON Web Tokens para ver Header, Payload y Signature.',
      jwtToken: 'Token JWT',
      jwtTokenTooltip:
        'JSON Web Token (JWT) es un formato de token compacto y seguro para URL usado para transmitir información de forma segura entre partes como un objeto JSON.',
      tokenPlaceholder:
        'Pega token JWT (ej: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...)',
      validationStatus: 'Estado de validación',
      validationStatusTooltip:
        'Verifica si el token ha expirado (exp), aún no es válido (nbf), y muestra la hora de emisión (iat).',
      signatureVerification: 'Verificación de Signature',
      signatureVerificationTooltip:
        'Verifica si el token fue firmado con la clave esperada y no ha sido manipulado.',
      header: 'Header',
      headerTooltip:
        'Contiene metadatos sobre el tipo de token y algoritmo de firma (ej: alg, typ).',
      payload: 'Payload',
      payloadTooltip:
        'Contiene los claims - declaraciones sobre el usuario y datos adicionales (ej: sub, name, exp, iat).',
      signature: 'Signature',
      signatureTooltip:
        'Firma criptográfica usada para verificar la integridad del token. Creada usando el header, payload y secret key.',
      verificationKey: 'Key de verificación',
      verificationKeyTooltip:
        'Para HMAC (HS256/384/512): ingresa la clave secreta. Para RSA/ECDSA: ingresa la clave pública en formato PEM.',
      verificationKeyPlaceholder: 'Ingresa key de verificación',
      enterVerificationKey: 'Ingresa key de verificación',
      hmacKeyPlaceholder: 'Ingresa secret key HMAC (para HS256, HS384, HS512)',
      publicKeyPlaceholder:
        'Ingresa public key (formato PEM para RS256/RS384/RS512/PS256/PS384/PS512/ES256/ES384/ES512)',
      valid: 'Válido',
      invalid: 'Inválido',
      verified: 'Verificado',
      failed: 'Fallido',
      notVerified: 'No verificado',
      tokenExpired: 'El token ha expirado',
      expiredAt: 'Expiró el {time}',
      tokenNotYetValid: 'El token aún no es válido',
      validFrom: 'Válido desde {time}',
      tokenValid: 'El token es válido (no ha expirado)',
      tokenIsValid: 'El token es válido (no ha expirado)',
      issuedAt: 'Emitido: {time}',
      signatureValid: 'La firma es válida',
      signatureVerificationFailed:
        'La verificación de firma falló. El token puede haber sido manipulado o la key es incorrecta.',
      enterKeyToVerify: 'Ingresa una key arriba para verificar la firma',
      invalidJwtFormat:
        'Formato JWT inválido. Se esperan 3 partes separadas por puntos (header.payload.signature).',
      invalidJwtFormatDetails:
        'Formato JWT inválido. Se esperan 3 partes separadas por puntos (header.payload.signature).',
      failedToDecodeHeader:
        'Error al decodificar header JWT. Codificación Base64URL inválida.',
      failedToDecodePayload:
        'Error al decodificar payload JWT. Codificación Base64URL inválida.',
      headerNotObject: 'El header JWT debe ser un objeto JSON.',
      payloadNotObject: 'El payload JWT debe ser un objeto JSON.',
      enterJwtToDecode: 'Ingresa un token JWT para decodificarlo.',
      enterTokenToDecode: 'Ingresa un token JWT para decodificarlo.',
      signatureNote:
        'Nota: Decodificar no comprueba la firma. Ingresa arriba la key de verificación para verificarla en tu navegador.',
      signatureIsValid: 'La firma es válida.',
      verificationFailed: 'Verificación fallida',
      raw: 'Original',
    },
    stringLength: {
      description:
        'Calcula el número de caracteres, palabras, líneas y bytes del texto.',
      inputPlaceholder: 'Ingresa texto o arrastra un archivo aquí...',
      characters: 'Caracteres',
      charactersNoSpaces: 'Caracteres (sin espacios)',
      words: 'Palabras',
      lines: 'Líneas',
      bytes: 'Bytes (UTF-8)',
      statistics: 'Estadísticas',
      loadFromUrl: 'Cargar desde URL',
      loadSample: 'Ejemplo',
      urlInputLabel: 'Ingresa URL',
      invalidUrl: 'Formato de URL inválido.',
      urlProtocolError: 'Solo se admiten URLs HTTP y HTTPS.',
      urlLoadedSuccess: 'Texto cargado desde URL.',
      urlLoadFailed: 'Error al cargar desde URL.',
      sampleLoaded: 'Texto de ejemplo cargado.',
      corsWarningTitle: 'Restricciones CORS',
      corsWarningDescription:
        'Algunos sitios web pueden bloquear solicitudes de otros dominios. Si la carga falla, intenta descargar el archivo manualmente.',
      loadButton: 'Cargar',
    },
    jwtEncoder: {
      description: 'Crea JSON Web Tokens a partir de Header y Payload.',
      headerJson: 'Header (JSON)',
      headerJsonTooltip:
        'El header JWT contiene metadatos: "alg" especifica el algoritmo de firma, "typ" normalmente es "JWT".',
      headerPlaceholder: '{"alg":"HS256","typ":"JWT"}',
      payloadJson: 'Payload (JSON)',
      payloadJsonTooltip:
        'El payload JWT contiene claims. Claims comunes: "sub" (sujeto), "exp" (expiración), "iat" (emitido en), "iss" (emisor).',
      payloadPlaceholder: '{"sub":"1234567890","name":"John Doe"}',
      algorithm: 'Algoritmo',
      algorithmTooltip:
        'HS256/384/512 usan HMAC con SHA-256/384/512. "none" crea tokens sin firmar (no recomendado para producción).',
      algorithmNote: 'También cambia “alg” en el header.',
      secretKey: 'Secret Key',
      secretKeyTooltip:
        'La clave secreta usada para firmar el JWT. Manténla segura - cualquiera con esta clave puede crear tokens válidos.',
      secretKeyPlaceholder: 'Ingresa secret key para firmar',
      encodedJwtToken: 'Token JWT codificado',
      noneUnsigned: 'None (sin firma)',
      invalidHeaderJson: 'JSON inválido en header',
      invalidPayloadJson: 'JSON inválido en payload',
      secretKeyRequired: 'Se requiere secret key para firmar',
      unsupportedAlgorithm:
        'Algoritmo no soportado: {alg}. Solo se soportan HS256, HS384, HS512, none.',
    },
    curl: {
      description: 'Analizar y visualizar comandos cURL',
      pasteHint: 'Pegar comando cURL',
      placeholder:
        'curl -X POST https://api.example.com/v1/users -H "Content-Type: application/json" -d \'{"name":"John"}\'',
      parse: 'Analizar',
      parseSuccess: 'Comando cURL analizado correctamente',
      parseFailed: 'Error al analizar comando cURL',
      openInApiTester: 'Abrir en API Tester',
      requestSummary: 'Resumen de solicitud',
      queryParams: 'Parámetros de consulta',
      headers: 'Encabezados',
      cookies: 'Cookies',
      body: 'Cuerpo',
      options: 'Opciones cURL',
      warnings: 'Advertencias',
      method: 'Método',
      url: 'URL',
      urlDecodeInDisplay: 'Decodificar URL en visualización',
      urlDecodeTooltip:
        'Decodificar valores codificados en URL para mejor legibilidad',
      cookieDecode: 'Decodificar cookie',
      cookieDecodeTooltip: 'Decodificar valores de cookie codificados en URL',
      emptyState: 'Pega un comando cURL para analizar y visualizar',
      noQueryParams: 'Sin parámetros de consulta',
      noHeaders: 'Sin encabezados',
      noBody: 'Sin cuerpo',
      disabled: 'deshabilitado',
      raw: 'Crudo',
      parsed: 'Analizado',
      code: 'Código',
      followRedirects: 'Seguir redirecciones',
      insecureTLSBrowser: 'TLS inseguro - no compatible con navegador',
      compressed: 'Respuesta comprimida',
      charCount: '{n} caracteres',
      basicAuth: 'Autenticación básica',
      unsupportedFileNote: 'no compatible - seleccione archivo en API Tester',
      file: 'Archivo',
      // Claves relacionadas con copiar
      copiedMethod: '¡Método copiado al portapapeles!',
      copiedUrl: '¡URL copiada al portapapeles!',
      copiedParam: '¡Parámetro "{key}" copiado al portapapeles!',
      copiedAllParams: '¡Todos los parámetros copiados al portapapeles!',
      copyAllParams: 'Copiar todos los parámetros',
      copiedHeader: '¡Encabezado "{key}" copiado al portapapeles!',
      copiedAllHeaders: '¡Todos los encabezados copiados al portapapeles!',
      copyAllHeaders: 'Copiar todos los encabezados',
      copiedCookie: '¡Cookie "{key}" copiada al portapapeles!',
      copiedAllCookies: '¡Todas las cookies copiadas al portapapeles!',
      copyAllCookies: 'Copiar todas las cookies',
      copiedBody: '¡Cuerpo copiado al portapapeles!',
      copyBody: 'Copiar cuerpo',
      copiedBodyField: '¡Campo "{key}" copiado al portapapeles!',
      // By the code of the warning
      warning: {
        SHELL_EXPANSION:
          'El shell sustituiría las variables de «{value}». Aquí se quedan como están.',
        UNSUPPORTED_METHOD:
          'API Tester no admite el método {value} y usa GET en su lugar.',
        UNSUPPORTED_COOKIE_FILE:
          'No se puede leer el archivo de cookies {value}. Pega las cookies en el comando.',
        UNSUPPORTED_DATA_FILE:
          'No se puede leer el archivo de datos {value}. Pega su contenido en el comando.',
        UNSUPPORTED_CONFIG_FILE:
          'No se puede leer el archivo de configuración {value}. Pega sus opciones en el comando.',
        INSECURE_TLS:
          'El navegador siempre comprueba el certificado TLS, así que -k no tiene efecto.',
      },
    },
    apiTester: {
      description:
        'Prueba APIs REST con constructor de solicitudes y bypass de CORS.',
      urlPlaceholder: 'Ingresa URL o pega comando cURL',
      send: 'Enviar',
      cancel: 'Cancelar',
      history: 'Historial',
      favorites: 'Favoritos',
      recent: 'Recientes',
      clearHistory: 'Borrar todo',
      clearHistoryQuestion: '¿Borrar el historial?',
      clearHistoryWarning:
        'Solicitudes que se borran: {count}. Los favoritos se conservan. No se puede deshacer.',
      noHistory: 'No hay solicitudes aún',
      showHistory: 'Mostrar historial',
      hideHistory: 'Ocultar historial',
      searchHistory: 'Buscar historial...',
      noMatchingRequests: 'No hay solicitudes coincidentes',
      queryParams: 'Parámetros de consulta',
      headers: 'Encabezados',
      body: 'Cuerpo',
      response: 'Respuesta',
      mode: 'Modo',
      direct: 'Directo',
      extension: 'Extensión',
      copyAsCurl: 'Copiar como cURL',
      extensionConnected: 'Bypass de CORS listo',
      extensionNotConnected: 'No conectado',
      installExtension: 'Instalar extensión',
      installExtensionTooltip:
        'Instala la extensión para evitar restricciones CORS. No es necesario si la API permite solicitudes de origen cruzado.',
      extensionPermissionRequired: 'Permiso requerido',
      extensionChecking: 'Verificando...',
      extensionTooltipChecking: 'Verificando conexión de extensión...',
      extensionTooltipNotConnected:
        'Extensión no detectada. Instala la extensión CORS Helper para evitar restricciones CORS. Haz clic para reintentar.',
      extensionTooltipPermissionRequired:
        'Extensión detectada pero necesita permiso para este dominio. Haz clic en el icono de la extensión y permite el acceso.',
      extensionTooltipConnected:
        '¡Extensión conectada! Las restricciones CORS se evitarán automáticamente cuando sea necesario.',
      retryWithExtension: 'Reintentar con extensión',
      corsErrorTitle: 'Error de CORS Detectado',
      corsErrorDescription:
        'Esta solicitud fue bloqueada por la política CORS del navegador.',
      corsErrorExplanation:
        'Los navegadores bloquean solicitudes a diferentes dominios por seguridad. Las APIs deben permitir explícitamente solicitudes de origen cruzado, pero muchas no lo hacen cuando se accede desde aplicaciones web.',
      corsWhyExtension: '¿Por qué usar una extensión?',
      corsWhyExtensionDesc:
        'La extensión del navegador puede evitar restricciones CORS haciendo solicitudes desde el contexto de la extensión, que no está sujeto a las mismas reglas de seguridad que las páginas web.',
      corsRetryWithExtension: 'Reintentar con extensión',
      corsInstallExtension: 'Instalar extensión de Chrome',
      corsMobileNotSupported:
        'Las extensiones de Chrome no están disponibles en dispositivos móviles',
      corsMobileUseDesktop:
        'Por favor, use la versión de escritorio de Chrome para acceder a APIs con restricciones CORS.',
      corsRememberChoice: 'Recordar para este dominio',
      corsRememberChoiceDesc: 'Usar extensión automáticamente para {origin}',
      sendToApiDiff: 'Enviar a API Diff',
      setAsDomainA: 'Establecer como Domain A',
      setAsDomainB: 'Establecer como Domain B',
      sentToApiDiff: 'Enviado a API Diff como Domain {domain}',
      sendToBurstTest: 'Prueba de carga',
      sentToBurstTest: 'Enviado a API Burst Test',
      multipartNotSent:
        'Se omitió el body multipart porque la herramienta de destino no lo admite.',
      learnMoreCors: 'Más información sobre CORS',
      corsAllowedOrigins: 'Dominios permitidos',
      corsAllowedOriginsDesc:
        'API Tester y API Diff envían las solicitudes a estos dominios a través de la extensión. Quitar uno no cambia los permisos de la extensión en Chrome.',
      corsClearAllowlist: 'Quitar todos',
      corsRemoveOrigin: 'Quitar {origin}',
      corsNoAllowedOrigins:
        'Aún no hay dominios. Cuando el navegador bloquee una solicitud, podrá permitir su dominio.',
      bodyNone: 'ninguno',
      bodyRaw: 'raw',
      bodyJson: 'JSON',
      bodyUrlencoded: 'x-www-form-urlencoded',
      bodyFormData: 'form-data',
      validJson: 'JSON válido',
      invalidJson: 'JSON inválido',
      formatJson: 'Formatear',
      minifyJson: 'Minificar',
      addText: '+ Agregar texto',
      addFile: '+ Agregar archivo',
      chooseFile: 'Elegir archivo',
      responseBody: 'Cuerpo',
      responseHeaders: 'Encabezados',
      viewTree: 'Árbol',
      viewPretty: 'Formateado',
      viewRaw: 'Crudo',
      downloadBinary: 'Descargar',
      binaryResponse: 'Respuesta binaria',
      sendingRequest: 'Enviando solicitud...',
      sendRequestToSee: 'Envía una solicitud para ver la respuesta',
      viaMethod: 'vía {method}',
      // Error messages
      errorTimeout: 'Tiempo de espera agotado después de {ms}ms',
      errorCancelled: 'Solicitud cancelada',
      errorCors:
        'La solicitud falló. Esto puede deberse a restricciones de CORS. Prueba usando el modo Extension.',
      errorNetwork: 'Error de red',
      errorUnknown: 'Ocurrió un error desconocido',
      errorPermissionDenied:
        'Permiso denegado para {origin}. Por favor, concede el permiso e inténtalo de nuevo.',
      errorExtension: 'La solicitud de Extension falló',
      rename: 'Renombrar',
      openInYamlConverter: 'Abrir en YAML Converter',
      processing: 'Procesando...',
      delete: 'Eliminar',
      requestName: 'Nombre de solicitud',
      requestBody: 'Cuerpo de la solicitud',
      noBody: 'Esta solicitud no tiene cuerpo',
      fieldText: 'Texto',
      fieldFile: 'Archivo',
      noFile: 'Ningún archivo elegido',
      bodyType: 'Tipo',
      justNow: 'ahora mismo',
      minutesAgo: 'hace {n} min',
      hoursAgo: 'hace {n} h',
      daysAgo: 'hace {n} d',
      curlApplied: 'Comando cURL aplicado a la solicitud',
      curlFilesLeftOut:
        'Se omitieron los archivos de estos campos, porque una página web no puede abrirlos: {names}. Añádelos de nuevo en el cuerpo.',
      curlFailed: 'No se pudo analizar el comando cURL: {message}',
      pasteAsUrl: 'Pegar como URL',
      timeoutError: 'Tiempo de espera agotado después de {ms}ms',
      networkError: 'Error de red',
      permissionDenied:
        'Permiso denegado para {origin}. Otorga permiso e intenta de nuevo.',
      // Include Cookies option
      includeCookies: 'Incluir Cookies',
      includeCookiesTooltip:
        'Incluir las cookies del navegador en la solicitud. Cuando está habilitado, las cookies almacenadas en el navegador para el dominio de destino se enviarán automáticamente con la solicitud.',
    },
    apiDiff: {
      description: 'Comparar respuestas de API de dos dominios',
      domainA: 'Dominio A',
      domainB: 'Dominio B',
      execute: 'Ejecutar',
      comparison: 'Comparación',
      nothingToCompare:
        'Ejecuta la solicitud para comparar las respuestas de ambos dominios.',
      responsesIdentical: 'Las respuestas son idénticas',
      responsesDifferent: 'Las respuestas son diferentes',
      noFieldDiffers:
        'Ningún campo es distinto. El orden de las claves de un objeto no cuenta.',
      onlyStatusDiffers: 'Los cuerpos son idénticos. Solo cambia el estado.',
      bodyMissing:
        'No se puede comparar porque al menos una respuesta no tiene cuerpo.',
      resizeTable: 'Cambiar la altura de la comparación',
      tableShorter: 'Reducir la altura de la comparación',
      tableTaller: 'Aumentar la altura de la comparación',
      compareInTextDiff: 'Comparar en Text Diff',
      path: 'Ruta',
      valueA: 'Valor A',
      valueB: 'Valor B',
      noResponseYet: 'Sin respuesta aún',
      notValidJson:
        'La respuesta no es JSON válido. Ver la pestaña Raw para ver el contenido.',
      viaExtension: 'vía Extensión',
      viaDirect: 'vía Directa',
      viewTree: 'Árbol',
      viewPretty: 'Formateado',
      includeCookies: 'Incluir Cookies',
      includeCookiesTooltip:
        'Incluir cookies del navegador al realizar solicitudes a través de la extensión. Las cookies de la sesión actual del navegador se enviarán con la solicitud.',
      parameters: 'Parámetros',
      headers: 'Encabezados',
      body: 'Cuerpo (JSON)',
      response: 'Respuesta',
      tabs: {
        body: 'Cuerpo',
        headers: 'Encabezados',
        raw: 'Raw',
        curl: 'Curl',
      },
      noHeaders: 'Sin encabezados',
      noBody: 'Sin cuerpo',
      missing: 'ausente',
      timeout: 'No hubo respuesta en {seconds} segundos, por lo que se detuvo la solicitud.',
      preset: {
        title: 'Presets de dominio',
        open: 'Presets',
        addNew: 'Agregar nuevo preset',
        titlePlaceholder: 'Título (ej: Producción)',
        domainPlaceholder: 'https://api.example.com',
        add: 'Agregar',
        selected: 'Dominio seleccionado',
        fillBothFields: 'Por favor complete título y dominio',
      },
      validation: {
        pathRequired: 'Por favor ingrese una ruta',
        domainsRequired: 'Por favor ingrese ambos dominios',
      },
      history: {
        title: 'Historial',
        empty: 'Sin historial',
        clearAll: 'Borrar todo',
        clearQuestion: '¿Borrar el historial?',
        clearWarning: 'Solicitudes guardadas: {count}. Se borran todas. No se puede deshacer.',
        loaded: 'Configuración cargada del historial',
        search: 'Buscar historial...',
        show: 'Mostrar historial',
        hide: 'Ocultar historial',
        noMatch: 'No hay historial coincidente',
        delete: 'Eliminar',
      },
    },
    // TODO: Translate to Spanish
    imageStudio: {
      description:
        'Recorta, redimensiona, rota y convierte imágenes. Todo el procesamiento ocurre en tu navegador.',
      pipeline: 'Pipeline',
      stepsEnabled: 'pasos habilitados',
      resetPipeline: 'Restablecer configuración del pipeline',
      runExport: 'Ejecutar y exportar',
      savePreset: 'Guardar preset',
      loadPreset: 'Cargar preset',
      dropImageHere: 'Arrastra una imagen aquí o haz clic para explorar',
      supportedFormats: 'PNG, JPEG, WebP, GIF, BMP soportados',
      pasteFromClipboard: 'O pega desde el portapapeles (Ctrl/⌘ + V)',
      dropToReplace: 'Arrastra para reemplazar la imagen actual',
      unsupportedFormat: 'Formato de imagen no soportado',
      fileTooLarge: 'El archivo es demasiado grande. El tamaño máximo es 50MB.',
      failedToLoadImage: 'Error al cargar la imagen',
      noImageLoaded: 'No hay imagen cargada',
      exportNotImplemented:
        'La funcionalidad de exportación se implementará en la próxima fase',
      presetNotImplemented:
        'La funcionalidad de presets se implementará en la próxima fase',
      exportFailed: 'Error al exportar la imagen',
      copyToClipboard: 'Copiar al portapapeles',
      copiedToClipboard: 'Imagen copiada al portapapeles',
      copyFailed: 'Error al copiar imagen al portapapeles',
      crop: {
        title: 'Recortar',
        aspectRatio: 'Relación de aspecto',
        aspectRatioTooltip:
          'Bloquear la selección de recorte a una relación de aspecto específica',
        coordinates: 'Coordenadas',
        width: 'Ancho',
        height: 'Alto',
        selectAll: 'Seleccionar todo',
      },
      resize: {
        title: 'Redimensionar',
        dimensions: 'Dimensiones',
        dimensionsTooltip: 'Dimensiones de la imagen de salida en píxeles',
        width: 'Ancho',
        height: 'Alto',
        lockAspect: 'Bloquear relación de aspecto',
        unlockAspect: 'Desbloquear relación de aspecto',
        mode: 'Modo de redimensionamiento',
        modeTooltip: 'Cómo manejar las diferencias de relación de aspecto',
        quality: 'Calidad de interpolación',
        qualityTooltip:
          'Mayor calidad produce mejores resultados pero tarda más',
        presets: 'Presets',
        useOriginal: 'Usar original',
      },
      rotate: {
        title: 'Rotar / Voltear',
        rotation: 'Rotación',
        rotateLeft: 'Rotar 90° a la izquierda',
        rotateRight: 'Rotar 90° a la derecha',
        left: 'Izquierda',
        right: 'Derecha',
        flip: 'Voltear',
        horizontal: 'Horizontal',
        vertical: 'Vertical',
        resetTransform: 'Restablecer transformación',
      },
      export: {
        title: 'Exportar',
        format: 'Formato',
        formatTooltip: 'Formato de imagen de salida',
        formatNotSupported: 'Formato no soportado por tu navegador',
        webpNotSupported:
          'La exportación WebP no está soportada por tu navegador',
        quality: 'Calidad',
        qualityTooltip:
          'Mayor calidad produce archivos más grandes (solo JPEG/WebP)',
        smaller: 'Archivo más pequeño',
        better: 'Mejor calidad',
        suffix: 'Sufijo del nombre de archivo',
        suffixTooltip: 'Texto para añadir al nombre de archivo original',
        outputFileName: 'Nombre del archivo de salida',
        privacyNote: 'Privacidad',
        privacyDescription:
          'Todo el procesamiento ocurre en tu navegador. Tus imágenes nunca se suben a ningún servidor.',
      },
    },
    videoStudio: {
      description:
        'Recorta, corta, redimensiona y convierte videos. Todo el procesamiento ocurre en tu navegador.',
      pipeline: 'Pipeline',
      stepsEnabled: 'pasos habilitados',
      resetPipeline: 'Restablecer configuración del pipeline',
      runExport: 'Ejecutar y exportar',
      savePreset: 'Guardar preset',
      loadPreset: 'Cargar preset',
      dropVideoHere:
        'Arrastra un archivo de video aquí o haz clic para explorar',
      supportedFormats: 'MP4, WebM, MOV, AVI, MKV soportados',
      dropToReplace: 'Arrastra para reemplazar el video actual',
      play: 'Reproducir',
      pause: 'Pausar',
      mute: 'Silenciar',
      unmute: 'Activar sonido',
      position: 'Posición de reproducción',
      unsupportedFormat: 'Formato de video no soportado',
      fileTooLarge:
        'El archivo es demasiado grande. El tamaño máximo es 500MB.',
      failedToLoadVideo: 'Error al cargar el video',
      videoMissing: 'Elige primero un video.',
      timeRange: 'Introduce un tiempo de {min} a {max}.',
      exportInProgress: 'Exportación de video en progreso. Por favor espere.',
      thumbnailInProgress:
        'Extracción de miniatura en progreso. Por favor espere.',
      leavePageWarning:
        'El procesamiento de video está en progreso. Si abandona esta página, el procesamiento se cancelará. ¿Está seguro de que desea salir?',
      leavePageTitle: '¿Abandonar página?',
      stayOnPage: 'Permanecer en esta página',
      leavePage: 'Abandonar página',
      cancelProcessingTitle: '¿Cancelar procesamiento?',
      cancelProcessingWarning:
        'El procesamiento de video está en progreso. ¿Está seguro de que desea cancelar?',
      continueProcessing: 'Continuar',
      cancelProcessing: 'Cancelar procesamiento',
      mobileWarning:
        'Los archivos de video grandes pueden causar problemas de rendimiento en dispositivos móviles.',
      loadingEngine: 'Cargando motor de procesamiento de video...',
      preparing: 'Preparando video...',
      processing: 'Procesando...',
      processingTime: 'Procesando: {time}',
      finalizing: 'Finalizando salida...',
      complete: 'Procesamiento completado',
      exportFailed: 'Error al exportar el video',
      engineNotLoaded:
        'No se pudo cargar el motor de video. Comprueba la conexión e inténtalo de nuevo.',
      outOfMemory:
        'El navegador se quedó sin memoria. Usa un video más pequeño o cierra otras pestañas.',
      processingCancelled: 'El procesamiento de video fue cancelado',
      thumbnail: {
        title: 'Extraer miniatura',
        description: 'Extrae un fotograma del vídeo como archivo de imagen.',
        extractAt: 'Extraer en',
        timeTooltip:
          'Posición de tiempo para extraer el fotograma de la miniatura',
        start: 'Inicio',
        end: 'Fin',
        quickSelect: 'Selección rápida',
        format: 'Formato de salida',
        extractButton: 'Extraer miniatura',
        extracting: 'Extrayendo...',
        extractFailed: 'Error al extraer la miniatura',
        noFrame: 'No hay imagen en este momento. Elige otro.',
        note: 'La extracción de miniaturas es una acción separada del pipeline de vídeo. Produce un archivo de imagen, no un vídeo procesado.',
      },
      trim: {
        title: 'Recortar tiempo',
        startTime: 'Hora de inicio',
        startTooltip: 'Inicio del segmento de video a conservar',
        endTime: 'Hora de fin',
        endTooltip: 'Fin del segmento de video a conservar',
        preview: 'Vista previa',
        outputDuration: 'Duración de salida',
        originalDuration: 'Duración original',
        selectAll: 'Seleccionar todo',
        first30s: 'Primeros 30s',
        last30s: 'Últimos 30s',
      },
      cut: {
        title: 'Eliminar segmentos',
        segmentsToRemove: 'Segmentos a eliminar',
        addSegment: 'Añadir segmento',
        segment: 'Segmento {number}',
        removeSegment: 'Eliminar segmento {number}',
        length: 'Duración: {time}',
        noSegments:
          'No hay segmentos añadidos. Haz clic en "Añadir segmento" para eliminar partes del video.',
        nothingLeft:
          'Los segmentos cubren todo el video, por lo que no queda nada que exportar.',
        removeHint:
          'Añade segmentos de tiempo que quieras eliminar del video. Se pueden eliminar múltiples segmentos a la vez.',
      },
      crop: {
        title: 'Recortar área',
        aspectRatio: 'Relación de aspecto',
        aspectRatioTooltip:
          'Bloquear la selección de recorte a una relación de aspecto específica',
        coordinates: 'Coordenadas',
        width: 'Ancho',
        height: 'Alto',
        selectAll: 'Seleccionar todo',
        outputResolution: 'Resolución de salida',
      },
      resize: {
        title: 'Redimensionar',
        dimensions: 'Dimensiones',
        dimensionsTooltip: 'Dimensiones del video de salida en píxeles',
        width: 'Ancho',
        height: 'Alto',
        lockAspect: 'Bloquear relación de aspecto',
        unlockAspect: 'Desbloquear relación de aspecto',
        mode: 'Modo de redimensionamiento',
        modeTooltip: 'Cómo manejar las diferencias de relación de aspecto',
        presets: 'Presets',
        useOriginal: 'Usar original',
      },
      export: {
        title: 'Exportar',
        format: 'Formato',
        formatTooltip: 'Formato y códec de video de salida',
        quality: 'Preset de calidad',
        qualityTooltip:
          'Mayor calidad produce archivos más grandes y tarda más en procesar',
        suffix: 'Sufijo del nombre de archivo',
        suffixTooltip: 'Texto para añadir al nombre de archivo original',
        outputFileName: 'Nombre del archivo de salida',
        privacyNote: 'Privacidad',
        privacyDescription:
          'Todo el procesamiento ocurre en tu navegador usando WebAssembly. Tus videos nunca se suben a ningún servidor.',
        performanceNote: 'Rendimiento',
        performanceDescription:
          'El procesamiento de video es computacionalmente intensivo. Los archivos grandes pueden tardar varios minutos en procesarse.',
      },
    },
    sql: {
      description:
        'Formatea o minifica SQL sin tocar los marcadores de MyBatis y devuelve los parámetros de un log de MyBatis a sus sentencias.',
      restore: 'Restaurar desde el log',
      dialect: 'Base de datos',
      dialectTooltip:
        'Las comillas, los comentarios y los operadores dependen de la base de datos.',
      formatResult: 'Formatear el resultado',
      tab: 'Tabulador',
      keywordCase: 'Palabras clave',
      upper: 'MAYÚSCULAS',
      lower: 'minúsculas',
      preserve: 'Sin cambios',
      sqlInput: 'Entrada SQL',
      logInput: 'Log de MyBatis o SQL con ?',
      parametersInput: 'Parámetros por separado',
      parametersTooltip:
        'Solo para una sentencia sin línea Parameters. Escribe valor(Tipo), y null sin tipo.',
      sqlPlaceholder: 'SELECT * FROM users WHERE id = #{id}',
      logPlaceholder:
        '==>  Preparing: SELECT * FROM users WHERE id = ?\n==> Parameters: 1(Long)',
      parametersPlaceholder: '1(Long), kim(String), null',
      notForQueries:
        'El resultado sirve para leer y depurar. No es una forma segura de crear consultas: en tu programa, sigue usando parámetros.',
      failed: 'No se pudo procesar el SQL',
      line: 'Línea {line}',
      statement: 'Sentencia {number} (línea {line})',
      checkStatements: 'Revisa estas sentencias',
      problem: {
        unclosed:
          'Hay una comilla o un comentario sin cerrar. Ciérralo o elige la base de datos correcta.',
        xmlTags:
          'El texto contiene etiquetas de un mapper, como <if> o <foreach>, que esta herramienta no evalúa. Quítalas o usa el SQL del log.',
        syntax:
          'El formateador no reconoce la sintaxis en este punto. Revisa los paréntesis y la base de datos elegida.',
        notPreserved:
          'Formatear podría cambiar aquí el significado del SQL, así que no hay resultado. Quita esta parte y formatea el resto.',
        isLog: 'Esto es un log de MyBatis, no SQL normal.',
      },
      issue: {
        countMismatch:
          'Parámetros en la sentencia: {expected}. Valores: {found}.',
        commentHidesRest:
          'El log tiene el SQL en una sola línea, así que un comentario -- oculta el resto. Quita el comentario e inténtalo de nuevo.',
        missingParameters: 'Parámetros sin valor: {expected}.',
        missingStatement: 'Falta la línea Preparing de estos valores.',
        unreadableValues:
          'No se pueden leer los valores. Deben tener la forma valor(Tipo) o null.',
        ambiguousValues:
          'Los valores se pueden leer de varias maneras, porque un valor puede contener una coma o un tipo. Revisa cada uno.',
        unclearPair:
          'El log no indica qué valores son de esta sentencia. Se han asignado por número y orden.',
        notInLog:
          'El log solo tiene una referencia a un objeto de tipo {type}, no su contenido.',
        notFormatted: 'No se pudo formatear y se muestra tal cual.',
      },
    },
    propertiesYaml: {
      description:
        'Convierte archivos .properties a YAML y YAML a .properties tal como los lee Spring Boot, con un aviso donde un valor o una clave podría significar otra cosa.',
      toYaml: 'Properties → YAML',
      toProperties: 'YAML → Properties',
      swap: 'Intercambiar entrada y resultado',
      asciiOnly: 'Escribir \\uXXXX',
      asciiOnlyTooltip:
        'Escribe como \\uXXXX las letras de claves y valores que no son ASCII, porque Spring Boot lee los archivos .properties como ISO-8859-1 por defecto. Los comentarios quedan legibles.',
      propertiesInput: 'Entrada Properties',
      propertiesOutput: 'Salida Properties',
      yamlInput: 'Entrada YAML',
      yamlOutput: 'Salida YAML',
      propertiesPlaceholder: 'server.port=8080',
      yamlPlaceholder: 'server:\n  port: 8080',
      failed: 'No se pudo convertir el texto',
      line: 'Línea {line}',
      checkResult: 'Revisa estas líneas',
      problem: {
        badUnicode:
          '{detail} está incompleto: \\u necesita cuatro dígitos hexadecimales.',
        rootNotMap:
          'Spring espera claves en el nivel superior del documento, no una lista ni un valor suelto.',
        badKey:
          'Una clave debe ser texto o un número, no puede estar vacía ni ser una lista o un mapa.',
        badAlias:
          '{detail} no lleva a datos utilizables. El ancla falta, se contiene a sí misma o no es un mapa.',
        badTag: 'La etiqueta {detail} no se admite o no encaja con el valor.',
        tooLarge: 'Los alias se expanden a más de 200 000 valores.',
      },
      warning: {
        duplicateKey:
          '{key} está definida más de una vez en el mismo mapa. Spring Boot no arranca con este YAML. El resultado tiene el último valor.',
        repeatedName: '{key} está definida más de una vez. Se usa el último valor.',
        inputNotAscii:
          'Esta es la primera línea con letras que no son ASCII. Spring Boot lee los archivos .properties como ISO-8859-1 por defecto, así que tu programa recibe hoy otras letras. El YAML tiene el texto tal como lo ves.',
        outputNotAscii:
          'Esta es la primera línea con letras que no son ASCII. Spring Boot lee los archivos .properties como ISO-8859-1 por defecto, así que tu programa recibe otras letras. Activa «Escribir \\uXXXX» para evitarlo.',
        valueAndParent:
          '{key} tiene un valor y también claves por debajo. Es posible que Spring no pueda enlazar ambos.',
        listGap:
          'Los índices de {key} tienen huecos, así que no se escribe como lista en YAML. Spring no puede enlazar una lista con huecos.',
        mixedList:
          '{key} tiene índices y otras claves, así que no se escribe como lista en YAML.',
        separatorIgnored:
          'Este --- no separa documentos, porque la línea anterior o la siguiente es un comentario con el mismo carácter.',
        versionsDiffer:
          '{key}: Spring Boot (YAML 1.1) lee {value} como {read}, pero YAML 1.2 lee {other}. Usa comillas para conservar el texto.',
        valueChanged:
          '{key}: {value} se lee como {read}. Usa comillas para conservar el texto.',
        date: '{key}: Spring Boot lee {value} como texto, pero otros analizadores de YAML 1.1 leen una fecha.',
        keyRead:
          'La clave {key} no es texto, así que Spring la llama {read}. Usa comillas para conservar el nombre.',
        aliasExpanded:
          '{key}: el alias {value} se sustituye por una copia de sus datos.',
        mergeExpanded:
          'La clave de fusión << se sustituye por copias de sus datos.',
        emptyList:
          '{key}: en properties no hay listas vacías. Spring lee un valor vacío.',
        emptyMap:
          '{key}: en properties no hay mapas vacíos. Spring lee un valor vacío.',
        commentMoved:
          'Los comentarios de {key} se han movido debajo, porque Spring Boot ignora un separador junto a un comentario.',
      },
    },
    apiBurstTest: {
      description: 'Herramienta simple de pruebas de carga basada en navegador',
      run: 'Ejecutar',
      stop: 'Detener',
      reset: 'Reiniciar',
      running: 'Ejecutando...',
      target: 'Objetivo',
      urlPlaceholder: 'https://api.example.com/endpoint',
      method: 'Método',
      params: 'Parámetros',
      addParam: 'Añadir parámetro',
      maxParamsReached: 'Máximo de parámetros alcanzado',
      loadConfig: 'Configuración de carga',
      http2Mode: 'Modo HTTP/2',
      concurrency: 'Concurrencia',
      loadMode: 'Modo de carga',
      mode: {
        requests: 'Solicitudes',
        duration: 'Duración',
      },
      requestsCount: 'Total de solicitudes',
      duration: 'Duración',
      seconds: 'seg',
      maxRequests: 'Máx:',
      maxDuration: 'Máx:',
      concurrencyLimit: '(máx: {n})',
      rateLimit: { label: 'Límite de tasa', none: 'Ninguno', global: 'Global', perWorker: 'Por Worker' },
      qps: 'req/s',
      rpsUnit: 'req/s',
      timeoutSeconds: 'Tiempo de espera',
      // Cookie option
      includeCookies: 'Cookies',
      includeCookiesTooltip: 'Incluir cookies en las solicitudes. Solo disponible cuando la extensión de Chrome está conectada. Útil para probar endpoints autenticados.',
      tooltip: {
        http2Mode:
          'Habilita multiplexación HTTP/2 para mayor concurrencia. El servidor destino debe soportar HTTP/2.',
        concurrency:
          'Número de solicitudes paralelas. Valores más altos generan más carga.',
        loadModeRequests:
          'Envía un número fijo de solicitudes totales. La prueba termina cuando se completan todas las solicitudes.',
        loadModeDuration:
          'Envía solicitudes continuamente durante una duración fija. La prueba termina cuando expira el tiempo.',
        rateLimitNone: 'Sin límite de tasa. Las solicitudes se envían lo más rápido posible.',
        rateLimitGlobal:
          'Limita las solicitudes totales por segundo en todos los workers. Proporciona un rendimiento consistente.',
        rateLimitPerWorker:
          'Cada worker concurrente está limitado a esta tasa. QPS total = workers × tasa.',
        timeout:
          'Tiempo máximo para esperar que cada solicitud se complete. Las solicitudes que excedan esto se marcan como errores de tiempo de espera.',
        p50: 'Percentil 50 (mediana). La mitad de las solicitudes se completaron más rápido que esto.',
        p90: 'Percentil 90. El 90% de las solicitudes se completaron más rápido que esto.',
        p95: 'Percentil 95. Solo el 5% de las solicitudes tardaron más que esto. Métrica común de SLA.',
        p99: 'Percentil 99. Solo el 1% de las solicitudes tardaron más que esto. Captura la latencia de cola.',
        rps: 'Solicitudes por segundo. Mide el rendimiento - cuántas solicitudes se completaron cada segundo.',
        errorRate: 'Porcentaje de solicitudes fallidas (tiempos de espera, errores de red, HTTP 4xx/5xx).',
        bodyHandling: 'Cómo manejar el cuerpo de respuesta. Afecta el rendimiento y uso de memoria.',
        bodyCancel: 'Cancelar flujo de cuerpo inmediatamente (más rápido). Sin datos de cuerpo. Mejor para pruebas de latencia.',
        bodyStream: 'Leer cuerpo como flujo (medio). Captura tamaño pero omite decodificación de texto.',
        bodyFull: 'Leer y decodificar cuerpo completo (más lento). Requerido para validación de contenido.',
        networkTiming: 'Tiempos de red de Resource Timing API. Puede no estar disponible para solicitudes cross-origin sin encabezado Timing-Allow-Origin.',
        protocol: 'Protocolo HTTP detectado (h2, http/1.1, h3). Cross-origin requiere encabezado Timing-Allow-Origin.',
        stalledTime: 'Tiempo esperando en cola del navegador antes de enviar la solicitud. Valores altos indican saturación del pool de conexiones.',
      },
      bodyHandling: {
        label: 'Cuerpo de Respuesta',
        cancel: 'Omitir',
        stream: 'Flujo',
        full: 'Completo',
        cancelDesc: 'Omitir descarga de cuerpo completamente (más rápido, menos memoria)',
        streamDesc: 'Leer tamaño del cuerpo sin decodificar texto (medio)',
        fullDesc: 'Leer y decodificar cuerpo completo (más lento, tamaño más preciso)',
      },
      headers: 'Encabezados',
      addHeader: 'Añadir encabezado',
      maxHeadersReached: 'Máximo de encabezados alcanzado',
      body: {
        label: 'Cuerpo',
        placeholder: 'Cuerpo de la solicitud...',
        notSupported: 'El cuerpo no está disponible para solicitudes GET/HEAD',
        raw: 'Raw',
        json: 'JSON',
        form: 'Form',
        rawHint: 'Cuerpo de texto plano',
        jsonHint: 'Formato JSON (establece Content-Type automáticamente)',
        formHint: 'Datos de formulario URL-encoded (key=value&...)',
      },
      results: {
        summary: 'Resumen',
        details: 'Detalles',
        totalRequests: 'Total',
        rps: 'RPS',
        p95Latency: 'p95',
        errorRate: 'Errores',
        histogram: 'Histograma de tiempo de respuesta',
        latencyDistribution: 'Distribución de latencia',
        statusCodes: 'Distribución de códigos de estado',
        errors: 'Desglose de errores',
        noData: 'Sin datos',
        noErrors: 'Sin errores',
        perSecond: '/s',
        withinDuration: 'en {duration}',
        avg: 'Promedio',
        min: 'Mínimo',
        max: 'Máximo',
        // Detailed summary
        detailedSummary: 'Resumen de prueba',
        totalTime: 'Tiempo total',
        fastest: 'Más rápido',
        slowest: 'Más lento',
        average: 'Promedio',
        requestsPerSec: 'RPS Promedio',
        totalData: 'Datos totales',
        sizePerRequest: 'Tamaño/solicitud',
        successFailure: 'Éxito / Fracaso',
        startTime: 'Inicio',
        endTime: 'Fin',
        peakRps: 'RPS Máximo',
      },
      // Time series graphs
      graph: {
        rps: 'RPS a lo largo del tiempo',
        latency: 'Latencia a lo largo del tiempo',
        errors: 'Errores a lo largo del tiempo',
      },
      errors: {
        type: 'Tipo de error',
        count: 'Cantidad',
        percentage: '%',
        total: 'Total',
        timeout: 'Tiempo agotado',
        cors: 'CORS bloqueado',
        network: 'Error de red',
        aborted: 'Abortado',
        http4xx: 'HTTP 4xx',
        http5xx: 'HTTP 5xx',
      },
      error: {
        concurrencyExceedsRequests: 'La concurrencia no puede exceder el total de solicitudes',
        bodyTooLarge: 'El cuerpo supera 1 MB. Acórtalo para ejecutar la prueba.',
        runFailed: 'No se pudo ejecutar la prueba. Revisa la configuración e inténtalo de nuevo.',
      },
      export: { json: 'JSON', csv: 'CSV', copySummary: 'Copiar resumen', copyHeyCommand: 'Copiar comando hey CLI' },
      shareLink: 'Compartir',
      warning: {
        responsibleUse: 'Aviso de uso responsable',
        responsibleUseDesc:
          'Esta herramienta es para probar APIs de tu propiedad o con permiso explícito. Las pruebas de carga no autorizadas pueden violar los términos de servicio o leyes. Todas las solicitudes se originan desde tu navegador, tu IP será visible para el servidor destino.',
        highConcurrency: 'Alta concurrencia puede afectar el rendimiento del navegador y servidor destino',
        largeRequests: 'Gran cantidad de solicitudes. Asegúrate de tener permiso para probar este endpoint.',
        longDuration: 'Prueba de larga duración. Monitorea el uso de memoria del navegador.',
        highQps: 'Alto QPS puede ser limitado por el navegador o la red',
        externalDomain: 'Probar dominios externos puede violar sus términos de servicio',
        browserLimitations: 'Limitaciones del navegador',
        maxConnections: 'HTTP/1.1: máx {max} conexiones | Modo HTTP/2: hasta {maxHttp2} (requiere soporte del servidor)',
        jsOverhead: 'Sobrecarga del runtime de JavaScript reduce el rendimiento vs herramientas nativas (hey, wrk)',
        notProduction: 'No apto para pruebas de carga en producción - usar herramientas CLI para resultados precisos',
        performanceGap: '⚠️ Puede haber más de 5x diferencia vs CLI (hey, wrk, ab) - solo para verificaciones rápidas',
        tabHidden: 'La prueba va más lento - pestaña oculta',
        tabHiddenDesc: 'La prueba continúa, pero el navegador limita las pestañas en segundo plano. Mantén esta pestaña visible para resultados precisos.',
        preflightWarning: 'Advertencia de CORS Preflight',
        preflightDesc: 'Estas configuraciones activarán solicitudes OPTIONS preflight, duplicando la latencia:',
        preflightMethod: 'El método HTTP "{method}" activa preflight',
        preflightAuth: 'El encabezado Authorization activa preflight',
        preflightHeader: 'El encabezado personalizado "{header}" activa preflight',
        preflightContentType: 'Content-Type "{type}" activa preflight',
        preflightJsonBody: 'El cuerpo JSON implica Content-Type "{type}", que activa preflight',
        preflightCountOne: '{count} configuración activará preflight',
        preflightCount: '{count} configuraciones activarán preflight',
        preflightTip: 'Consejo: Para evitar preflight, usa solicitudes simples (GET/POST con text/plain), o usa la extensión de Chrome para solicitudes sin CORS.',
      },
      networkTiming: {
        title: 'Tiempos de Red',
        protocol: 'Protocolo',
        protocolUnknown: 'Desconocido',
        protocolNote: '(requiere Timing-Allow-Origin)',
        avgNetworkLatency: 'Latencia de Red Promedio',
        avgStalled: 'Tiempo en Cola Promedio',
        sampleCount: 'Muestras de Tiempo',
        noData: 'Tiempos de red no disponibles',
        noDataNote: 'Las solicitudes cross-origin requieren el encabezado Timing-Allow-Origin',
        toolLatency: 'Latencia de Herramienta',
        toolLatencyNote: '(incluye tiempo de cola del navegador)',
        highQueueTime: 'Tiempo en cola alto',
        limitedData: '(datos limitados - falta Timing-Allow-Origin)',
      },
      acknowledgment: {
        title: 'Confirmación requerida',
        subtitle: 'Por favor confirma antes de probar',
        warning: 'Las pruebas de carga no autorizadas pueden ser ilegales y violar los términos de servicio.',
        permission: 'Tengo permiso para probar este endpoint',
        ipVisible: 'Entiendo que las solicitudes se enviarán desde mi dirección IP',
        confirm: 'Entiendo, ejecutar prueba',
      },
      emptyState: 'Configura una URL objetivo y ejecuta la prueba',
      toRun: 'para ejecutar prueba',
      corsNotice: 'Solo APIs con CORS habilitado. Se aplican restricciones del navegador.',
    },
  },
  meta: {
    home: {
      title: 'Herramientas online para desarrolladores',
      description:
        'Formatea JSON, convierte timestamps y Base64, prueba regex y APIs, decodifica JWT y mucho más. Tus datos se procesan en el navegador.',
    },
    json: {
      title: 'Formatear y validar JSON online',
      description:
        'Formatea, valida y visualiza JSON online. Explóralo en forma de árbol, busca, ordena las claves, minifícalo y copia o descarga el resultado.',
    },
    url: {
      title: 'Codificar y decodificar URL online',
      description:
        'Codifica texto para usarlo en una URL o decodifica una URL con %20 y otros códigos. Admite tildes, eñes y Unicode en UTF-8, y espacios como +.',
    },
    base64: {
      title: 'Codificar y decodificar Base64',
      description:
        'Convierte texto a Base64 o decodifica Base64 a texto online. Admite UTF-8, con tildes y emojis, y la variante de Base64 segura para URL.',
    },
    time: {
      title: 'Convertir timestamp Unix a fecha',
      description:
        'Convierte timestamps Unix en segundos o milisegundos a fecha y fechas ISO 8601 a timestamp. Muestra la hora local, UTC y otras zonas horarias.',
    },
    yaml: {
      title: 'Convertir YAML a JSON y JSON a YAML',
      description:
        'Convierte YAML a JSON o JSON a YAML online. Indica la línea de los errores de sintaxis YAML. Abre archivos, ajusta la sangría y descarga.',
    },
    diff: {
      title: 'Comparar textos online (diff)',
      description:
        'Compara dos textos y descubre qué se ha añadido, eliminado o cambiado, carácter a carácter. Puedes ignorar los espacios y las mayúsculas.',
    },
    cron: {
      title: 'Expresiones cron: significado y horarios',
      description:
        'Explica en español una expresión cron y muestra sus próximas ejecuciones. Admite la sintaxis de UNIX, Quartz, AWS, Kubernetes y Jenkins.',
    },
    hash: {
      title: 'Generador de hash SHA-256, MD5 y HMAC',
      description:
        'Calcula hashes MD5, SHA-1, SHA-256 y SHA-512 de textos o archivos de hasta 100 MB. También genera y verifica firmas HMAC con tu clave.',
    },
    uuid: {
      title: 'Generador de UUID v4, v7 y ULID',
      description:
        'Genera UUID v4 aleatorios, UUID v7 ordenados por fecha y ULID. Crea hasta 100 a la vez, en mayúsculas o minúsculas, y cópialos todos.',
    },
    password: {
      title: 'Generador de contraseñas aleatorias',
      description:
        'Genera contraseñas aleatorias de 4 a 128 caracteres. Elige letras, números y símbolos, excluye caracteres parecidos y comprueba su seguridad.',
    },
    urlParser: {
      title: 'Analizar URL y parámetros de consulta',
      description:
        'Divide una URL en protocolo, host, ruta, parámetros y fragmento. Consulta los valores decodificados y originales y copia la parte que necesites.',
    },
    regex: {
      title: 'Probar expresiones regulares (regex)',
      description:
        'Prueba expresiones regulares de JavaScript mientras escribes. Resalta las coincidencias, muestra los grupos y previsualiza los reemplazos.',
    },
    jwtDecoder: {
      title: 'Decodificar JWT y verificar la firma',
      description:
        'Decodifica un JWT para ver su cabecera y su payload y saber si ha caducado. Verifica la firma con una clave HMAC o una clave pública RSA o ECDSA.',
    },
    jwtEncoder: {
      title: 'Generar y firmar JWT online',
      description:
        'Crea un JWT con tu propia cabecera y payload y fírmalo con HS256, HS384 o HS512. El token se genera en tu navegador.',
    },
    stringLength: {
      title: 'Contador de caracteres, palabras y bytes',
      description:
        'Cuenta caracteres con y sin espacios, palabras, líneas y bytes UTF-8. Escribe o pega un texto, abre un archivo o cárgalo desde una URL.',
    },
    curl: {
      title: 'Analizar comandos cURL online',
      description:
        'Pega un comando cURL y consulta su método, URL, parámetros, cabeceras, cookies y cuerpo. Copia cada valor o ábrelo en API Tester.',
    },
    apiTester: {
      title: 'Probar APIs REST online (cliente HTTP)',
      description:
        'Envía peticiones GET, POST, PUT, PATCH y DELETE desde el navegador. Edita cabeceras y cuerpo, pega cURL y consulta las respuestas JSON.',
    },
    apiDiff: {
      title: 'Comparar respuestas de API en JSON',
      description:
        'Envía la misma petición a dos dominios y compara las respuestas JSON en paralelo. Resalta los valores distintos y los campos que faltan.',
    },
    imageStudio: {
      title: 'Redimensionar y recortar imágenes',
      description:
        'Recorta, redimensiona, gira y voltea imágenes y expórtalas en PNG, JPEG o WebP. Se procesan en tu navegador y nunca se suben a un servidor.',
    },
    videoStudio: {
      title: 'Recortar y convertir vídeos online',
      description:
        'Acorta vídeos, elimina partes, recorta el encuadre, cambia el tamaño y exporta en MP4 o WebM. Se procesan en tu navegador, sin subirlos.',
    },
    sql: {
      title: 'Formatear SQL y logs de MyBatis',
      description:
        'Formatea o minifica SQL de MySQL, PostgreSQL, Oracle, SQL Server y SQLite, y convierte las líneas Preparing y Parameters de MyBatis en SQL legible.',
    },
    propertiesYaml: {
      title: 'Properties a YAML y YAML a Properties',
      description:
        'Convierte application.properties de Spring Boot a YAML y viceversa. Conserva los comentarios y avisa si YAML 1.1 y 1.2 leen un valor de otra forma.',
    },
    apiBurstTest: {
      title: 'Prueba de carga para API HTTP',
      description:
        'Lanza una prueba de carga sencilla contra tu API desde el navegador. Mide peticiones por segundo, latencia p50 a p99, códigos de estado y errores.',
    },
  },
  ads: {
    label: 'Anuncio',
  },
} as const satisfies I18nResource;
