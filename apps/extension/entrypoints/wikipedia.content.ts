import {
  ARTICLE_EXTRACTION_REQUEST,
  extractVisibleArticleParagraphs,
  type ArticleExtractionDiagnostics,
  type ArticleExtractionResponse,
} from '../src/article/extract-paragraphs';
import { insertQuizButtons } from '../src/article/insert-quiz-buttons';
import { showQuizMaterialPanel } from '../src/article/quiz-material-panel';
import { chromePromptProvider } from '../src/ai/chrome-prompt-provider';
import { buildImmediateQuizPrompt } from '../src/ai/prompts/immediate-quiz';
import { immediateQuizConstraint, immediateQuizSchema } from '../src/ai/schemas/immediate-quiz';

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
      const paragraphTexts = unit.map((paragraphId) => paragraphElements.get(paragraphId)?.textContent?.trim() ?? '');
      showQuizMaterialPanel(document, paragraphTexts, target, async (report, signal) => {
        report('Checking Prompt API availability…');
        const availability = await chromePromptProvider.getAvailability();
        report(`Prompt API availability: ${availability}. Creating model session…`);
        const raw = await chromePromptProvider.generate(buildImmediateQuizPrompt(paragraphTexts), {
          signal,
          responseConstraint: immediateQuizConstraint,
          onStatus: (status) => report(`Prompt API: ${status}…`),
          onDownloadProgress: (percent) => report(`Downloading on-device model: ${percent}%`),
        });
        report('Model response received. Parsing JSON…');
        const parsed: unknown = JSON.parse(raw);
        report('Checking response against quiz schema…');
        const result = immediateQuizSchema.safeParse(parsed);
        if (!result.success) {
          const details = result.error.issues.map((issue) => `${issue.path.join('.') || 'quiz'}: ${issue.message}`).join('; ');
          throw new Error(`Invalid quiz output (${details}). Try again.`);
        }
        report('Quiz validated.');
        return result.data;
      });
    });
  },
});
