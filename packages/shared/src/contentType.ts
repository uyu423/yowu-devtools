/** Text formats that are known by their full subtype, with or without `x-` or `vnd.` */
const TEXT_SUBTYPE =
  /^(?:x-|vnd\.)?(?:xml|xml-dtd|xml-external-parsed-entity|ya?ml|toml|javascript|ecmascript|typescript|graphql|sql|www-form-urlencoded)$/;

/** JSON and its variants, such as `x-ndjson`, `json5` and `x-amz-json-1.1` */
const JSON_SUBTYPE = /^(?:[^+]+[.-])?(?:nd)?json(?:l|5)?(?:[.-][^+]+)?$|^json\+protobuf$/;

/** Structured syntax suffixes, such as `problem+json` and `svg+xml` */
const TEXT_SUFFIX = /\+(?:json|json-seq|xml|ya?ml)$/;

/**
 * Check if a response with this Content-Type is readable text. Everything else
 * must be treated as binary data, or its bytes are lost.
 *
 * Only the media type counts, and only whole names in it: Office documents have
 * `openxmlformats` in their type but are ZIP files.
 */
export const isTextContentType = (contentType: string): boolean => {
  const mediaType = contentType.split(';')[0].trim().toLowerCase();
  const [type, subtype = ''] = mediaType.split('/');
  return (
    type === 'text' ||
    [TEXT_SUBTYPE, JSON_SUBTYPE, TEXT_SUFFIX].some((pattern) => pattern.test(subtype))
  );
};
