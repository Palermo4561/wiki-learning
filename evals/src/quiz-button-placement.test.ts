import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  getQuizButtonParagraphIds,
  type SectionQuizUnits,
} from '../../apps/extension/src/article/paragraph-quiz-units';
import { insertQuizButtons } from '../../apps/extension/src/article/insert-quiz-buttons';
import { showQuizMaterialPanel } from '../../apps/extension/src/article/quiz-material-panel';

describe('quiz button paragraph selection', () => {
  it('uses only the final paragraph ID of quiz-worthy groups', () => {
    const sections: SectionQuizUnits[] = [
      {
        sectionId: '0',
        sectionHeading: 'Lead',
        groups: [
          { paragraphIds: ['p1', 'p2'], quizWorthy: true },
          { paragraphIds: ['p3'], quizWorthy: false },
        ],
      },
    ];
    expect(getQuizButtonParagraphIds(sections)).toEqual(['p2']);
  });
});

describe('insertQuizButtons', () => {
  it('places a multi-paragraph unit button after its final paragraph', () => {
    const dom = new JSDOM('<p id="first">First</p><p id="last">Last</p>');
    const first = dom.window.document.querySelector('#first') as HTMLParagraphElement;
    const last = dom.window.document.querySelector('#last') as HTMLParagraphElement;
    const sections: SectionQuizUnits[] = [
      {
        sectionId: '0',
        sectionHeading: 'Lead',
        groups: [{ paragraphIds: ['p1', 'p2'], quizWorthy: true }],
      },
    ];
    const ids = getQuizButtonParagraphIds(sections);

    expect(ids).toEqual(['p2']);
    expect(
      insertQuizButtons(
        new Map([
          ['p1', first],
          ['p2', last],
        ]),
        [ids],
        dom.window.document,
      ),
    ).toBe(1);
    expect(last.nextElementSibling?.textContent).toBe('Generate quiz');
    expect(first.nextElementSibling).toBe(last);
  });

  it('places one button after the requested paragraph and ignores unknown IDs', () => {
    const dom = new JSDOM('<p id="one">One</p><p id="two">Two</p>');
    const one = dom.window.document.querySelector('#one') as HTMLParagraphElement;
    expect(
      insertQuizButtons(new Map([['p1', one]]), [['missing', 'p1']], dom.window.document),
    ).toBe(1);
    expect(one.nextElementSibling?.textContent).toBe('Generate quiz');
  });

  it('does not insert a duplicate for repeated requests', () => {
    const dom = new JSDOM('<p>Text</p>');
    const paragraph = dom.window.document.querySelector('p') as HTMLParagraphElement;
    const elements = new Map([['p1', paragraph]]);
    expect(insertQuizButtons(elements, [['p1']], dom.window.document)).toBe(1);
    expect(insertQuizButtons(elements, [['p1']], dom.window.document)).toBe(0);
    expect(dom.window.document.querySelectorAll('button')).toHaveLength(1);
  });
});

