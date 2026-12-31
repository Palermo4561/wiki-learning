import { describe, expect, it, vi } from 'vitest';
import { sendArticleExtractionRequest } from '../../apps/extension/src/article/content-script-messaging';

type SendMessage = (tabId: number, request: { type: string }) => Promise<unknown>;
type InjectContentScript = () => Promise<void>;

describe('sendArticleExtractionRequest', () => {
  it('injects the content script and retries when the tab has no listener yet', async () => {
    const sendMessage = vi
      .fn<SendMessage>()
      .mockRejectedValueOnce(
        new Error('Could not establish connection. Receiving end does not exist.'),
      )
      .mockResolvedValueOnce({ ok: true });
    const injectContentScript = vi.fn<InjectContentScript>().mockResolvedValue(undefined);

    await expect(
      sendArticleExtractionRequest(42, { type: 'inspect' }, sendMessage, injectContentScript),
    ).resolves.toEqual({ ok: true });

    expect(injectContentScript).toHaveBeenCalledOnce();
    expect(sendMessage).toHaveBeenCalledTimes(2);
  });

  it('does not inject for unrelated messaging errors', async () => {
    const sendMessage = vi
      .fn<SendMessage>()
      .mockRejectedValue(new Error('Extension context invalidated.'));
    const injectContentScript = vi.fn<InjectContentScript>().mockResolvedValue(undefined);

    await expect(
      sendArticleExtractionRequest(42, { type: 'inspect' }, sendMessage, injectContentScript),
    ).rejects.toThrow('Extension context invalidated.');

    expect(injectContentScript).not.toHaveBeenCalled();
  });

  it('injects once when a stale listener does not answer the versioned request', async () => {
    const sendMessage = vi
      .fn<SendMessage>()
      .mockResolvedValueOnce(undefined)
      .mockResolvedValueOnce({ ok: true });
    const injectContentScript = vi.fn<InjectContentScript>().mockResolvedValue(undefined);

    await expect(
      sendArticleExtractionRequest(42, { type: 'inspect-v2' }, sendMessage, injectContentScript),
    ).resolves.toEqual({ ok: true });
    expect(injectContentScript).toHaveBeenCalledOnce();
    expect(sendMessage).toHaveBeenCalledTimes(2);
  });
});
