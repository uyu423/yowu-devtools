import { fireEvent, screen, waitFor } from '@testing-library/react';
import { Toaster, toast } from 'sonner';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp';
import { FileInput, FileInputButton } from './FileInput';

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

function unreadableFile() {
  const file = textFile();
  file.text = () => Promise.reject(new Error('disk error'));
  return file;
}

function pendingFile() {
  const file = textFile();
  let finish!: (content: string) => void;
  file.text = () => new Promise((resolve) => (finish = resolve));
  return { file, finish: () => finish('done') };
}

const picker = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>('input[type="file"]')!;

describe('FileInput', () => {
  function renderInput(props: Partial<Parameters<typeof FileInput>[0]> = {}) {
    const onFileLoad = vi.fn();
    const view = renderApp(
      <>
        <Toaster />
        <FileInput onFileLoad={onFileLoad} {...props} />
      </>
    );
    return { onFileLoad, ...view };
  }
  const dropZone = () => screen.getByText('Drop a file here or click to browse');

  it('states the accepted types and the size limit', () => {
    renderInput({ accept: '.json,.txt', maxSize: 2 * 1024 * 1024 });
    expect(screen.getByText('Accepted: .json,.txt • Max 2MB')).toBeTruthy();
  });

  it('accepts all text files up to 10MB by default', () => {
    renderInput();
    expect(screen.getByText('All text files • Max 10MB')).toBeTruthy();
  });

  it('loads a chosen file and allows choosing the same file again', async () => {
    const { user, onFileLoad, container } = renderInput();
    await user.upload(picker(container), textFile());
    await waitFor(() =>
      expect(onFileLoad).toHaveBeenCalledWith('hello', 'notes.txt')
    );
    expect(
      await screen.findByText('File "notes.txt" loaded successfully')
    ).toBeTruthy();

    await user.upload(picker(container), textFile());
    await waitFor(() => expect(onFileLoad).toHaveBeenCalledTimes(2));
  });

  it('offers only accepted types in the file dialog', async () => {
    const { user, onFileLoad, container } = renderInput({ accept: '.json' });
    await user.upload(picker(container), textFile());
    expect(onFileLoad).not.toHaveBeenCalled();
    await user.upload(picker(container), textFile('{}', 'data.json'));
    await waitFor(() =>
      expect(onFileLoad).toHaveBeenCalledWith('{}', 'data.json')
    );
  });

  it('opens the file dialog when the area is clicked', async () => {
    const { user, container } = renderInput();
    const open = vi.spyOn(picker(container), 'click');
    await user.click(dropZone());
    expect(open).toHaveBeenCalledOnce();
  });

  it('loads the first dropped file', async () => {
    const { onFileLoad } = renderInput();
    expect(fireEvent.dragOver(dropZone())).toBe(false); // allows dropping
    fireEvent.drop(dropZone(), {
      dataTransfer: { files: [textFile('one', 'a.txt'), textFile('two', 'b.txt')] },
    });
    await waitFor(() => expect(onFileLoad).toHaveBeenCalledWith('one', 'a.txt'));
    expect(onFileLoad).toHaveBeenCalledOnce();
  });

  it.each([
    ['.json,application/json', new File(['{}'], 'DATA.JSON')],
    ['.json, application/json', new File(['{}'], 'data', { type: 'application/json' })],
    ['text/*', textFile()],
    ['*/*', new File(['{}'], 'data')],
  ])('with "%s" takes a matching dropped file', async (accept, file) => {
    const { onFileLoad } = renderInput({ accept });
    fireEvent.drop(dropZone(), { dataTransfer: { files: [file] } });
    await waitFor(() => expect(onFileLoad).toHaveBeenCalledOnce());
  });

  it.each([
    ['.json,application/json', 'photo.png', 'image/png'],
    ['.json', 'data.json.txt', 'text/plain'],
    ['text/*', 'photo.png', 'image/png'],
    ['.txt', 'txt', ''],
  ])('with "%s" refuses the dropped file %s', async (accept, name, type) => {
    const { onFileLoad } = renderInput({ accept });
    fireEvent.drop(dropZone(), {
      dataTransfer: { files: [new File(['x'], name, { type })] },
    });
    expect(
      await screen.findByText(`File type not supported. Accepted: ${accept}`)
    ).toBeTruthy();
    expect(onFileLoad).not.toHaveBeenCalled();
  });

  it.each(['{Enter}', ' '])('opens the file dialog with the key "%s"', async (key) => {
    const { user, container } = renderInput();
    const open = vi.spyOn(picker(container), 'click');
    await user.tab();
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: /Drop a file here/ })
    );
    await user.keyboard(key);
    expect(open).toHaveBeenCalledOnce();
  });

  it.each([
    [512 * 1024, '512KB'],
    [1.5 * 1024 * 1024, '1.5MB'],
    [100, '100B'],
  ])('states a limit of %i bytes as %s', async (maxSize, label) => {
    renderInput({ maxSize });
    expect(screen.getByText(`All text files • Max ${label}`)).toBeTruthy();
    const file = textFile();
    Object.defineProperty(file, 'size', { value: maxSize + 1 });
    fireEvent.drop(dropZone(), { dataTransfer: { files: [file] } });
    expect(
      await screen.findByText(`File is too large. Maximum size is ${label}`)
    ).toBeTruthy();
  });

  it('shows a file name with replacement patterns unchanged', async () => {
    renderInput();
    fireEvent.drop(dropZone(), {
      dataTransfer: { files: [textFile('x', 'a$&b.txt')] },
    });
    expect(
      await screen.findByText('File "a$&b.txt" loaded successfully')
    ).toBeTruthy();
  });

  it('highlights the area only while a file is over it', () => {
    renderInput();
    const area = dropZone().parentElement!;
    fireEvent.dragOver(area);
    expect(area.classList).toContain('border-blue-500');
    fireEvent.dragLeave(area);
    expect(area.classList).not.toContain('border-blue-500');
  });

  it('ignores a drop without files, such as dragged text', async () => {
    const { onFileLoad } = renderInput();
    fireEvent.drop(dropZone(), { dataTransfer: { files: [] } });
    await Promise.resolve();
    expect(onFileLoad).not.toHaveBeenCalled();
    expect(screen.queryByText('Loading file...')).toBeNull();
  });

  it('rejects a file above the limit and accepts one exactly at it', async () => {
    const limit = 1024 * 1024;
    const { onFileLoad } = renderInput({ maxSize: limit });
    fireEvent.drop(dropZone(), {
      dataTransfer: { files: [textFile('x'.repeat(limit + 1))] },
    });
    expect(
      await screen.findByText('File is too large. Maximum size is 1MB')
    ).toBeTruthy();
    expect(onFileLoad).not.toHaveBeenCalled();

    fireEvent.drop(dropZone(), {
      dataTransfer: { files: [textFile('x'.repeat(limit))] },
    });
    await waitFor(() => expect(onFileLoad).toHaveBeenCalledOnce());
  });

  it('reports an unreadable file and becomes usable again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { onFileLoad } = renderInput();
    fireEvent.drop(dropZone(), { dataTransfer: { files: [unreadableFile()] } });
    expect(await screen.findByText('Failed to read file')).toBeTruthy();
    expect(onFileLoad).not.toHaveBeenCalled();
    expect(dropZone()).toBeTruthy();
  });

  it('shows progress while the file is being read', async () => {
    const { onFileLoad } = renderInput();
    const { file, finish } = pendingFile();
    fireEvent.drop(dropZone(), { dataTransfer: { files: [file] } });
    expect(await screen.findByText('Loading file...')).toBeTruthy();
    finish();
    await waitFor(() => expect(screen.queryByText('Loading file...')).toBeNull());
    expect(onFileLoad).toHaveBeenCalledWith('done', 'notes.txt');
  });

  it('does nothing when disabled', async () => {
    const { user, onFileLoad, container } = renderInput({ disabled: true });
    const open = vi.spyOn(picker(container), 'click');
    const area = dropZone().parentElement!;
    fireEvent.dragOver(area);
    expect(area.classList).not.toContain('border-blue-500');
    fireEvent.drop(area, { dataTransfer: { files: [textFile()] } });
    await user.click(area);
    expect(open).not.toHaveBeenCalled();
    expect(onFileLoad).not.toHaveBeenCalled();
    expect(picker(container).disabled).toBe(true);
  });
});

