import { createHash, createHmac } from 'node:crypto';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { decodeSharePayload } from '@/lib/shareUrl';
import { buildToolStateKey } from '@/lib/storageKeys';
import { renderApp } from '@/test/renderApp';
import { hashTool } from '.';

vi.mock('@uiw/react-codemirror', () => ({
  default: (props: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    editable?: boolean;
  }) => (
    <textarea
      value={props.value}
      placeholder={props.placeholder}
      readOnly={props.editable === false}
      onChange={(event) => props.onChange(event.target.value)}
    />
  ),
}));

function seed(state: object) {
  localStorage.setItem(
    buildToolStateKey('hash'),
    JSON.stringify({ state, updatedAt: 0 })
  );
}

const output = () =>
  screen.getByPlaceholderText<HTMLTextAreaElement>(
    'Hash result will appear here...'
  ).value;
const input = () =>
  screen.getByPlaceholderText<HTMLTextAreaElement>('Enter text to hash...');
const fileInput = () =>
  document.querySelector<HTMLInputElement>('input[type="file"]')!;
const copyButton = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: 'Copy' });
const isCalculating = () =>
  output() === '' && screen.queryByText('Processing...') !== null;

type User = ReturnType<typeof renderApp>['user'];
/** The button that opens a list, with the current choice in its name */
const select = (label: string) =>
  screen.getByRole('button', { name: new RegExp(`^${label} `) });
async function choose(user: User, label: string, option: string) {
  await user.click(select(label));
  await user.click(screen.getByRole('option', { name: option }));
}

function open(state: object) {
  seed(state);
  return renderApp(<hashTool.Component />, '/hash/');
}

const binaryFile = (bytes: number[], name: string) =>
  new File([new Uint8Array(bytes)], name, { lastModified: 0 });

/** Makes every read of the file wait until the returned function is called */
function holdReads(file: File) {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  const slice = file.slice.bind(file);
  const reads: Promise<ArrayBuffer>[] = [];
  file.slice = (...range) => {
    const part = slice(...range);
    const read = part.arrayBuffer.bind(part);
    part.arrayBuffer = () => {
      const result = held.then(read);
      reads.push(result);
      return result;
    };
    return part;
  };
  return async () => {
    release();
    await act(async () => void (await Promise.all(reads)));
  };
}

beforeEach(() => {
  // jsdom has no Blob.arrayBuffer
  Blob.prototype.arrayBuffer = function () {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(this);
    });
  };
  vi.spyOn(toast, 'success');
  vi.spyOn(toast, 'error');
});

