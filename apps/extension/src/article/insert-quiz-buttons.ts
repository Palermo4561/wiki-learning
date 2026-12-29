export function insertQuizButtons(
  paragraphElements: ReadonlyMap<string, HTMLParagraphElement>,
  paragraphIds: readonly string[],
  document: Document,
): number {
  let inserted = 0;
  for (const id of paragraphIds) {
    const paragraph = paragraphElements.get(id);
    if (!paragraph || paragraph.nextElementSibling?.getAttribute('data-wiki-learning-button-for') === id) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Generate quiz';
    button.dataset.wikiLearningButtonFor = id;
    paragraph.insertAdjacentElement('afterend', button);
    inserted += 1;
  }
  return inserted;
}
