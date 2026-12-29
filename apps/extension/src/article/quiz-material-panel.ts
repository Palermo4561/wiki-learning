export function showQuizMaterialPanel(
  document: Document,
  paragraphTexts: readonly string[],
  anchor: HTMLButtonElement,
  generate: (report: (status: string) => void) => Promise<{ question: string; answer: string; explanation: string }>,
): void {
  document.querySelector('[data-wiki-learning-panel-host]')?.remove();
  const host = document.createElement('div');
  host.dataset.wikiLearningPanelHost = 'true';
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = `:host{all:initial;display:block}section{margin:12px 0;padding:16px;background:#fff;color:#202122;border:1px solid #a7a9ac;box-shadow:0 2px 8px #0002;font:15px/1.5 system-ui,sans-serif}button{font:inherit;padding:6px 10px;cursor:pointer}`;
  const panel = document.createElement('section');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Paragraph quiz');
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  close.addEventListener('click', () => { host.remove(); anchor.setAttribute('aria-expanded', 'false'); });
  const content = document.createElement('div');
  const loading = document.createElement('p');
  loading.textContent = 'Creating a question…';
  content.append(loading);
  panel.append(close, content);
  shadow.append(style, panel);
  anchor.setAttribute('aria-expanded', 'true');
  anchor.insertAdjacentElement('afterend', host);
  close.focus();
  void generate((status) => { loading.textContent = status; }).then((quiz) => {
    if (!host.isConnected) return;
    const question = document.createElement('h2');
    question.textContent = quiz.question;
    const answer = document.createElement('div');
    answer.hidden = true;
    const answerText = document.createElement('p');
    answerText.textContent = quiz.answer;
    const explanation = document.createElement('p');
    explanation.textContent = quiz.explanation;
    answer.append(answerText, explanation);
    const reveal = document.createElement('button');
    reveal.type = 'button'; reveal.textContent = 'Show answer';
    reveal.addEventListener('click', () => { answer.hidden = false; reveal.remove(); });
    content.replaceChildren(question, reveal, answer);
    reveal.focus();
  }).catch((error: unknown) => {
    if (!host.isConnected) return;
    const message = document.createElement('p');
    message.setAttribute('role', 'alert');
    message.textContent = `Quiz generation failed: ${error instanceof Error ? error.message : String(error)}`;
    const retry = document.createElement('button');
    retry.type = 'button'; retry.textContent = 'Try again';
    retry.addEventListener('click', () => { host.remove(); showQuizMaterialPanel(document, paragraphTexts, anchor, generate); });
    content.replaceChildren(message, retry);
  });
}