// RFC 1321 (MD5) and FIPS 180 (SHA) test vectors
const ABC: [string, string][] = [
  ['MD5', '900150983cd24fb0d6963f7d28e17f72'],
  ['SHA-1', 'a9993e364706816aba3e25717850c26c9cd0d89d'],
  ['SHA-256', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'],
  ['SHA-512', 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f'],
];

// The same bytes hashed with Python's hashlib
const UNICODE: [string, string][] = [
  ['MD5', '14a7c8fdec9e853315d6cf1afd020e75'],
  ['SHA-1', '51d33fc3af0cc7a38ff1b0a8c807b64dcf84f20f'],
  ['SHA-256', '292f57f5d19d8ac21b0d62d85956f60831505a12dc76eec9be74ce4ca52b8716'],
  ['SHA-512', '1c1643b98e4ff4c635a8781ec4a7aaa19193ebb20c7a7efc6f0302a9d1acea7f21c63201deb1063d5e5d6df680310e2c88f1b01e410d632d188efc799a9f6826'],
];
const BINARY: [string, string][] = [
  ['MD5', 'c99df7466bdfbe68dde20859c67f50fb'],
  ['SHA-1', 'e3f370d26add3b7d959c928a58668dac1d7b6e71'],
  ['SHA-256', '05072bf80187da645524adfe3817f8e4d0a35ec52b587e7efa2503f5ee278351'],
  ['SHA-512', '8dbfe6a930f4be3b80125c3a57fae9886234ff5134b85314409f1493e0aead864eebd168427dc50ea8a018d3e74605bb3fd4fd17e18dd38789e16ddd7ec528dd'],
];

// RFC 2202 (MD5, SHA-1) and RFC 4231 (SHA-2), test case 2
const HMAC_JEFE: [string, string][] = [
  ['MD5', '750c783e6ab0b503eaa86e310a5db738'],
  ['SHA-1', 'effcdf6ae5eb2fa2d27416d5f184df9c259a7c79'],
  ['SHA-256', '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843'],
  ['SHA-512', '164b7a7bfcf819e2e395fbe73b56e0a387bd64222e831fd610270cd7ea2505549758bf75c05a994a6d034f65f8f0e6fdcaeab1a34d4a6b4b636e070a38bce737'],
];

// Test case 1 of the same documents: 0x0b repeated 16 times for MD5, 20 times otherwise
const HMAC_BINARY_KEY: [string, string][] = [
  ['MD5', '9294727a3638bb1c13f48ef8158bfc9d'],
  ['SHA-1', 'b617318655057264e28bc0b6fb378c8ef146be00'],
  ['SHA-256', 'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7'],
  ['SHA-512', '87aa7cdea5ef619d4ff0b4241a1d6cb02379f4e2ce4ec2787ad0b30545e17cdedaa833b7d6b8a702038b274eaea3f4e4be9d914eeb61f1702e696c203a126854'],
];

describe('text hashes', () => {
  it.each(ABC)('matches the published %s digest of "abc"', async (algorithm, digest) => {
    open({ text: 'abc', algorithm });
    await waitFor(() => expect(output()).toBe(digest));
  });

  it.each(UNICODE)('hashes the UTF-8 bytes of the text with %s', async (algorithm, digest) => {
    open({ text: '한글 😀', algorithm });
    await waitFor(() => expect(output()).toBe(digest));
  });

  it.each([
    ['MD5', 'base64', 'kAFQmDzST7DWlj99KOF/cg=='],
    ['MD5', 'base64url', 'kAFQmDzST7DWlj99KOF_cg'],
    ['SHA-256', 'base64', 'ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0='],
    ['SHA-256', 'base64url', 'ungWv48Bz-pBQUDeXa4iI7ADYaOWF3qctBD_YfIAFa0'],
  ])('writes %s as %s', async (algorithm, outputEncoding, digest) => {
    open({ text: 'abc', algorithm, outputEncoding });
    await waitFor(() => expect(output()).toBe(digest));
  });

  it('follows the text, algorithm and encoding the user picks', async () => {
    const { user } = renderApp(<hashTool.Component />);
    expect(output()).toBe('');
    fireEvent.change(input(), { target: { value: 'abc' } });
    await waitFor(() => expect(output()).toBe(ABC[2][1]));

    await choose(user, 'Algorithm', 'SHA-1');
    await waitFor(() => expect(output()).toBe(ABC[1][1]));
    expect(screen.getByText(/^SHA-1 is cryptographically broken/, { exact: false })).toBeTruthy();

    await choose(user, 'Output Encoding', 'Base64');
    await waitFor(() => expect(output()).toBe('qZk+NkcGgWq6PiVxeFDCbJzQ2J0='));

    fireEvent.change(input(), { target: { value: '' } });
    await waitFor(() => expect(output()).toBe(''));
  });

  it('warns only about broken algorithms', () => {
    open({ algorithm: 'SHA-512' });
    expect(screen.queryByText(/cryptographically broken/)).toBeNull();
  });

  it('copies the digest', async () => {
    const { user } = open({ text: '' });
    expect(copyButton().disabled).toBe(true);
    fireEvent.change(input(), { target: { value: 'abc' } });
    await waitFor(() => expect(output()).toBe(ABC[2][1]));
    await user.click(copyButton());
    expect(await navigator.clipboard.readText()).toBe(ABC[2][1]);
  });

  it('clears everything on reset', async () => {
    const { user } = open({ text: 'abc', algorithm: 'MD5' });
    await waitFor(() => expect(output()).toBe(ABC[0][1]));
    await user.click(screen.getByTitle('Reset Tool'));
    await waitFor(() => expect(output()).toBe(''));
    expect(input().value).toBe('');
    expect(select('Algorithm').textContent).toBe('SHA-256');
  });
});

describe('HMAC', () => {
  it.each(HMAC_JEFE)('matches the RFC %s vector with a text key', async (algorithm, mac) => {
    open({
      mode: 'hmac',
      text: 'what do ya want for nothing?',
      hmacKeyText: 'Jefe',
      algorithm,
    });
    await waitFor(() => expect(output()).toBe(mac));
  });

  it.each(HMAC_BINARY_KEY)('matches the RFC %s vector with a hex or Base64 key', async (algorithm, mac) => {
    const length = algorithm === 'MD5' ? 16 : 20;
    const { user } = open({
      mode: 'hmac',
      text: 'Hi There',
      hmacKeyText: '0b'.repeat(length),
      hmacKeyEncoding: 'hex',
      algorithm,
    });
    await waitFor(() => expect(output()).toBe(mac));

    fireEvent.change(screen.getByPlaceholderText('Enter HMAC key...'), {
      target: { value: '' },
    });
    await choose(user, 'Key Encoding', 'Base64');
    await waitFor(() => expect(output()).not.toBe(mac));
    fireEvent.change(screen.getByPlaceholderText('Enter HMAC key...'), {
      target: { value: btoa('\x0b'.repeat(length)) },
    });
    await waitFor(() => expect(output()).toBe(mac));
  });

  it.each(['MD5', 'SHA-256'])('rejects a hex key with an odd length for %s', async (algorithm) => {
    open({
      mode: 'hmac',
      text: 'abc',
      hmacKeyText: 'abc',
      hmacKeyEncoding: 'hex',
      algorithm,
    });
    await vi.waitFor(() =>
      expect(
        screen.getByText(
          'Invalid key encoding: Invalid hex key: length must be even'
        )
      ).toBeTruthy()
    );
    expect(output()).toBe('');
  });

  it('rejects a key that is not Base64', async () => {
    open({
      mode: 'hmac',
      text: 'abc',
      hmacKeyText: '***',
      hmacKeyEncoding: 'base64',
    });
    await vi.waitFor(() =>
      expect(screen.getByText(/^Invalid key encoding: /)).toBeTruthy()
    );
    expect(output()).toBe('');
  });

  it('compares the result with an expected MAC', async () => {
    const { user } = open({ text: 'what do ya want for nothing?' });
    const mode = within(screen.getByRole('group', { name: 'Mode' }));
    const hmac = mode.getByRole('button', { name: 'HMAC' });
    expect(hmac.getAttribute('aria-pressed')).toBe('false');
    await user.click(hmac);
    expect(hmac.getAttribute('aria-pressed')).toBe('true');
    await user.type(screen.getByPlaceholderText('Enter HMAC key...'), 'Jefe');
    await waitFor(() => expect(output()).toBe(HMAC_JEFE[2][1]));

    const expected = screen.getByPlaceholderText(
      'Enter expected MAC to verify...'
    );
    fireEvent.change(expected, {
      target: { value: ` ${HMAC_JEFE[2][1].toUpperCase()} ` },
    });
    expect(screen.getByText('Match: MAC verification successful')).toBeTruthy();
    fireEvent.change(expected, { target: { value: HMAC_JEFE[1][1] } });
    expect(screen.getByText('Mismatch: MAC verification failed')).toBeTruthy();
    fireEvent.change(expected, { target: { value: '' } });
    expect(screen.queryByText(/MAC verification/)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Hash' }));
    expect(screen.queryByPlaceholderText('Enter HMAC key...')).toBeNull();
  });

  it('creates a random 256 bit key in hex', async () => {
    const { user } = open({ mode: 'hmac' });
    const key = screen.getByPlaceholderText<HTMLInputElement>('Enter HMAC key...');
    const button = screen.getByRole('button', { name: 'Generate Random' });
    await user.click(button);
    const first = key.value;
    expect(first).toMatch(/^[0-9a-f]{64}$/);
    expect(select('Key Encoding').textContent).toBe('Hex');
    await user.click(button);
    expect(key.value).toMatch(/^[0-9a-f]{64}$/);
    expect(key.value).not.toBe(first);
  });

  it('reports a failing random source', async () => {
    const { user } = open({ mode: 'hmac' });
    vi.spyOn(crypto, 'getRandomValues').mockImplementation(() => {
      throw new Error('no entropy');
    });
    await user.click(screen.getByRole('button', { name: 'Generate Random' }));
    expect(toast.error).toHaveBeenCalledWith('Failed to generate random key');
  });
});

describe('files', () => {
  it.each(BINARY)('hashes the raw bytes of a file with %s', async (algorithm, digest) => {
    const { user } = open({algorithm });
    await user.upload(fileInput(), binaryFile([0, 255, 128, 1, 254], 'raw.bin'));
    await waitFor(() => expect(output()).toBe(digest));
    expect(screen.getByText('raw.bin')).toBeTruthy();
    expect(screen.getByText('5 byte')).toBeTruthy();
  });

  it('hashes a dropped file again when the algorithm changes', async () => {
    const { user } = renderApp(<hashTool.Component />);
    const zone = input();
    fireEvent.drop(zone, { dataTransfer: { types: ['Files'], files: [] } });
    expect(output()).toBe('');
    fireEvent.drop(zone, {
      dataTransfer: {
        types: ['Files'],
        files: [binaryFile([97, 98, 99], 'abc.txt')],
      },
    });
    await waitFor(() => expect(output()).toBe(ABC[2][1]));
    await choose(user, 'Algorithm', 'SHA-512');
    await waitFor(() => expect(output()).toBe(ABC[3][1]));
    // Another file can be dropped on the first one
    fireEvent.drop(screen.getByText('abc.txt'), {
      dataTransfer: { files: [binaryFile([0, 255, 128, 1, 254], 'raw.bin')] },
    });
    await waitFor(() => expect(output()).toBe(BINARY[3][1]));
    expect(screen.queryByText('abc.txt')).toBeNull();
  });

  it('returns to the text when the file is removed', async () => {
    const { user } = open({ text: '한글 😀' });
    expect(output()).toBe(UNICODE[2][1]);
    fireEvent.change(fileInput(), { target: { files: [] } });
    await user.upload(fileInput(), binaryFile([97, 98, 99], 'abc.txt'));
    await waitFor(() => expect(output()).toBe(ABC[2][1]));
    await user.click(screen.getByRole('button', { name: 'Remove file' }));
    expect(output()).toBe(UNICODE[2][1]);
    expect(input().value).toBe('한글 😀');
    expect(screen.queryByText('abc.txt')).toBeNull();
    // The removed button had the focus
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Choose File' })
    );
  });

  it('opens the state of a version that had a switch for files', () => {
    open({ inputType: 'file', text: 'abc', lastFileName: 'a.txt', saveHmacKey: true });
    expect(output()).toBe(ABC[2][1]);
  });

  it.each([
    [new Error('disk error'), 'disk error'],
    ['unknown', 'Failed to calculate file hash'],
  ])('shows an error when reading fails with %s', async (reason, message) => {
    const { user } = open({});
    const file = binaryFile([1], 'gone.bin');
    file.slice = () => {
      const part = new Blob();
      part.arrayBuffer = () => Promise.reject(reason);
      return part;
    };
    await user.upload(fileInput(), file);
    expect(await screen.findByText(message)).toBeTruthy();
    // The error stands in the place of the result
    expect(screen.queryByPlaceholderText('Hash result will appear here...')).toBeNull();
  });

  it('changes the output encoding without reading the file again', async () => {
    const { user } = open({});
    const file = binaryFile([97, 98, 99], 'abc.txt');
    const slice = vi.spyOn(file, 'slice');
    await user.upload(fileInput(), file);
    await waitFor(() => expect(output()).toBe(ABC[2][1]));
    await choose(user, 'Output Encoding', 'Base64');
    expect(output()).toBe('ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=');
    expect(slice).toHaveBeenCalledTimes(1);
  });

  it('calculates an HMAC of a file', async () => {
    const { user } = open({mode: 'hmac', hmacKeyText: 'Jefe' });
    const file = new File(['what do ya want for nothing?'], 'rfc.txt');
    await user.upload(fileInput(), file);
    await waitFor(() => expect(output()).toBe(HMAC_JEFE[2][1]));
  });
});

describe('outdated calculations', () => {
  it('keeps the result of the newest file when an older one finishes later', async () => {
    const { user } = open({});
    const slow = binaryFile([1, 2, 3], 'slow.bin');
    const finishSlow = holdReads(slow);
    await user.upload(fileInput(), slow);
    expect(isCalculating()).toBe(true);
    await user.upload(fileInput(), binaryFile([97, 98, 99], 'abc.txt'));
    await waitFor(() => expect(output()).toBe(ABC[2][1]));
    await finishSlow();
    expect(output()).toBe(ABC[2][1]);
  });

  it('ignores an older file that fails later', async () => {
    const { user } = open({});
    const slow = binaryFile([1, 2, 3], 'slow.bin');
    let fail: (reason: Error) => void = () => {};
    slow.slice = () => {
      const part = new Blob();
      part.arrayBuffer = () => new Promise((_, reject) => (fail = reject));
      return part;
    };
    await user.upload(fileInput(), slow);
    await user.upload(fileInput(), binaryFile([97, 98, 99], 'abc.txt'));
    await waitFor(() => expect(output()).toBe(ABC[2][1]));
    await act(async () => fail(new Error('disk error')));
    expect(output()).toBe(ABC[2][1]);
    expect(screen.queryByText('disk error')).toBeNull();
  });

  it('shows only the last of several algorithms picked during a calculation', async () => {
    const { user } = open({algorithm: 'MD5' });
    const file = binaryFile([97, 98, 99], 'abc.txt');
    const finish = holdReads(file);
    await user.upload(fileInput(), file);
    await choose(user, 'Algorithm', 'SHA-512');
    await choose(user, 'Algorithm', 'SHA-1');
    expect(isCalculating()).toBe(true);
    await finish();
    await waitFor(() => expect(output()).toBe(ABC[1][1]));
    expect(isCalculating()).toBe(false);
  });

  it('drops a calculation when the user removes the file or resets', async () => {
    const { user } = open({});
    for (const button of ['Remove file', 'Reset Tool']) {
      const file = binaryFile([97, 98, 99], 'abc.txt');
      const finish = holdReads(file);
      await user.upload(fileInput(), file);
      expect(isCalculating()).toBe(true);
      await user.click(screen.getByRole('button', { name: button }));
      expect(isCalculating()).toBe(false);
      expect(output()).toBe('');
      await finish();
      expect(output()).toBe('');
    }
  });
});

describe('results that no longer belong to the input', () => {
  const RFC_TEXT = 'what do ya want for nothing?';
  const keyInput = () => screen.getByPlaceholderText('Enter HMAC key...');
  const sha256 = (value: string) =>
    createHash('sha256').update(value).digest('hex');

  it.each<[string, (user: User) => unknown, string]>([
    [
      'algorithm',
      (user) => choose(user, 'Algorithm', 'SHA-512'),
      HMAC_JEFE[3][1],
    ],
    [
      'mode',
      (user) => user.click(screen.getByRole('button', { name: 'Hash' })),
      sha256(RFC_TEXT),
    ],
    [
      'key',
      () => fireEvent.change(keyInput(), { target: { value: 'other' } }),
      createHmac('sha256', 'other').update(RFC_TEXT).digest('hex'),
    ],
    [
      'key encoding',
      (user) => choose(user, 'Key Encoding', 'Base64'),
      createHmac('sha256', Buffer.from('Jefe', 'base64')).update(RFC_TEXT).digest('hex'),
    ],
  ])('hides the digest of a file as soon as the %s changes', async (_name, change, digest) => {
    const mac = HMAC_JEFE[2][1];
    const { user } = open({
      mode: 'hmac',
      hmacKeyText: 'Jefe',
      expectedMac: mac,
    });
    const file = new File([RFC_TEXT], 'rfc.txt');
    await user.upload(fileInput(), file);
    await waitFor(() => expect(output()).toBe(mac));
    expect(screen.getByText(/^Match/)).toBeTruthy();

    const finish = holdReads(file);
    await change(user);
    expect(isCalculating()).toBe(true);
    expect(copyButton().disabled).toBe(true);
    expect(screen.queryByText(/MAC verification/)).toBeNull();
    // Let the 300 ms wait for more typing pass
    await act(() => new Promise((done) => setTimeout(done, 400)));
    expect(isCalculating()).toBe(true);
    await finish();
    await waitFor(() => expect(output()).toBe(digest));
  });

  it('hides the digest of the previous file', async () => {
    const { user } = open({});
    await user.upload(fileInput(), binaryFile([1, 2, 3], 'first.bin'));
    await waitFor(() => expect(output()).toMatch(/^[0-9a-f]{64}$/));
    const second = binaryFile([97, 98, 99], 'abc.txt');
    const finish = holdReads(second);
    await user.upload(fileInput(), second);
    expect(isCalculating()).toBe(true);
    await finish();
    await waitFor(() => expect(output()).toBe(ABC[2][1]));
  });

  it('hides the digest of a long text while it is edited', async () => {
    const long = 'a'.repeat(100_000);
    open({ text: long });
    await waitFor(() => expect(output()).toBe(sha256(long)));
    fireEvent.change(input(), { target: { value: `${long}b` } });
    expect(isCalculating()).toBe(true);
    await waitFor(() => expect(output()).toBe(sha256(`${long}b`)));
  });

  it('follows every keystroke of a short text without a gap', () => {
    open({ text: '' });
    for (const text of ['a', 'ab', 'abc', 'ab']) {
      fireEvent.change(input(), { target: { value: text } });
      expect(output()).toBe(sha256(text));
    }
  });

  it('checks the MAC of a short text against the key just typed', () => {
    open({ mode: 'hmac', text: RFC_TEXT, hmacKeyText: 'Jefe', expectedMac: HMAC_JEFE[2][1] });
    expect(screen.getByText(/^Match/)).toBeTruthy();
    fireEvent.change(keyInput(), { target: { value: 'Jeff' } });
    expect(screen.queryByText(/^Match/)).toBeNull();
    expect(screen.getByText(/^Mismatch/)).toBeTruthy();
  });

  it('waits for a pause before it complains about a half typed key', async () => {
    open({ mode: 'hmac', text: 'abc', hmacKeyEncoding: 'hex', hmacKeyText: '0b' });
    fireEvent.change(keyInput(), { target: { value: '0b0' } });
    expect(output()).toBe('');
    expect(screen.queryByText(/^Invalid key encoding: /)).toBeNull();
    expect(await screen.findByText(/^Invalid key encoding: /)).toBeTruthy();
    expect(output()).toBe('');
  });
});

describe('sharing files', () => {
  it('refuses to share a file', async () => {
    const { user } = open({});
    await user.upload(fileInput(), binaryFile([1], 'a.bin'));
    await user.click(screen.getByTitle('Share State'));
    expect(toast.error).toHaveBeenCalledWith(
      'A file cannot be shared. Remove it to share the text and the settings.'
    );
    expect(screen.queryByRole('button', { name: 'Copy Link' })).toBeNull();
  });
});

describe('without a secure context', () => {
  it.each(ABC)('calculates %s without Web Crypto', async (algorithm, digest) => {
    vi.stubGlobal('crypto', {});
    open({ text: 'abc', algorithm });
    await waitFor(() => expect(output()).toBe(digest));
  });

  it('creates a random key when only crypto.subtle is missing', async () => {
    vi.stubGlobal('crypto', {
      getRandomValues: (bytes: Uint8Array) => bytes.fill(0xab),
    });
    const { user } = open({ mode: 'hmac' });
    await user.click(screen.getByRole('button', { name: 'Generate Random' }));
    expect(
      screen.getByPlaceholderText<HTMLInputElement>('Enter HMAC key...').value
    ).toBe('ab'.repeat(32));
  });

  it('says when there is no random source at all', async () => {
    vi.stubGlobal('crypto', {});
    const { user } = open({ mode: 'hmac' });
    await user.click(screen.getByRole('button', { name: 'Generate Random' }));
    expect(toast.error).toHaveBeenCalledWith('Failed to generate random key');
  });

  it('shows a general message for an unknown failure', async () => {
    vi.stubGlobal(
      'TextEncoder',
      class {
        encode() {
          throw 'broken';
        }
      }
    );
    open({ text: 'abc' });
    expect(await screen.findByText('Failed to calculate hash')).toBeTruthy();
  });
});

describe('share links', () => {
  async function sharedState(state: object, button: string) {
    const { user } = open(state);
    await user.click(screen.getByTitle('Share State'));
    await user.click(screen.getByRole('button', { name: button }));
    const link = new URL(await navigator.clipboard.readText());
    return decodeSharePayload<Record<string, unknown>>(
      link.hash.slice(3),
      'hash'
    );
  }

  it('leaves out the key and the expected MAC', async () => {
    const shared = await sharedState({
      mode: 'hmac',
      text: 'abc',
      hmacKeyText: 'secret',
      expectedMac: 'ff',
    }, 'Copy without secrets');
    expect(shared).toMatchObject({ mode: 'hmac', text: 'abc' });
    expect(shared).not.toHaveProperty('hmacKeyText');
    expect(shared).not.toHaveProperty('expectedMac');
  });

  it('includes the key only if the user chooses so', async () => {
    const shared = await sharedState(
      { mode: 'hmac', hmacKeyText: 'secret', expectedMac: 'ff' },
      'Copy with secrets'
    );
    expect(shared).toMatchObject({ mode: 'hmac', hmacKeyText: 'secret' });
    expect(shared).not.toHaveProperty('expectedMac');
  });

  it('does not mention a key that has no effect', async () => {
    const shared = await sharedState(
      { mode: 'hash', text: 'abc', hmacKeyText: 'secret' },
      'Copy Link'
    );
    expect(shared).toMatchObject({ mode: 'hash', text: 'abc' });
    expect(shared).not.toHaveProperty('hmacKeyText');
  });
});

describe('missing and invalid keys', () => {
  const key = () => screen.getByPlaceholderText('Enter HMAC key...');
  const settle = () => new Promise((done) => setTimeout(done, 400));

  it.each(['MD5', 'SHA-256'])('asks for a key instead of showing the plain %s hash', async (algorithm) => {
    open({ mode: 'hmac', text: 'abc', algorithm });
    const hint = screen.getByText('Enter a key to calculate the HMAC.');
    expect(key().getAttribute('aria-describedby')).toBe(hint.id);
    await settle();
    await waitFor(() => expect(output()).toBe(''));
    fireEvent.change(key(), { target: { value: 'k' } });
    await waitFor(() => expect(output()).toMatch(/^[0-9a-f]{32,64}$/));
    expect(screen.queryByText('Enter a key to calculate the HMAC.')).toBeNull();
    fireEvent.change(key(), { target: { value: '' } });
    await waitFor(() => expect(output()).toBe(''));
  });

  it.each([
    // Python: hmac.new(b' ', b'abc', ...)
    ['MD5', 'e0ed90cbb5a65569e3c24ee52d43444a'],
    ['SHA-256', '72da685abe867a6073f92ae604d44dc5d1d8da5d7b3b37024ec7f7dbb2fa8255'],
  ])('uses a space as a text key for %s', async (algorithm, mac) => {
    open({ mode: 'hmac', text: 'abc', hmacKeyText: ' ', algorithm });
    await waitFor(() => expect(output()).toBe(mac));
  });

  it.each([
    ['MD5', 'hex', 'zz'],
    ['SHA-256', 'hex', 'zz'],
    ['SHA-256', 'hex', '0x0b'],
    ['SHA-256', 'hex', '1g'],
    ['MD5', 'base64', '***'],
  ])('rejects the %s key in %s: %s', async (algorithm, hmacKeyEncoding, hmacKeyText) => {
    open({ mode: 'hmac', text: 'abc', algorithm, hmacKeyEncoding, hmacKeyText });
    expect(await screen.findByText(/^Invalid key encoding: /)).toBeTruthy();
    expect(output()).toBe('');
  });

  it('ignores spaces around a pasted hex key', async () => {
    open({
      mode: 'hmac',
      text: 'Hi There',
      hmacKeyEncoding: 'hex',
      hmacKeyText: ` ${'0B'.repeat(20)}\n`,
    });
    await waitFor(() => expect(output()).toBe(HMAC_BINARY_KEY[2][1]));
  });
});

describe('verification of Base64 values', () => {
  it.each(['base64', 'base64url'])('is case sensitive for %s', async (outputEncoding) => {
    open({ mode: 'hmac', text: 'abc', hmacKeyText: 'k', outputEncoding });
    // 32 bytes
    await waitFor(() => expect(output()).toMatch(/^[\w+/-]{43}=?$/));
    const expected = screen.getByPlaceholderText('Enter expected MAC to verify...');
    fireEvent.change(expected, { target: { value: ` ${output()} ` } });
    expect(screen.getByText(/^Match/)).toBeTruthy();
    fireEvent.change(expected, { target: { value: output().toLowerCase() } });
    expect(screen.getByText(/^Mismatch/)).toBeTruthy();
  });
});

describe('unusual input', () => {
  it('hashes text that is only white space', async () => {
    open({ text: ' ' });
    // Python: hashlib.sha256(b' ')
    await waitFor(() => expect(output()).toBe('36a9e7f1c95b82ffb99743e0c5c4ce95d83c9a430aac59f84ef3cbfab6145068'));
  });

  it('refuses files over 100 MB', async () => {
    const { user } = open({});
    const big = binaryFile([1], 'big.bin');
    const read = vi.spyOn(big, 'slice');
    Object.defineProperty(big, 'size', { value: 100 * 1024 * 1024 + 1 });
    await user.upload(fileInput(), big);
    expect(toast.error).toHaveBeenCalledWith(
      'File is too large. Maximum size is 100MB'
    );
    expect(read).not.toHaveBeenCalled();
    expect(screen.queryByText('big.bin')).toBeNull();

    const limit = binaryFile([97, 98, 99], 'limit.bin');
    Object.defineProperty(limit, 'size', { value: 100 * 1024 * 1024 });
    await user.upload(fileInput(), limit);
    await waitFor(() => expect(output()).toBe(ABC[2][1]));
  });

  it('reports a failed copy', async () => {
    const { user } = open({ text: 'abc' });
    await waitFor(() => expect(output()).toBe(ABC[2][1]));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await user.click(copyButton());
    expect(toast.error).toHaveBeenCalledWith('Unable to copy to clipboard.');
    expect(toast.success).not.toHaveBeenCalled();
  });
});