describe('FileInputButton', () => {
  function renderButton(
    props: Partial<Parameters<typeof FileInputButton>[0]> = {}
  ) {
    const onFileLoad = vi.fn();
    const view = renderApp(
      <>
        <Toaster />
        <FileInputButton onFileLoad={onFileLoad} {...props} />
      </>
    );
    return { onFileLoad, ...view };
  }

  it('opens the file dialog and loads the chosen file', async () => {
    const { user, onFileLoad, container } = renderButton();
    const open = vi.spyOn(picker(container), 'click');
    await user.click(screen.getByRole('button', { name: 'Choose File' }));
    expect(open).toHaveBeenCalledOnce();

    await user.upload(picker(container), textFile());
    await waitFor(() =>
      expect(onFileLoad).toHaveBeenCalledWith('hello', 'notes.txt')
    );
    expect(
      await screen.findByText('File "notes.txt" loaded successfully')
    ).toBeTruthy();
  });

  it('uses its children as the label and can be disabled', () => {
    renderButton({ children: 'Import presets', disabled: true });
    const button = screen.getByRole<HTMLButtonElement>('button', {
      name: 'Import presets',
    });
    expect(button.disabled).toBe(true);
  });

  it('ignores a cancelled file dialog', () => {
    const { onFileLoad, container } = renderButton();
    fireEvent.change(picker(container), { target: { files: [] } });
    expect(onFileLoad).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Choose File' })).toBeTruthy();
  });

  it('rejects a file above the limit', async () => {
    const limit = 1024 * 1024;
    const { user, onFileLoad, container } = renderButton({ maxSize: limit });
    await user.upload(picker(container), textFile('x'.repeat(limit + 1)));
    expect(
      await screen.findByText('File is too large. Maximum size is 1MB')
    ).toBeTruthy();
    expect(onFileLoad).not.toHaveBeenCalled();
  });

  it('is blocked while reading and recovers after a failure', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { user, onFileLoad, container } = renderButton();
    const { file, finish } = pendingFile();
    await user.upload(picker(container), file);
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Loading...' })
        .disabled
    ).toBe(true);
    finish();
    await screen.findByRole('button', { name: 'Choose File' });
    expect(onFileLoad).toHaveBeenCalledOnce();

    await user.upload(picker(container), unreadableFile());
    expect(await screen.findByText('Failed to read file')).toBeTruthy();
    expect(onFileLoad).toHaveBeenCalledOnce();
  });
});
