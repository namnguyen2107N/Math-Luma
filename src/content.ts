import { z } from 'zod';
import source from '../MathLuma_Content_Database_v1.0.0.json';

const codes = z.array(z.string().min(1));
const label = z.object({ title_en: z.string(), title_vi: z.string(), activity_codes: codes });
const activity = z.object({
  activity_code: z.string(), lesson_code: z.string(), module_code: z.string(),
  title_en: z.string(), title_vi: z.string(), estimated_minutes: z.string(),
  activity_type: z.string(), content_version: z.string(),
  objectives: z.object({ math: codes, language: codes }),
  learner_content: z.object({
    introduction_en: z.string().optional(), introduction_vi: z.string().optional(),
    instruction_en: z.string().optional(), instruction_vi: z.string().optional(),
    formula_en: z.string().optional(),
    guiding_questions: z.array(z.object({ question_en: z.string(), expected_insight: z.string() })).optional(),
    reflection_prompt_en: z.string().optional(), read_en: z.string().optional(), interpret_en: z.string().optional(),
    represent_en: z.string().optional(), strategize_en: z.string().optional(), solve_en: z.string().optional(),
    check_en: z.string().optional(), main_prompt_en: z.string().optional(), submission_instruction_en: z.string().optional(),
    data_table: z.array(z.object({ value: z.string(), label_en: z.string().optional(),
      quantity_en: z.string().optional(), status: z.string().optional() })).optional(),
    vocabulary_ids: codes.optional(), sentence_frames: codes.optional(), reasoning_prompts: codes.optional(),
  }),
  interaction_spec: z.object({
    model_code: z.string().optional(), initial_state: z.record(z.string(), z.number()).optional(),
    constraints: z.record(z.string(), z.union([z.number(), z.string(), z.boolean()])).optional(),
    sample_values: z.array(z.object({ distance_km: z.number(), time_hours: z.number(), speed_kmh: z.number() })).optional(),
    formula: z.string().optional(),
  }).optional(),
  response_spec: z.object({
    max_characters: z.number().int().positive(), store_raw_response: z.literal(false), language_mode_options: codes,
  }).optional(),
  completion_rule: z.object({
    minimum_model_interactions: z.number().int().nonnegative().optional(),
    minimum_quick_checks: z.number().int().nonnegative().optional(), answer_submitted: z.boolean().optional(),
    check_prompt_viewed: z.boolean().optional(), response_submitted: z.boolean().optional(),
  }),
  vocabulary_ids: codes, question_ids: codes, hint_ids: codes, feedback_ids: codes,
});
const question = z.object({
  question_id: z.string(), activity_code: z.string(), prompt_en: z.string(),
  type: z.enum(['fraction_input', 'short_numeric', 'numeric_with_unit', 'single_choice', 'open_explanation']),
  expected: z.object({
    numerator: z.number().int().optional(), denominator: z.number().int().positive().optional(),
    value: z.union([z.number(), z.string()]).optional(), unit: z.string().optional(),
  }).optional(),
  options: z.array(z.object({ value: z.string(), label_en: z.string() })).optional(),
  accepted_formats: codes.optional(), equivalent_decimal: z.string().optional(), accepted_units: codes.optional(),
  unit_required: z.boolean().optional(), correct_feedback_id: z.string().optional(), incorrect_feedback_id: z.string().optional(),
  invalid_feedback_id: z.string().optional(), empty_feedback_id: z.string().optional(), equivalent_feedback_id: z.string().optional(),
  unit_missing_feedback_id: z.string().optional(), unit_wrong_feedback_id: z.string().optional(),
});
const schema = z.object({
  meta: z.object({ content_version: z.string(), schema_version: z.literal(1), status: z.string() }),
  modules: z.array(label.extend({ module_code: z.string(), description_en: z.string(), route: z.string() })),
  lessons: z.array(label.extend({ lesson_code: z.string(), topic_code: z.string(), pathway_code: z.string() })),
  activities: z.array(activity),
  questions: z.array(question),
  vocabulary: z.array(z.object({ vocabulary_id: z.string(), term_en: z.string(), meaning_vi: z.string(),
    definition_en: z.string(), example_en: z.string().nullable().optional(), audio_asset_id: z.string().nullable().optional() })),
  hints: z.array(z.object({ hint_id: z.string(), activity_code: z.string(), support_type: z.string(), level: z.number(),
    label_en: z.string(), text_en: z.string() })),
  feedback: z.array(z.object({ feedback_id: z.string(), activity_code: z.string(), message_en: z.string() })),
});

