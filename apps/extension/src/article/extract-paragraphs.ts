const excludedAncestorSelector = [
  'table',
  'figure',
  'aside',
  '.infobox',
  '.navbox',
  '.vertical-navbox',
  '.metadata',
  '.mw-references-wrap',
  '.references',
  '.reflist',
  '.hatnote',
  '.noprint',
  '.mw-editsection',
  '.mw-cite-backlink',
  'nav',
  '#toc',
  '#catlinks',
  '[role="navigation"]',
  'script',
  'style',
  'template',
].join(',');

export interface ExtractedParagraph {
  id: string;
  sectionId: string;
  sectionHeading: string;
  text: string;
}

export interface ExtractedArticle {
  title: string;
  paragraphs: ExtractedParagraph[];
}

export interface ArticleExtractionDiagnostics {
  title: string;
  totalParagraphs: number;
  sections: Array<{
    id: string;
    heading: string;
    paragraphCount: number;
  }>;
}

export const ARTICLE_EXTRACTION_REQUEST = 'wiki-learning:extract-article:v2';

export type ArticleExtractionResponse =
  | { ok: true; article: ExtractedArticle; diagnostics: ArticleExtractionDiagnostics }
  | { ok: false; error: string };

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/gu, ' ').trim();
}

function isSelectedMainNamespace(document: Document): boolean {
  const mainTab = document.querySelector('#ca-nstab-main');
  if (!mainTab) return false;
  return (
    mainTab.matches('.selected, [aria-current="page"]') ||
    mainTab.querySelector('.selected, [aria-current="page"]') !== null
  );
}

function isHidden(element: Element, root: Element, document: Document): boolean {
  let current: Element | null = element;
  while (current) {
    if (current.hasAttribute('hidden') || current.getAttribute('aria-hidden') === 'true')
      return true;
    const style = document.defaultView?.getComputedStyle(current);
    if (
      style?.display === 'none' ||
      style?.visibility === 'hidden' ||
      style?.visibility === 'collapse'
    ) {
      return true;
    }
    if (current === root) break;
    current = current.parentElement;
  }
  return false;
}

function isExcluded(element: Element, root: Element): boolean {
  const excludedAncestor = element.closest(excludedAncestorSelector);
  return excludedAncestor !== null && excludedAncestor !== root;
}

function readText(element: Element): string {
  const clone = element.cloneNode(true) as Element;
  clone
    .querySelectorAll('.reference, .mw-ref, .mw-cite-backlink, .mw-editsection, .noprint')
    .forEach((node) => node.remove());
  return normalizeWhitespace(clone.textContent ?? '');
}

export function extractVisibleArticleParagraphs(
  document: Document,
  onParagraphElement?: (id: string, element: HTMLParagraphElement) => void,
): ExtractedArticle {
  if (!isSelectedMainNamespace(document)) {
    throw new Error('The current page is not an English Wikipedia article in the main namespace.');
  }

  const root =
    document.querySelector('#mw-content-text .mw-parser-output') ??
    document.querySelector('main .mw-parser-output') ??
    document.querySelector('#mw-content-text');
  if (!root) throw new Error('Could not find the rendered Wikipedia article body.');

  const title = normalizeWhitespace(
    document.querySelector('#firstHeading')?.textContent ?? document.title,
  );
  const paragraphs: ExtractedParagraph[] = [];
  let currentSectionId = '0';
  let currentSectionHeading = 'Lead section';
  let fallbackSectionIndex = 0;

  const orderedElements = root.querySelectorAll('h1, h2, h3, h4, h5, h6, p');
  for (const element of orderedElements) {
    if (isExcluded(element, root) || isHidden(element, root, document)) continue;

    if (/^H[1-6]$/u.test(element.tagName)) {
      const heading = readText(element);
      if (!heading) continue;
      fallbackSectionIndex += 1;
      const sectionOwner = element.closest('[data-mw-section-id]');
      currentSectionId =
        sectionOwner?.getAttribute('data-mw-section-id') ??
        element.getAttribute('data-mw-section-id') ??
        `heading-${fallbackSectionIndex}`;
      currentSectionHeading = heading;
      continue;
    }

    const text = readText(element);
    if (!text) continue;
    const id = `paragraph-${String(paragraphs.length + 1).padStart(4, '0')}`;
    paragraphs.push({
      id,
      sectionId: currentSectionId,
      sectionHeading: currentSectionHeading,
      text,
    });
    onParagraphElement?.(id, element as HTMLParagraphElement);
  }

  return { title, paragraphs };
}

export function getArticleExtractionDiagnostics(document: Document): ArticleExtractionDiagnostics {
  const article = extractVisibleArticleParagraphs(document);
  const sectionCounts = new Map<string, ArticleExtractionDiagnostics['sections'][number]>();

  for (const paragraph of article.paragraphs) {
    const section = sectionCounts.get(paragraph.sectionId);
    if (section) {
      section.paragraphCount += 1;
    } else {
      sectionCounts.set(paragraph.sectionId, {
        id: paragraph.sectionId,
        heading: paragraph.sectionHeading,
        paragraphCount: 1,
      });
    }
  }

  return {
    title: article.title,
    totalParagraphs: article.paragraphs.length,
    sections: [...sectionCounts.values()],
  };
}
