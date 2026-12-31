export function showQuizMaterialPanel(
  document: Document,
  anchor: HTMLButtonElement,
  generate: (report: (status: string) => void, signal: AbortSignal) => Promise<ImmediateQuiz>,
  addToCumulative: (
    report: (status: string) => void,
    signal: AbortSignal,
  ) => Promise<void> = async () => {},
): void {
  const previousHost = document.querySelector<HTMLElement>('[data-wiki-learning-panel-host]');
  if (previousHost) {
    const previousPanel = activePanels.get(previousHost);
    previousPanel?.abortController.abort();
    previousHost.remove();
    previousPanel?.anchor.setAttribute('aria-expanded', 'false');
  }
  const host = document.createElement('div');
  host.dataset.wikiLearningPanelHost = 'true';
  const abortController = new AbortController();
  activePanels.set(host, { abortController, anchor });
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = `:host{all:initial;display:block}section{margin:12px 0;padding:16px;background:#fff;color:#202122;border:1px solid #a7a9ac;box-shadow:0 2px 8px #0002;font:15px/1.5 system-ui,sans-serif}button{font:inherit;padding:6px 10px;cursor:pointer}`;
  const panel = document.createElement('section');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Paragraph quiz');
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  close.addEventListener('click', () => {
    abortController.abort();
    host.remove();
    anchor.setAttribute('aria-expanded', 'false');
  });
  const content = document.createElement('div');
  const loading = document.createElement('p');
  loading.textContent = 'Creating a question…';
  content.append(loading);
  panel.append(close, content);
  shadow.append(style, panel);
  anchor.setAttribute('aria-expanded', 'true');
  anchor.insertAdjacentElement('afterend', host);
  close.focus();
  void generate((status) => {
    loading.textContent = status;
  }, abortController.signal)
    .then((quiz) => {
      if (!host.isConnected) return;
      let index = 0;
      function renderQuestion(feedback?: string) {
        const item = quiz.questions[index]!;
        const heading = document.createElement('h2');
        heading.textContent = `Question ${index + 1} of ${quiz.questions.length}`;
        const prompt = document.createElement('p');
        prompt.textContent = item.question;
        const form = document.createElement('form');
        let readAnswer = () => '';
        if (item.type === 'multiple_choice') {
          const choices = document.createElement('div');
          for (const option of item.options) {
            const label = document.createElement('label');
            const input = document.createElement('input');
            input.type = 'radio';
            input.name = 'answer';
            input.value = option.id;
            label.append(input, document.createTextNode(option.text));
            choices.append(label, document.createElement('br'));
          }
          form.append(choices);
          readAnswer = () => form.querySelector<HTMLInputElement>('input:checked')?.value ?? '';
        } else {
          const input = document.createElement('input');
          input.type = 'text';
          input.name = 'answer';
          input.autocomplete = 'off';
          input.setAttribute('aria-label', 'Your answer');
          form.append(input);
          readAnswer = () => input.value;
        }
        const submit = document.createElement('button');
        submit.type = 'submit';
        submit.textContent = 'Check answer';
        form.append(submit);
        const status = document.createElement('p');
        status.setAttribute('aria-live', 'polite');
        if (feedback) status.textContent = feedback;
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const value = readAnswer();
          const correct = gradeImmediateQuestion(item, value);
          const reference =
            item.type === 'multiple_choice'
              ? (item.options.find((option) => option.id === item.correctOptionId)?.text ?? '')
              : item.acceptedAnswers.join(' / ');
          status.textContent = `${correct ? 'Correct.' : 'Not quite.'} Answer: ${reference} Explanation: ${item.explanation}`;
          submit.disabled = true;
          const next = document.createElement('button');
          next.type = 'button';
          next.textContent = index + 1 < quiz.questions.length ? 'Next question' : 'Finish quiz';
          next.addEventListener('click', () => {
            if (index + 1 < quiz.questions.length) {
              index += 1;
              renderQuestion();
            } else {
              const done = document.createElement('p');
              done.textContent = `Quiz complete · ${quiz.questions.length} questions answered.`;
              const add = document.createElement('button');
              add.type = 'button';
              add.textContent = 'Add to cumulative quiz';
              add.addEventListener('click', async () => {
                add.disabled = true;
                add.textContent = 'Preparing facts…';
                try {
                  await addToCumulative((status) => {
                    add.textContent = status;
                  }, abortController.signal);
                  add.textContent = 'Added to cumulative quiz';
                } catch (error) {
                  add.disabled = false;
                  add.textContent =
                    error instanceof Error ? error.message : 'Could not add facts. Try again.';
                }
              });
              content.replaceChildren(done, add);
            }
          });
          form.append(next);
        });
        content.replaceChildren(heading, prompt, form, status);
        (form.querySelector('input') as HTMLElement | null)?.focus();
      }
      renderQuestion();
    })
    .catch((error: unknown) => {
      if (!host.isConnected) return;
      const message = document.createElement('p');
      message.setAttribute('role', 'alert');
      message.textContent = `Quiz generation failed: ${error instanceof Error ? error.message : String(error)}`;
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = 'Try again';
      retry.addEventListener('click', () => {
        host.remove();
        showQuizMaterialPanel(document, anchor, generate, addToCumulative);
      });
      content.replaceChildren(message, retry);
    });
}
import type { z } from 'zod';
import type { mixedImmediateQuizSchema } from '../ai/schemas/immediate-quiz-mixed';
import { gradeImmediateQuestion } from './quiz-grading';

type ImmediateQuiz = z.infer<typeof mixedImmediateQuizSchema>;

const activePanels = new WeakMap<
  HTMLElement,
  { abortController: AbortController; anchor: HTMLButtonElement }
>();
