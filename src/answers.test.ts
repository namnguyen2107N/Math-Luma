import { describe, expect, it } from 'vitest';
import { evaluate } from './answers';
import { content, parseContent } from './content';
import source from '../MathLuma_Content_Database_v1.0.0.json';

const fraction = content.byQuestion.get('S1_MAIN')!;
const speed = content.byQuestion.get('S2_MAIN')!;

describe('MathLuma answer rules', () => {
  it.each(['1/2', '2/4', '½', 'one half', ' 2 / 4 '])('accepts %s as one half', value => {
    expect(evaluate(fraction, value)).toMatchObject({ status: 'correct', feedbackId: 'FB_S1_CORRECT' });
  });

  it('distinguishes equivalent, wrong, blank and invalid fractions', () => {
    expect(evaluate(fraction, '0.5').feedbackId).toBe('FB_S1_EQUIVALENT_FORMAT');
    expect(evaluate(fraction, '1/4').status).toBe('incorrect');
    expect(evaluate(fraction, ' ' ).status).toBe('empty');
    expect(evaluate(fraction, '1/0').status).toBe('invalid');
  });

  it.each(['60 km/h', '60 kilometers per hour', '60 kilometres per hour', ' 60 KM / H '])('accepts %s as the speed', value => {
    expect(evaluate(speed, value).feedbackId).toBe('FB_S2_CORRECT');
  });

  it('separates wrong values, missing units and wrong units', () => {
    expect(evaluate(speed, '60').feedbackId).toBe('FB_S2_NUM_OK_UNIT_MISSING');
    expect(evaluate(speed, '60 m/h').feedbackId).toBe('FB_S2_NUM_OK_UNIT_WRONG');
    expect(evaluate(speed, '50 km/h').feedbackId).toBe('FB_S2_TRY_AGAIN');
    expect(evaluate(speed, '60', 'km/h').status).toBe('correct');
  });

  it('does not persist an arbitrary unit string through normalized answer data', () => {
    expect(evaluate(speed, '60 a name here').normalized).toEqual({ value: 60, unit_status: 'incorrect' });
  });

  it('recognizes an accepted Unicode fraction in a quick check', () => {
    expect(evaluate(content.byQuestion.get('Q_D1_FR_01')!, '¼').status).toBe('correct');
  });
});

describe('content contract', () => {
  it('loads both three-step lessons and all six quick checks, and keeps Explain text out of storage', () => {
    expect(content.lessons.map(lesson => lesson.activity_codes.length)).toEqual([3, 3]);
    expect(content.questions.filter(question => question.question_id.startsWith('Q_'))).toHaveLength(6);
    expect(content.activities.filter(activity => activity.response_spec?.store_raw_response === false)).toHaveLength(2);
  });

  it('rejects references to feedback from a different activity', () => {
    const changed = structuredClone(source);
    changed.activities[0].feedback_ids[0] = 'FB_S1_CORRECT';
    expect(() => parseContent(changed)).toThrow();
  });

  it('only produces integral D2 speeds for all configured inputs', () => {
    const range = content.byActivity.get('D2_SDT')!.interaction_spec!.constraints!;
    for (let distance = Number(range.distance_min); distance <= Number(range.distance_max); distance += Number(range.distance_step)) {
      for (let hours = Number(range.time_min); hours <= Number(range.time_max); hours++) {
        expect(Number.isInteger(distance / hours)).toBe(true);
      }
    }
  });
});

