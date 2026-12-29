import {
  ARTICLE_EXTRACTION_REQUEST,
  extractVisibleArticleParagraphs,
  type ArticleExtractionDiagnostics,
  type ArticleExtractionResponse,
} from '../src/article/extract-paragraphs';

export default defineContentScript({
  matches: ['https://en.wikipedia.org/wiki/*'],
  main() {
    browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (sender.id !== browser.runtime.id || !message || typeof message !== 'object') return false;
      if (!('type' in message) || message.type !== ARTICLE_EXTRACTION_REQUEST) return false;

      try {
        const article = extractVisibleArticleParagraphs(document);
        const sectionCounts = new Map<string, ArticleExtractionDiagnostics['sections'][number]>();
        for (const paragraph of article.paragraphs) {
          const section = sectionCounts.get(paragraph.sectionId);
          if (section) section.paragraphCount += 1;
          else sectionCounts.set(paragraph.sectionId, {
            id: paragraph.sectionId,
            heading: paragraph.sectionHeading,
            paragraphCount: 1,
          });
        }
        const response: ArticleExtractionResponse = {
          ok: true,
          article,
          diagnostics: {
            title: article.title,
            totalParagraphs: article.paragraphs.length,
            sections: [...sectionCounts.values()],
          },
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
