import type { Question } from './content';

export type Result = {
  status: 'correct' | 'incorrect' | 'partial' | 'invalid' | 'empty';
  feedbackId?: string;
  message?: string;
  normalized?: { numerator: number; denominator: number } | { value: number; unit?: string; unit_status?: 'accepted' | 'missing' | 'incorrect' } | { decimal: number } | { option: string };
};

export function evaluate(question: Question, input: string, chosenUnit = ''): Result {
  const raw = input.trim().replace(/\s+/g, ' ').toLowerCase();
  const result = (status: Result['status'], feedbackId?: string, normalized?: Result['normalized']): Result => ({ status, feedbackId, normalized });
  const correct = (matches: boolean, value?: Result['normalized']) =>
    matches ? result('correct', question.correct_feedback_id, value) : result('incorrect', question.incorrect_feedback_id, value);
  const invalid = (): Result => ({
    ...result('invalid', question.invalid_feedback_id),
    message: question.type === 'fraction_input' ? 'Enter a fraction, for example 3/8.' : 'Enter a number or choose one of the available answers.',
  });

  if (!raw) return { ...result('empty', question.empty_feedback_id ?? question.invalid_feedback_id), message: 'Enter an answer before checking.' };
  const expected = question.expected;
  if (!expected) return invalid();

  if (question.type === 'single_choice') {
    if (!question.options?.some(option => option.value === raw)) return invalid();
    return correct(raw === expected.value, { option: raw });
  }

  if (question.type === 'fraction_input') {
    const canonical = raw.replaceAll('⁄', '/').replaceAll('∕', '/').replace(/\s*\/\s*/g, '/');
    const accepted = question.accepted_formats?.includes(canonical);
    if (accepted && !canonical.includes('/') && expected.numerator !== undefined && expected.denominator !== undefined) {
      return correct(true, { numerator: expected.numerator, denominator: expected.denominator });
    }
    if (question.equivalent_decimal && /^(?:\d+\.\d+|\.\d+)$/.test(canonical) && Number(canonical) === Number(question.equivalent_decimal)) {
      return result('partial', question.equivalent_feedback_id, { decimal: Number(canonical) });
    }
    const match = /^(\d{1,9})\/(\d{1,9})$/.exec(canonical);
    if (!match || Number(match[2]) === 0 || expected.numerator === undefined || expected.denominator === undefined) return invalid();
    const numerator = Number(match[1]);
    const denominator = Number(match[2]);
    const equivalent = question.equivalent_decimal !== undefined;
    return correct(equivalent
      ? numerator * expected.denominator === denominator * expected.numerator
      : numerator === expected.numerator && denominator === expected.denominator,
    { numerator, denominator });
  }

  if (question.type === 'short_numeric' && !/^\d{1,9}$/.test(raw)) return invalid();
  const match = /^(\d{1,9}(?:\.\d{1,6})?)\s*(.*)$/.exec(raw);
  if (!match) return invalid();
  const value = Number(match[1]);
  if (question.type !== 'numeric_with_unit') return correct(value === expected.value, { value });
  const typedUnit = match[2];
  if (typedUnit && !/^[a-z][a-z /.-]{0,44}$/.test(typedUnit)) return invalid();
  const unit = (typedUnit || chosenUnit).trim().toLowerCase().replace(/\s*\/\s*/g, '/');
  const accepted = question.accepted_units ?? [expected.unit ?? ''];
  const unit_status = unit ? accepted.includes(unit) ? 'accepted' : 'incorrect' : 'missing';
  const normalized = { value, unit_status, ...(unit_status === 'accepted' ? { unit: expected.unit } : {}) } as const;
  if (typedUnit && chosenUnit && unit !== chosenUnit) return { status: 'invalid', message: 'Enter the unit in the answer or choose it from the list.' };
  if (value !== expected.value) return correct(false, normalized);
  if (unit_status === 'missing') return { ...result('partial', question.unit_missing_feedback_id, normalized), message: 'Your number is correct. Add the speed unit (km/h).' };
  if (unit_status === 'incorrect') return { ...result('partial', question.unit_wrong_feedback_id, normalized), message: 'Your number is correct. Check the speed unit (km/h).' };
  return correct(true, normalized);
}

