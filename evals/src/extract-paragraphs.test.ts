import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  extractVisibleArticleParagraphs,
  getArticleExtractionDiagnostics,
} from '../../apps/extension/src/article/extract-paragraphs';

function articleDocument(body: string): Document {
  return new JSDOM(`<!doctype html><html><head><title>Example</title></head><body>
    <div id="ca-nstab-main" class="selected"></div>
    <h1 id="firstHeading">Example article</h1>
    <div id="mw-content-text"><div class="mw-parser-output">${body}</div></div>
  </body></html>`).window.document;
}

describe('extractVisibleArticleParagraphs', () => {
  it('keeps visible inline prose, removes citation markers, and respects heading boundaries', () => {
    const document = articleDocument(`
      <p>Lead paragraph with <a href="#">meaningful inline text</a><sup class="reference">[1]</sup>.</p>
      <div class="mw-heading" data-mw-section-id="2"><h2>History <span class="mw-editsection">edit</span></h2></div>
      <p>History paragraph.</p>
      <h3>Subsection</h3><p>Subsection paragraph.</p>
      <div class="mw-references-wrap"><p>Reference list text.</p></div>
    `);

    const article = extractVisibleArticleParagraphs(document);

    expect(article.title).toBe('Example article');
    expect(article.paragraphs).toEqual([
      {
        id: 'paragraph-0001',
        sectionId: '0',
        sectionHeading: 'Lead section',
        text: 'Lead paragraph with meaningful inline text.',
      },
      {
        id: 'paragraph-0002',
        sectionId: '2',
        sectionHeading: 'History',
        text: 'History paragraph.',
      },
      {
        id: 'paragraph-0003',
        sectionId: 'heading-2',
        sectionHeading: 'Subsection',
        text: 'Subsection paragraph.',
      },
    ]);
  });

  it('excludes prose inside infoboxes, tables, navigation, and hidden elements', () => {
    const document = articleDocument(`
      <p>Visible article prose.</p>
      <aside><p>Sidebar text.</p></aside>
      <div class="infobox"><p>Infobox text.</p></div>
      <table><tbody><tr><td><p>Table text.</p></td></tr></tbody></table>
      <nav><p>Navigation text.</p></nav>
      <div hidden><p>Hidden text.</p></div>
    `);

    expect(extractVisibleArticleParagraphs(document).paragraphs.map(({ text }) => text)).toEqual([
      'Visible article prose.',
    ]);
  });

  it('returns paragraph and per-section counts without returning paragraph text', () => {
    const document = articleDocument(`
      <p>First lead paragraph.</p><p>Second lead paragraph.</p>
      <h2 data-mw-section-id="4">Background</h2><p>Background paragraph.</p>
    `);

    expect(getArticleExtractionDiagnostics(document)).toEqual({
      title: 'Example article',
      totalParagraphs: 3,
      sections: [
        { id: '0', heading: 'Lead section', paragraphCount: 2 },
        { id: '4', heading: 'Background', paragraphCount: 1 },
      ],
    });
  });

  it('rejects a page without the selected main-namespace tab', () => {
    const document = new JSDOM(
      '<!doctype html><html><body><div class="mw-parser-output"><p>Text</p></div></body></html>',
    ).window.document;

    expect(() => extractVisibleArticleParagraphs(document)).toThrow(
      'not an English Wikipedia article',
    );
  });
});
