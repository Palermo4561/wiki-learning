export function insertQuizButtons(
  paragraphElements: ReadonlyMap<string, HTMLParagraphElement>,
  units: readonly string[][],
  document: Document,
): number {
  let inserted = 0;
  for (const unitIds of units) {
    const id = unitIds.at(-1);
    if (!id) continue;
    const paragraph = paragraphElements.get(id);
    if (
      !paragraph ||
      paragraph.nextElementSibling?.getAttribute('data-wiki-learning-button-for') === id
    )
      continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Generate quiz';
    button.dataset.wikiLearningButtonFor = id;
    button.dataset.wikiLearningUnitIds = JSON.stringify(unitIds);
    paragraph.insertAdjacentElement('afterend', button);
    inserted += 1;
  }
  return inserted;
}
