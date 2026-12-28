export const WIKIPEDIA_CONTENT_SCRIPT_PATH = '/content-scripts/wikipedia.js';

export function isMissingContentScriptReceiver(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /could not establish connection|receiving end does not exist|no receiving end/iu.test(message);
}

export async function sendArticleExtractionRequest(
  tabId: number,
  request: { type: string },
  sendMessage: (tabId: number, request: { type: string }) => Promise<unknown>,
  injectContentScript: () => Promise<void>,
): Promise<unknown> {
  try {
    return await sendMessage(tabId, request);
  } catch (error) {
    if (!isMissingContentScriptReceiver(error)) throw error;
    await injectContentScript();
    return sendMessage(tabId, request);
  }
}
