export interface ParsedParam {
  key: string;
  rawValue: string;
  decodedValue: string;
  isEncoded: boolean;
}

export interface UrlInfo {
  protocol: string | null;
  host: string | null;
  path: string | null;
  fragment: string | null;
}

export interface ParsedQuery {
  params: ParsedParam[];
  queryString: string;
  urlInfo: UrlInfo | null;
  /** Why there is nothing to show */
  problem: 'noQueryStringFound' | 'noParametersFound' | null;
}

const NOTHING: ParsedQuery = { params: [], queryString: '', urlInfo: null, problem: null };

/** Query strings write a space as + (WHATWG URL, form-urlencoded parsing) */
const decodeComponent = (text: string): string => {
  try {
    return decodeURIComponent(text.replace(/\+/g, ' '));
  } catch {
    return text;
  }
};

const describeUrl = (url: URL, fragment: string | null): UrlInfo => ({
  protocol: url.protocol.replace(':', ''),
  host: url.host,
  path: url.pathname,
  fragment,
});

function parseParam(pair: string): ParsedParam {
  const equalIndex = pair.indexOf('=');
  const key = equalIndex === -1 ? pair : pair.substring(0, equalIndex);
  const rawValue = equalIndex === -1 ? '' : pair.substring(equalIndex + 1);
  const decodedValue = decodeComponent(rawValue);
  return {
    key: decodeComponent(key),
    rawValue,
    decodedValue,
    isEncoded: rawValue !== decodedValue || rawValue.includes('%'),
  };
}

/** Reads a URL or a query string alone */
export function parseQuery(text: string): ParsedQuery {
  const input = text.trim();
  if (!input) return NOTHING;

  let urlInfo: UrlInfo | null = null;
  let queryString = '';
  let fragment: string | null = null;

  let inputWithoutFragment = input;
  const hashIndex = input.indexOf('#');
  if (hashIndex !== -1) {
    fragment = input.substring(hashIndex + 1);
    inputWithoutFragment = input.substring(0, hashIndex);
  }

  const isFullUrl =
    inputWithoutFragment.match(/^https?:\/\//i) ||
    (inputWithoutFragment.match(/^[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9]*\.[a-zA-Z]{2,}/) &&
      !inputWithoutFragment.startsWith('?'));

  if (isFullUrl) {
    try {
      let urlToParse = inputWithoutFragment;
      if (!urlToParse.match(/^https?:\/\//i)) {
        urlToParse = `https://${urlToParse}`;
      }
      const url = new URL(urlToParse);
      urlInfo = describeUrl(url, fragment);
      queryString = url.search.substring(1);
    } catch {
      if (inputWithoutFragment.includes('?')) {
        const urlParts = inputWithoutFragment.split('?');
        queryString = urlParts.slice(1).join('?');
        const firstPart = urlParts[0];
        if (firstPart.match(/^https?:\/\//i)) {
          try {
            urlInfo = describeUrl(new URL(firstPart), fragment);
          } catch { /* ignore */ }
        }
      }
    }
  } else if (inputWithoutFragment.startsWith('?')) {
    queryString = inputWithoutFragment.substring(1);
  } else if (inputWithoutFragment.includes('?')) {
    queryString = inputWithoutFragment.split('?').slice(1).join('?');
  } else {
    queryString = inputWithoutFragment;
  }

  if (queryString.startsWith('&')) {
    queryString = queryString.substring(1);
  }

  if (!queryString && !urlInfo) {
    return { ...NOTHING, problem: 'noQueryStringFound' };
  }

  const params = queryString.split('&').filter(Boolean).map(parseParam);

  return {
    params,
    queryString,
    urlInfo,
    problem: params.length === 0 && !urlInfo ? 'noParametersFound' : null,
  };
}