describe('showQuizMaterialPanel', () => {
  it('shows a generation checkpoint, then replaces it with the generated question', async () => {
    const dom = new JSDOM('<html><body><button>Generate quiz</button></body></html>');
    const anchor = dom.window.document.querySelector('button') as HTMLButtonElement;
    let reportStatus: ((status: string) => void) | undefined;
    const quiz = {
      questions: [
        {
          type: 'fill_blank' as const,
          question: 'What happened?',
          acceptedAnswers: ['An event.'],
          explanation: 'The unit describes it.',
        },
      ],
    };
    let resolveQuiz!: (value: typeof quiz) => void;
    const pendingQuiz = new Promise<typeof quiz>((resolve) => {
      resolveQuiz = resolve;
    });
    showQuizMaterialPanel(dom.window.document, anchor, (report) => {
      reportStatus = report;
      return pendingQuiz;
    });
    const dialog = dom.window.document
      .querySelector('[data-wiki-learning-panel-host]')
      ?.shadowRoot?.querySelector('[role="dialog"]');
    reportStatus?.('Prompt API: generating…');
    expect(dialog?.textContent).toContain('Prompt API: generating…');
    resolveQuiz(quiz);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(dialog?.textContent).toContain('What happened?');
    expect(dialog?.textContent).not.toContain('Prompt API: generating…');
  });

  it('mounts inline after the invoking button in Shadow DOM and closes by removing its host', async () => {
    const dom = new JSDOM('<html><body><button id="invoke">Generate quiz</button></body></html>');
    const anchor = dom.window.document.querySelector('#invoke') as HTMLButtonElement;
    showQuizMaterialPanel(dom.window.document, anchor, async () => ({
      questions: [
        {
          type: 'multiple_choice',
          question: 'Q?',
          options: [
            { id: 'a', text: 'A' },
            { id: 'b', text: 'B' },
          ],
          correctOptionId: 'a',
          explanation: 'Because.',
        },
      ],
    }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    const host = dom.window.document.querySelector('[data-wiki-learning-panel-host]');
    expect(anchor.nextElementSibling).toBe(host);
    expect(host?.shadowRoot?.querySelector('[role="dialog"]')?.textContent).toContain('Q?');
    expect(dom.window.document.body.textContent).not.toContain('Paragraph text');
    host?.shadowRoot?.querySelector('button')?.click();
    expect(dom.window.document.querySelector('[data-wiki-learning-panel-host]')).toBeNull();
    expect(anchor.getAttribute('aria-expanded')).toBe('false');
  });

  it('grades selected MCQ answers and advances to the next question', async () => {
    const dom = new JSDOM('<html><body><button>Generate quiz</button></body></html>');
    const anchor = dom.window.document.querySelector('button') as HTMLButtonElement;
    const quiz = {
      questions: [
        {
          type: 'multiple_choice' as const,
          question: 'Which river?',
          options: [
            { id: 'a', text: 'Bode' },
            { id: 'b', text: 'Elbe' },
          ],
          correctOptionId: 'a',
          explanation: 'The passage names the Bode.',
        },
        {
          type: 'multiple_choice' as const,
          question: 'Which region?',
          options: [
            { id: 'c', text: 'Harz' },
            { id: 'd', text: 'Alps' },
          ],
          correctOptionId: 'c',
          explanation: 'The passage names the Harz.',
        },
      ],
    };
    showQuizMaterialPanel(dom.window.document, anchor, async () => quiz);
    await new Promise((resolve) => setTimeout(resolve, 0));

    const root = dom.window.document.querySelector('[data-wiki-learning-panel-host]')?.shadowRoot;
    expect(root?.querySelector('h2')?.textContent).toBe('Question 1 of 2');
    const firstChoices = root?.querySelectorAll<HTMLInputElement>('input[type="radio"]');
    firstChoices?.[1]?.click();
    root
      ?.querySelector('form')
      ?.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    expect(root?.textContent).toContain(
      'Not quite. Answer: Bode Explanation: The passage names the Bode.',
    );
    const next = [...(root?.querySelectorAll('button') ?? [])].find(
      (button) => button.textContent === 'Next question',
    );
    expect(next).toBeDefined();

    next?.click();
    expect(root?.querySelector('h2')?.textContent).toBe('Question 2 of 2');
    root?.querySelector<HTMLInputElement>('input[type="radio"]')?.click();
    root
      ?.querySelector('form')
      ?.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    expect(root?.textContent).toContain(
      'Correct. Answer: Harz Explanation: The passage names the Harz.',
    );
  });

  it('aborts pending generation when the panel is closed', async () => {
    const dom = new JSDOM('<html><body><button>Generate quiz</button></body></html>');
    const anchor = dom.window.document.querySelector('button') as HTMLButtonElement;
    const quiz = {
      questions: [
        {
          type: 'multiple_choice' as const,
          question: 'Q?',
          options: [
            { id: 'a', text: 'A' },
            { id: 'b', text: 'B' },
          ],
          correctOptionId: 'a',
          explanation: 'Because.',
        },
      ],
    };
    let resolveQuiz!: (value: typeof quiz) => void;
    let requestSignal: AbortSignal | undefined;
    const pendingQuiz = new Promise<typeof quiz>((resolve) => {
      resolveQuiz = resolve;
    });
    showQuizMaterialPanel(dom.window.document, anchor, (_report, signal) => {
      requestSignal = signal;
      return pendingQuiz;
    });

    const host = dom.window.document.querySelector('[data-wiki-learning-panel-host]');
    host?.shadowRoot?.querySelector('button')?.click();
    expect(requestSignal?.aborted).toBe(true);
    resolveQuiz(quiz);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(dom.window.document.querySelector('[data-wiki-learning-panel-host]')).toBeNull();
  });

  it('aborts the previous request when a new quiz replaces its panel', async () => {
    const dom = new JSDOM(
      '<html><body><button id="first">First quiz</button><button id="second">Second quiz</button></body></html>',
    );
    const firstAnchor = dom.window.document.querySelector('#first') as HTMLButtonElement;
    const secondAnchor = dom.window.document.querySelector('#second') as HTMLButtonElement;
    let firstSignal: AbortSignal | undefined;
    let rejectFirst!: (error: Error) => void;
    const firstRequest = new Promise<never>((_resolve, reject) => {
      rejectFirst = reject;
    });
    const secondQuiz = {
      questions: [
        {
          type: 'multiple_choice' as const,
          question: 'Second question?',
          options: [
            { id: 'a', text: 'A' },
            { id: 'b', text: 'B' },
          ],
          correctOptionId: 'a',
          explanation: 'Because.',
        },
      ],
    };

    showQuizMaterialPanel(dom.window.document, firstAnchor, (_report, signal) => {
      firstSignal = signal;
      signal.addEventListener('abort', () => rejectFirst(new Error('Generation cancelled.')), {
        once: true,
      });
      return firstRequest;
    });
    showQuizMaterialPanel(dom.window.document, secondAnchor, async () => secondQuiz);

    expect(firstSignal?.aborted).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    const activeHost = dom.window.document.querySelector('[data-wiki-learning-panel-host]');
    expect(activeHost?.shadowRoot?.textContent).toContain('Second question?');
    expect(firstAnchor.getAttribute('aria-expanded')).toBe('false');
    expect(secondAnchor.getAttribute('aria-expanded')).toBe('true');
  });

  it('offers Add to cumulative quiz only after finishing and invokes its callback', async () => {
    const dom = new JSDOM('<button>Generate quiz</button>');
    const anchor = dom.window.document.querySelector('button') as HTMLButtonElement;
    let added = false;
    const quiz = {
      questions: [
        {
          type: 'multiple_choice' as const,
          question: 'Q?',
          options: [
            { id: 'a', text: 'A' },
            { id: 'b', text: 'B' },
          ],
          correctOptionId: 'a',
          explanation: 'Because.',
        },
      ],
    };
    showQuizMaterialPanel(
      dom.window.document,
      anchor,
      async () => quiz,
      async () => {
        added = true;
      },
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
    const root = dom.window.document.querySelector('[data-wiki-learning-panel-host]')?.shadowRoot;
    expect(root?.textContent).not.toContain('Add to cumulative quiz');
    root?.querySelector<HTMLInputElement>('input[type="radio"]')?.click();
    root
      ?.querySelector('form')
      ?.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
    [...(root?.querySelectorAll('button') ?? [])]
      .find((button) => button.textContent === 'Finish quiz')
      ?.click();
    const add = [...(root?.querySelectorAll('button') ?? [])].find(
      (button) => button.textContent === 'Add to cumulative quiz',
    );
    expect(add).toBeDefined();
    add?.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(added).toBe(true);
    expect(root?.textContent).toContain('Added to cumulative quiz');
  });
});
