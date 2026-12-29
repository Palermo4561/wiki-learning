import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import { getQuizButtonParagraphIds, type SectionQuizUnits } from '../../apps/extension/src/article/paragraph-quiz-units';
import { insertQuizButtons } from '../../apps/extension/src/article/insert-quiz-buttons';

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
    expect(insertQuizButtons(new Map([['p1', one]]), [['p1','missing']], dom.window.document)).toBe(1);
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
