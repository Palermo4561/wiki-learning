import type { CumulativeFactSheetEntry } from './cumulative-fact-sheet-store';
export function showCumulativeFactSheetPanel(
  document: Document,
  anchor: HTMLButtonElement,
  entries: readonly CumulativeFactSheetEntry[],
): void {
  document.querySelector('[data-cumulative-facts-panel]')?.remove();
  const host = document.createElement('div');
  host.dataset.cumulativeFactsPanel = 'true';
  const rect = anchor.getBoundingClientRect();
  host.style.cssText = `position:fixed;z-index:2147483647;top:${Math.min(rect.bottom + 8, (document.defaultView?.innerHeight ?? 800) - 24)}px;left:${Math.max(8, Math.min(rect.left, (document.defaultView?.innerWidth ?? 1200) - 368))}px;width:min(360px,calc(100vw - 16px));max-height:70vh;overflow:auto`;
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent =
    ':host{all:initial;display:block}section{margin:12px 0;padding:16px;background:white;color:#202122;border:1px solid #a7a9ac;font:14px/1.5 system-ui,sans-serif}button{font:inherit}';
  const panel = document.createElement('section');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Cumulative quiz facts');
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  close.addEventListener('click', () => host.remove());
  panel.append(close);
  for (const entry of entries) {
    const group = document.createElement('section');
    const title = document.createElement('h3');
    title.textContent = 'Partition ' + entry.partitionId;
    group.append(title);
    for (const fact of entry.factSheet.facts) {
      const p = document.createElement('p');
      p.textContent = fact.statement + ' (Source: ' + fact.sourceParagraphIds.join(', ') + ')';
      group.append(p);
    }
    panel.append(group);
  }
  shadow.append(style, panel);
  document.body.append(host);
  close.focus();
}