export type Activity = z.infer<typeof activity>;
export type Question = z.infer<typeof question>;
export type Vocabulary = z.infer<typeof schema>['vocabulary'][number];

function index<T>(rows: T[], key: keyof T) {
  const map = new Map(rows.map(row => [String(row[key]), row]));
  if (map.size !== rows.length) throw new Error('Duplicate content ID: ' + String(key));
  return map;
}

export function parseContent(input: unknown) {
  const data = schema.parse(input);
  const modules = index(data.modules, 'module_code');
  const lessons = index(data.lessons, 'lesson_code');
  const activities = index(data.activities, 'activity_code');
  const vocabulary = index(data.vocabulary, 'vocabulary_id');
  const questions = index(data.questions, 'question_id');
  const hints = index(data.hints, 'hint_id');
  const feedback = index(data.feedback, 'feedback_id');

  for (const row of data.activities) {
    const code = row.activity_code;
    const owned = (item?: { activity_code: string }) => item?.activity_code === code;
    const valid = modules.get(row.module_code)?.activity_codes.includes(code)
      && lessons.get(row.lesson_code)?.activity_codes.includes(code)
      && [...row.vocabulary_ids, ...(row.learner_content.vocabulary_ids ?? [])].every(id => vocabulary.has(id))
      && row.question_ids.every(id => owned(questions.get(id)))
      && row.hint_ids.every(id => owned(hints.get(id)))
      && row.feedback_ids.every(id => owned(feedback.get(id)))
      && (row.module_code !== 'EXPLAIN' || !!row.response_spec);
    if (!valid) throw new Error('Invalid content links for ' + code);
    for (const id of row.question_ids) {
      const item = questions.get(id)!;
      const links = Object.entries(item).filter(([field]) => field.endsWith('_feedback_id'));
      if (links.some(([, ref]) => typeof ref !== 'string' || !row.feedback_ids.includes(ref))) {
        throw new Error('Invalid question feedback for ' + id);
      }
      if (item.type === 'open_explanation') continue;
      if (!item.expected || !item.correct_feedback_id || !item.incorrect_feedback_id) {
        throw new Error('Missing question rules for ' + id);
      }
    }
  }

  for (const module of data.modules) {
    if (module.activity_codes.some(code => activities.get(code)?.module_code !== module.module_code)) throw new Error('Invalid module activities');
  }
  for (const lesson of data.lessons) {
    if (lesson.activity_codes.some(code => activities.get(code)?.lesson_code !== lesson.lesson_code)) throw new Error('Invalid lesson activities');
  }
  for (const [items, field, idKey] of [
    [data.questions, 'question_ids', 'question_id'],
    [data.hints, 'hint_ids', 'hint_id'],
    [data.feedback, 'feedback_ids', 'feedback_id'],
  ] as const) {
    for (const item of items) {
      const id = (item as Record<string, unknown>)[idKey];
      if (typeof id !== 'string' || !activities.get(item.activity_code)?.[field].includes(id)) throw new Error('Orphan content: ' + String(id));
    }
  }
  return { ...data, byActivity: activities, byVocab: vocabulary, byQuestion: questions, byHint: hints, byFeedback: feedback };
}

export const content = parseContent(source);
export const topicSlug = (topic: string) => topic.replaceAll('_', '-');

export const activityPaths: Record<string, string> = {
  D1_FRACTIONS: '/lessons/fractions',
  D2_SDT: '/lessons/speed-distance-time',
  S1_FRACTION_SHARING: '/activities/fraction-sharing',
  S2_AVERAGE_SPEED: '/activities/average-speed',
  E1_EXPLAIN_FRACTION: '/explain/fractions',
  E2_EXPLAIN_SPEED: '/explain/speed-distance-time',
};

