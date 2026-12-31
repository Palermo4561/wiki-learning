export const WIKIPEDIA_CONTENT_SCRIPT_PATH = '/content-scripts/wikipedia.js';

export function isMissingContentScriptReceiver(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /could not establish connection|receiving end does not exist|no receiving end/iu.test(
    message,
  );
}

export async function sendArticleExtractionRequest(
  tabId: number,
  request: { type: string },
  sendMessage: (tabId: number, request: { type: string }) => Promise<unknown>,
  injectContentScript: () => Promise<void>,
): Promise<unknown> {
  let response: unknown;
  try {
    response = await sendMessage(tabId, request);
  } catch (error) {
    if (!isMissingContentScriptReceiver(error)) throw error;
  }

  // A stale listener ignores the versioned request and resolves without a response.
  if (response !== undefined) return response;
  await injectContentScript();
  return sendMessage(tabId, request);
}
