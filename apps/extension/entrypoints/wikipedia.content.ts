import {
  ARTICLE_EXTRACTION_REQUEST,
  getArticleExtractionDiagnostics,
  type ArticleExtractionResponse,
} from '../src/article/extract-paragraphs';

export default defineContentScript({
  matches: ['https://en.wikipedia.org/wiki/*'],
  main() {
    browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (sender.id !== browser.runtime.id || !message || typeof message !== 'object') return false;
      if (!('type' in message) || message.type !== ARTICLE_EXTRACTION_REQUEST) return false;

      try {
        const response: ArticleExtractionResponse = {
          ok: true,
          diagnostics: getArticleExtractionDiagnostics(document),
        };
        sendResponse(response);
      } catch (error) {
        const response: ArticleExtractionResponse = {
          ok: false,
          error: error instanceof Error ? error.message : 'Article extraction failed.',
        };
        sendResponse(response);
      }
      return false;
    });
  },
});
