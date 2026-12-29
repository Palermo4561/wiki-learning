import {
  ARTICLE_EXTRACTION_REQUEST,
  extractVisibleArticleParagraphs,
  type ArticleExtractionDiagnostics,
  type ArticleExtractionResponse,
} from '../src/article/extract-paragraphs';

export default defineContentScript({
  matches: ['https://en.wikipedia.org/wiki/*'],
  main() {
    const paragraphElements = new Map<string, HTMLParagraphElement>();
    browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (sender.id !== browser.runtime.id || !message || typeof message !== 'object') return false;
      if (!('type' in message)) return false;

      if (message.type === 'wiki-learning:insert-paragraph-buttons:v1') {
        const ids: string[] = 'paragraphIds' in message && Array.isArray(message.paragraphIds)
          ? (message.paragraphIds as unknown[]).filter((id: unknown): id is string => typeof id === 'string')
          : [];
        let inserted = 0;
        for (const id of ids) {
          const paragraph = paragraphElements.get(id);
          if (!paragraph || paragraph.nextElementSibling?.matches(`[data-wiki-learning-button-for="${CSS.escape(id)}"]`)) continue;
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = 'Generate quiz';
          button.dataset.wikiLearningButtonFor = id;
          paragraph.insertAdjacentElement('afterend', button);
          inserted += 1;
        }
        sendResponse({ ok: true, inserted });
        return false;
      }
      if (message.type !== ARTICLE_EXTRACTION_REQUEST) return false;

      try {
        paragraphElements.clear();
        const article = extractVisibleArticleParagraphs(document, (id, element) => paragraphElements.set(id, element));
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
