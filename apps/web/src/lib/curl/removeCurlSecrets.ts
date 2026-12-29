/**
 * Takes the secrets out of a cURL command, which stays valid and keeps its format
 */

import { type SecretFilter } from '../secrets';
import { readArguments } from './parseCurl';
import { extractCurlCommand, rewriteWords, type Token } from './tokenizer';

/** Options whose whole value is a secret */
const SECRET_OPTIONS = new Set([
  'oauth2-bearer',
  'pass',
  'proxy-pass',
  'tlspassword',
  'proxy-tlspassword',
]);

/** name=content or name: content. The content may contain any character. */
const FORM_FIELD = /^([^=]*)(=)([\s\S]*)$/;
const HEADER = /^([^:]*)(:\s*)([\s\S]*)$/;

function removeFromOption(
  option: string | null,
  value: string,
  filter: SecretFilter
): string {
  if (option !== null && SECRET_OPTIONS.has(option)) {
    return filter.remove(`--${option}`, 'option', value);
  }
  const field = (format: RegExp, kind: 'header' | 'body') => {
    const [, name, separator, content] = format.exec(value) ?? [];
    // A name for the content comes first: --data-urlencode also takes only content
    return name
      ? name + separator + filter.pair(name, content, kind)
      : filter.body(value);
  };

  switch (option) {
    case null:
    case 'url':
    case 'proxy':
    case 'preproxy':
    case 'referer':
      // Words that are no URL can be variables: TOKEN=abc curl ... Their name comes first.
      return /^[^/?#]*=/.test(value)
        ? filter.url(filter.body(value, 'parameter'))
        : filter.body(filter.url(value), 'parameter');

    case 'header':
    case 'proxy-header':
      return field(HEADER, 'header');

    case 'user':
    case 'proxy-user':
      // The colon keeps curl from asking for a password
      return (
        filter.credentials(option === 'user' ? '-u' : '--proxy-user', value) || ':'
      );

    case 'cert':
    case 'proxy-cert': {
      // file:password, but not the drive in C:\file
      const [, file, password] = /^([\s\S]+?):(?![\\/])([\s\S]*)$/.exec(value) ?? [];
      return file
        ? `${file}:${filter.remove(`--${option}`, 'option', password)}`
        : value;
    }

    case 'cookie':
      // Without "=" it is the name of a file
      return value.replace(
        /([^;=]*)=([^;]*)/g,
        (_, name, content) => `${name}=${filter.remove('-b', 'cookie', content)}`
      );

    case 'form':
      if (/^[^=]*=[@<]/.test(value)) return value; // The name of a file
      return field(FORM_FIELD, 'body');
    case 'data-urlencode':
    case 'form-string':
      return field(FORM_FIELD, 'body');

    case 'url-query':
    case 'variable':
      return filter.body(value, 'parameter');

    default:
      // Data, and options such as a user agent, which can only contain a token
      return filter.body(value, /data|json/.test(option) ? 'body' : 'option');
  }
}

/** Every command in the text counts, not only the first one that the parser reads */
function removeFromWords(text: string, filter: SecretFilter): string {
  const replaceWords = (tokens: Token[]) => {
    const values = tokens.map((token) => token.value);
    for (const argument of readArguments(tokens, true)) {
      let { option, value, offset } = argument;
      // curl does not know --user=me:secret, but the text would be shared
      const assigned = /^([\w-]+)=([\s\S]*)$/.exec(option ?? '');
      if (assigned) {
        [, option, value] = assigned;
        offset -= value.length;
      }
      if (!value) continue;
      filter.hasShellVariables = !!tokens[argument.word].expands;
      values[argument.word] =
        values[argument.word].slice(0, offset) +
        removeFromOption(option, value, filter);
    }
    filter.hasShellVariables = false;
    return values;
  };
  return rewriteWords(text, replaceWords, (comment) =>
    removeFromWords(comment, filter)
  );
}

export function removeCurlSecrets(input: string, filter: SecretFilter): string {
  // What stands before the command can have quotes without a partner
  const command = extractCurlCommand(input)?.trimStart() ?? input;
  const before = input.slice(0, input.length - command.length);
  return (
    before
      .split('\n')
      .map((line) => removeFromWords(line, filter))
      .join('\n') + removeFromWords(command, filter)
  );
}
