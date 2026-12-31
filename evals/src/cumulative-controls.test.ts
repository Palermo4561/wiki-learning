import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { insertCumulativeControls } from '../../apps/extension/src/article/cumulative-controls';

describe('cumulative controls placement', () => {
  it('places controls after the whole article header', () => {
    const dom = new JSDOM(
      '<header><h1 id="firstHeading">Article</h1><nav>Header tools</nav></header><main>Article body</main>',
    );
    const controls = dom.window.document.createElement('div');
    expect(insertCumulativeControls(dom.window.document, controls)).toBe(true);
    expect(dom.window.document.querySelector('header')?.nextElementSibling).toBe(controls);
  });
});
