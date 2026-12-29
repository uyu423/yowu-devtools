import { fireEvent, screen, waitFor } from '@testing-library/react';
import { Toaster, toast } from 'sonner';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { useFileLoader, type FileSource } from '../useFileLoader';

// jsdom does not implement Blob.text()
Blob.prototype.text ??= function (this: Blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(this);
  });
};

// Sonner replays visible toasts to the next test's Toaster
afterEach(() => void toast.dismiss());

const textFile = (content = 'hello', name = 'notes.txt') =>
  new File([content], name, { type: 'text/plain' });

function Loader(source: FileSource) {
  const { inputRef, isLoading, limits, onChoose, onDrop } =
    useFileLoader(source);
  return (
    <div data-testid="area" onDrop={onDrop}>
      <input
        ref={inputRef}
        type="file"
        aria-label="File"
        accept={source.accept}
        onChange={onChoose}
      />
      <p>{limits}</p>
      {isLoading && <p>Loading</p>}
    </div>
  );
}

function renderLoader(source: FileSource = {}) {
  const onLoad = vi.fn();
  const view = renderApp(
    <>
      <Toaster />
      <Loader onLoad={onLoad} {...source} />
    </>
  );
  return { onLoad, ...view };
}
const picker = () => screen.getByLabelText<HTMLInputElement>('File');
const drop = (...files: File[]) =>
  fireEvent.drop(screen.getByTestId('area'), { dataTransfer: { files } });

describe('useFileLoader', () => {
  it('states the accepted types and the size limit', () => {
    renderLoader({ accept: '.json,.txt', maxSize: 2 * 1024 * 1024 });
    expect(screen.getByText('Accepted: .json,.txt • Max 2MB')).toBeTruthy();
  });

  it('accepts all text files up to 10MB by default', () => {
    renderLoader();
    expect(screen.getByText('All text files • Max 10MB')).toBeTruthy();
  });

  it('loads a chosen file and allows choosing the same file again', async () => {
    const { user, onLoad } = renderLoader();
    await user.upload(picker(), textFile());
    await waitFor(() => expect(onLoad).toHaveBeenCalledWith('hello', 'notes.txt'));
    expect(
      await screen.findByText('File "notes.txt" loaded successfully')
    ).toBeTruthy();
    await user.upload(picker(), textFile());
    await waitFor(() => expect(onLoad).toHaveBeenCalledTimes(2));
  });

  it('hands over the file itself, also a binary one, without reading it', () => {
    const onFile = vi.fn();
    const { onLoad } = renderLoader({ onFile, maxSize: 3 });
    expect(screen.getByText('All files • Max 3B')).toBeTruthy();
    const file = new File([new Uint8Array([0, 255, 128])], 'raw.bin');
    const read = vi.spyOn(file, 'text');
    drop(file);
    expect(onFile.mock.calls).toEqual([[file]]);
    expect(read).not.toHaveBeenCalled();
    drop(new File(['four'], 'big.bin'));
    expect(onFile).toHaveBeenCalledOnce();
    expect(onLoad).not.toHaveBeenCalled();
  });

  it('loads only the first of several dropped files', async () => {
    const { onLoad } = renderLoader();
    drop(textFile('one', 'a.txt'), textFile('two', 'b.txt'));
    await waitFor(() => expect(onLoad).toHaveBeenCalledWith('one', 'a.txt'));
    expect(onLoad).toHaveBeenCalledOnce();
  });

  it.each([
    ['.json,application/json', new File(['{}'], 'DATA.JSON')],
    ['.json, application/json', new File(['{}'], 'data', { type: 'application/json' })],
    ['text/*', textFile()],
    ['*/*', new File(['{}'], 'data')],
  ])('with "%s" takes a matching dropped file', async (accept, file) => {
    const { onLoad } = renderLoader({ accept });
    drop(file);
    await waitFor(() => expect(onLoad).toHaveBeenCalledOnce());
  });

  it.each([
    ['.json,application/json', 'photo.png', 'image/png'],
    ['.json', 'data.json.txt', 'text/plain'],
    ['text/*', 'photo.png', 'image/png'],
    ['.txt', 'txt', ''],
  ])('with "%s" refuses the dropped file %s', async (accept, name, type) => {
    const { onLoad } = renderLoader({ accept });
    drop(new File(['x'], name, { type }));
    expect(
      await screen.findByText(`File type not supported. Accepted: ${accept}`)
    ).toBeTruthy();
    expect(onLoad).not.toHaveBeenCalled();
  });

  it.each([
    [512 * 1024, '512KB'],
    [1.5 * 1024 * 1024, '1.5MB'],
    [100, '100B'],
  ])('takes a file of %i bytes, the limit %s, but no larger one', async (maxSize, label) => {
    const { onLoad } = renderLoader({ maxSize });
    expect(screen.getByText(`All text files • Max ${label}`)).toBeTruthy();
    drop(textFile('x'.repeat(maxSize + 1)));
    expect(
      await screen.findByText(`File is too large. Maximum size is ${label}`)
    ).toBeTruthy();
    expect(onLoad).not.toHaveBeenCalled();
    drop(textFile('x'.repeat(maxSize)));
    await waitFor(() => expect(onLoad).toHaveBeenCalledOnce());
  });

  it('shows a file name with replacement patterns unchanged', async () => {
    renderLoader();
    drop(textFile('x', 'a$&b.txt'));
    expect(
      await screen.findByText('File "a$&b.txt" loaded successfully')
    ).toBeTruthy();
  });

  it('ignores a cancelled dialog and a drop without files', async () => {
    const { onLoad } = renderLoader();
    fireEvent.change(picker(), { target: { files: [] } });
    drop();
    await Promise.resolve();
    expect(onLoad).not.toHaveBeenCalled();
    expect(screen.queryByText('Loading')).toBeNull();
  });

  it('reports an unreadable file and becomes usable again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { onLoad } = renderLoader();
    const file = textFile();
    file.text = () => Promise.reject(new Error('disk error'));
    drop(file);
    expect(await screen.findByText('Failed to read file')).toBeTruthy();
    expect(onLoad).not.toHaveBeenCalled();
    expect(screen.queryByText('Loading')).toBeNull();
  });

  it('is loading while the file is being read', async () => {
    const { onLoad } = renderLoader();
    const file = textFile();
    let finish!: (content: string) => void;
    file.text = () => new Promise((resolve) => (finish = resolve));
    drop(file);
    expect(await screen.findByText('Loading')).toBeTruthy();
    finish('done');
    await waitFor(() => expect(screen.queryByText('Loading')).toBeNull());
    expect(onLoad).toHaveBeenCalledWith('done', 'notes.txt');
  });
});
