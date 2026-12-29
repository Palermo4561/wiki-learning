import { describe, expect, it } from 'vitest';
import { immediateQuizConstraint, immediateQuizSchema } from '../../apps/extension/src/ai/schemas/immediate-quiz';
import { gradeImmediateQuestion } from '../../apps/extension/src/article/quiz-grading';

const valid = { questions: [
  { type:'multiple_choice', question:'Which river?', options:[{id:'a',text:'Bode'},{id:'b',text:'Elbe'}], correctOptionId:'a', explanation:'The paragraph names the Bode.' },
  { type:'fill_blank', question:'The river is the ____.', acceptedAnswers:['Bode'], explanation:'This is stated in the paragraph.' },
] };

describe('immediateQuizSchema', () => {
  it('accepts a fill-in question with the required literal ____ marker', () => {
    expect(immediateQuizSchema.safeParse(valid).success).toBe(true);
    const constraint = immediateQuizConstraint as { properties: { questions: { items: { oneOf: Array<{ properties: { type: { const: string }; question: { pattern?: string } } }> } } } };
    const fillBlank = constraint.properties.questions.items.oneOf.find((item) => item.properties.type.const === 'fill_blank');
    expect(fillBlank?.properties.question.pattern).toBe('_{4}');
  });
  it('rejects missing fields, unsupported question types, and extra fields', () => {
    expect(immediateQuizSchema.safeParse({ questions:[{ question:'Q' }] }).success).toBe(false);
    expect(immediateQuizSchema.safeParse({ questions:[{ type:'other' }] }).success).toBe(false);
    expect(immediateQuizSchema.safeParse({ ...valid, raw:'extra' }).success).toBe(false);
  });
  it('rejects duplicate options, unknown correct IDs, and empty accepted answers', () => {
    const duplicate = { questions: [
      { type:'multiple_choice', question:'Which river?', options:[{id:'a',text:'Bode'},{id:'a',text:'Bode'}], correctOptionId:'a', explanation:'Stated.' },
    ] };
    expect(immediateQuizSchema.safeParse(duplicate).success).toBe(false);
    const unknown = { questions: [
      { type:'multiple_choice', question:'Which river?', options:[{id:'a',text:'Bode'},{id:'b',text:'Elbe'}], correctOptionId:'z', explanation:'Stated.' },
    ] };
    expect(immediateQuizSchema.safeParse(unknown).success).toBe(false);
    const empty = { questions: [
      { type:'fill_blank', question:'The river is ___.', acceptedAnswers:[' '], explanation:'Stated.' },
    ] };
    expect(immediateQuizSchema.safeParse(empty).success).toBe(false);
  });
  it('rejects duplicate questions and fill-in questions without a visible blank', () => {
    const duplicateQuestions = { questions: [
      { type:'fill_blank', question:'The river is ____.', acceptedAnswers:['Bode'], explanation:'Stated.' },
      { type:'fill_blank', question:'The river is ____.', acceptedAnswers:['Bode'], explanation:'Stated.' },
    ] };
    expect(immediateQuizSchema.safeParse(duplicateQuestions).success).toBe(false);
    const noBlank = { questions: [
      { type:'fill_blank', question:'Name the river.', acceptedAnswers:['Bode'], explanation:'Stated.' },
    ] };
    expect(immediateQuizSchema.safeParse(noBlank).success).toBe(false);
  });
});


describe('gradeImmediateQuestion', () => {
  it('grades multiple-choice answers by the correct option ID', () => {
    const question = immediateQuizSchema.parse(valid).questions.find((item) => item.type === 'multiple_choice')!;
    expect(gradeImmediateQuestion(question, 'a')).toBe(true);
    expect(gradeImmediateQuestion(question, 'b')).toBe(false);
    expect(gradeImmediateQuestion(question, '')).toBe(false);
  });

  it('grades fill-in answers case-insensitively with whitespace and punctuation normalization', () => {
    const question = immediateQuizSchema.parse(valid).questions.find((item) => item.type === 'fill_blank')!;
    expect(gradeImmediateQuestion(question, '  bode!  ')).toBe(true);
    expect(gradeImmediateQuestion({ ...question, acceptedAnswers: ['Osman I'] }, 'OSMAN   I')).toBe(true);
    expect(gradeImmediateQuestion(question, 'Elbe')).toBe(false);
  });
});
