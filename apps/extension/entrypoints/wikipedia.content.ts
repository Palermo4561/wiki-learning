import {
  ARTICLE_EXTRACTION_REQUEST,
  extractVisibleArticleParagraphs,
  type ArticleExtractionDiagnostics,
  type ArticleExtractionResponse,
} from '../src/article/extract-paragraphs';
import { insertQuizButtons } from '../src/article/insert-quiz-buttons';

export default defineContentScript({
  matches: ['https://en.wikipedia.org/wiki/*'],
  main() {
    const paragraphElements = new Map<string, HTMLParagraphElement>();
    const unitsByButtonId = new Map<string, string[]>();
    browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (sender.id !== browser.runtime.id || !message || typeof message !== 'object') return false;
      if (!('type' in message)) return false;

      if (message.type === 'wiki-learning:insert-paragraph-buttons:v1') {
        const units: string[][] = 'units' in message && Array.isArray(message.units)
          ? (message.units as unknown[]).filter((unit): unit is string[] => Array.isArray(unit) && unit.every((id) => typeof id === 'string'))
          : [];
        unitsByButtonId.clear();
        for (const unit of units) if (unit.length) unitsByButtonId.set(unit[unit.length - 1]!, unit);
        const inserted = insertQuizButtons(paragraphElements, units, document);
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
    document.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof HTMLButtonElement)) return;
      const id = target.dataset.wikiLearningButtonFor;
      if (!id) return;
      const unit = unitsByButtonId.get(id) ?? [id];
      let panel = document.querySelector<HTMLElement>('[data-wiki-learning-panel]');
      if (!panel) {
        panel = document.createElement('section');
        panel.dataset.wikiLearningPanel = 'true';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', 'Quiz material');
        Object.assign(panel.style, { position:'fixed', right:'20px', bottom:'20px', zIndex:'2147483647', width:'min(420px, calc(100vw - 40px))', maxHeight:'60vh', overflow:'auto', padding:'16px', background:'white', color:'#202122', border:'1px solid #a7a9ac', boxShadow:'0 4px 18px #0003', font:'15px/1.5 system-ui,sans-serif' });
        document.documentElement.append(panel);
      }
      const close = document.createElement('button');
      close.type = 'button'; close.textContent = 'Close'; close.addEventListener('click', () => panel?.remove());
      panel.replaceChildren(close, ...unit.map((paragraphId) => {
        const p = document.createElement('p');
        p.textContent = paragraphElements.get(paragraphId)?.textContent?.trim() ?? '';
        return p;
      }));
      close.focus();
    });
  },
});
