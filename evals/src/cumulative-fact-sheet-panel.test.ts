import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { showCumulativeFactSheetPanel } from '../../apps/extension/src/article/cumulative-fact-sheet-panel';

describe('cumulative fact-sheet panel', () => {
  it('shows stored facts and source IDs in a closable shadow panel', () => {
    const dom = new JSDOM('<button>View cumulative facts</button>');
    const anchor = dom.window.document.querySelector('button') as HTMLButtonElement;
    showCumulativeFactSheetPanel(dom.window.document, anchor, [
      {
        partitionId: 'p2',
        factSheet: {
          facts: [{ statement: 'The Bode flows through the Harz.', sourceParagraphIds: ['p2'] }],
        },
      },
    ]);
    const host = dom.window.document.querySelector<HTMLElement>('[data-cumulative-facts-panel]');
    expect(host?.parentElement).toBe(dom.window.document.body);
    expect(host?.style.position).toBe('fixed');
    expect(host?.shadowRoot?.textContent).toContain('The Bode flows through the Harz.');
    expect(host?.shadowRoot?.textContent).toContain('p2');
    host?.shadowRoot?.querySelector('button')?.click();
    expect(dom.window.document.querySelector('[data-cumulative-facts-panel]')).toBeNull();
  });
});
