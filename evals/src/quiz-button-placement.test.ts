import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { getQuizButtonParagraphIds, type SectionQuizUnits } from '../../apps/extension/src/article/paragraph-quiz-units';
import { insertQuizButtons } from '../../apps/extension/src/article/insert-quiz-buttons';
import { showQuizMaterialPanel } from '../../apps/extension/src/article/quiz-material-panel';

describe('quiz button paragraph selection', () => {
  it('uses only the final paragraph ID of quiz-worthy groups', () => {
    const sections: SectionQuizUnits[] = [{ sectionId:'0', sectionHeading:'Lead', groups:[
      { paragraphIds:['p1','p2'], quizWorthy:true },
      { paragraphIds:['p3'], quizWorthy:false },
    ] }];
    expect(getQuizButtonParagraphIds(sections)).toEqual(['p2']);
  });
});

describe('insertQuizButtons', () => {
  it('places a multi-paragraph unit button after its final paragraph', () => {
    const dom = new JSDOM('<p id="first">First</p><p id="last">Last</p>');
    const first = dom.window.document.querySelector('#first') as HTMLParagraphElement;
    const last = dom.window.document.querySelector('#last') as HTMLParagraphElement;
    const sections: SectionQuizUnits[] = [{ sectionId:'0', sectionHeading:'Lead', groups:[
      { paragraphIds:['p1','p2'], quizWorthy:true },
    ] }];
    const ids = getQuizButtonParagraphIds(sections);

    expect(ids).toEqual(['p2']);
    expect(insertQuizButtons(new Map([['p1', first], ['p2', last]]), [ids], dom.window.document)).toBe(1);
    expect(last.nextElementSibling?.textContent).toBe('Generate quiz');
    expect(first.nextElementSibling).toBe(last);
  });

  it('places one button after the requested paragraph and ignores unknown IDs', () => {
    const dom = new JSDOM('<p id="one">One</p><p id="two">Two</p>');
    const one = dom.window.document.querySelector('#one') as HTMLParagraphElement;
    expect(insertQuizButtons(new Map([['p1', one]]), [['missing', 'p1']], dom.window.document)).toBe(1);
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
    const quiz = { questions: [{ type:'fill_blank' as const, question:'What happened?', acceptedAnswers:['An event.'], explanation:'The unit describes it.' }] };
    let resolveQuiz!: (value: typeof quiz) => void;
    const pendingQuiz = new Promise<typeof quiz>((resolve) => { resolveQuiz = resolve; });
    showQuizMaterialPanel(dom.window.document, ['Unit text'], anchor, (report) => {
      reportStatus = report;
      return pendingQuiz;
    });
    const dialog = dom.window.document.querySelector('[data-wiki-learning-panel-host]')?.shadowRoot?.querySelector('[role="dialog"]');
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
    showQuizMaterialPanel(dom.window.document, ['Paragraph text'], anchor, async () => ({ questions: [{ type:'multiple_choice', question:'Q?', options:[{id:'a',text:'A'},{id:'b',text:'B'}], correctOptionId:'a', explanation:'Because.' }] }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    const host = dom.window.document.querySelector('[data-wiki-learning-panel-host]');
    expect(anchor.nextElementSibling).toBe(host);
    expect(host?.shadowRoot?.querySelector('[role="dialog"]')?.textContent).toContain('Q?');
    expect(dom.window.document.body.textContent).not.toContain('Paragraph text');
    host?.shadowRoot?.querySelector('button')?.click();
    expect(dom.window.document.querySelector('[data-wiki-learning-panel-host]')).toBeNull();
    expect(anchor.getAttribute('aria-expanded')).toBe('false');
  });
});
