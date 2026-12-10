import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyText } from './clipboard';

describe('copyText', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document, 'execCommand');
  });

  const withExecCommand = (result: boolean) => {
    const exec = vi.fn(() => result);
    Object.defineProperty(document, 'execCommand', { value: exec, configurable: true });
    return exec;
  };

  it('still copies over plain http, where the clipboard API is missing', async () => {
    vi.stubGlobal('navigator', {});
    const exec = withExecCommand(true);
    await expect(copyText('http://10.0.0.5:5173/evenements/summit')).resolves.toBe(true);
    expect(exec).toHaveBeenCalledWith('copy');
    expect(document.querySelector('textarea')).toBeNull();
  });

  it('uses the clipboard API when there is one', async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    await expect(copyText('x')).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('x');
  });

  it('says when nothing worked', async () => {
    vi.stubGlobal('navigator', {});
    withExecCommand(false);
    await expect(copyText('x')).resolves.toBe(false);
  });
});
