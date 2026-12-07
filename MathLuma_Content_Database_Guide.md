# MathLuma Content Database Guide

## Source of truth

`src/content/content.v1.json` is the versioned content database used by the React application. It is intentionally bundled as one JSON document for the MVP. Its top-level arrays are normalized collections connected through stable IDs.

## Collections and relationships

| Collection | Primary key | Relationships | Purpose |
|---|---|---|---|
| `modules` | `module_code` | `activity_codes[]` -> activities | Discover, Solve and Explain module metadata |
| `lessons` | `lesson_code` | `activity_codes[]` -> activities | Topic pathway across modules |
| `activities` | `activity_code` | `vocabulary_ids[]`, `question_ids[]`, `hint_ids[]`, `feedback_ids[]` | Learning activity copy, objectives, interaction configuration and evidence map |
| `vocabulary` | `vocabulary_id` | Referenced by activities | English term, Vietnamese meaning, English definition and optional example/audio ID |
| `questions` | `question_id` | `activity_code` -> activities; feedback IDs -> feedback | Quick-check questions and main problem response rules |
| `hints` | `hint_id` | `activity_code` -> activities | Contextualized linguistic and mathematical hints |
| `feedback` | `feedback_id` | `activity_code` -> activities | Pre-authored feedback messages |

## Implemented inventory

- Activities: `D1_FRACTIONS`, `D2_SDT`, `S1_FRACTION_SHARING`, `S2_AVERAGE_SPEED`, `E1_EXPLAIN_FRACTION`, `E2_EXPLAIN_SPEED`.
- Vocabulary: 25 records. `VOC_CAR` is a supplemental record because the term appears in the average-speed problem but was not a separate glossary row in the content source.
- Questions: 10 records, including 6 quick checks, 2 main answer questions and 2 open explanation prompts.
- Hints: 9 records.
- Feedback: 26 records.

## Application integration

`src/lib/content/schema.ts` defines the Zod runtime schema. `src/lib/content/contentRepository.ts` validates the JSON at application startup, checks duplicate keys and verifies references between collections. React components retrieve the content through this repository; instructional copy and answer-feedback IDs should not be duplicated in page components.

The answer evaluator reads expected values, accepted units, equivalent-format policy and feedback IDs from the relevant `questions` records. The interface-specific labels (for example, navigation labels and button text) remain in React because they are product UI microcopy rather than lesson content.

## How to edit content

1. Edit the relevant JSON record in `src/content/content.v1.json`.
2. Preserve existing IDs when only correcting wording, translation or examples.
3. When a new record is needed, create a unique stable ID and connect it from the owning activity.
4. When a question uses a feedback record, set the appropriate `*_feedback_id` and include the feedback ID in the activity's `feedback_ids` list.
5. Keep `meta.status`, activity `content_status` and vocabulary `review_status` as draft until the relevant Mathematics, English-language and instructional reviews are recorded.
6. Increment `meta.content_version` for a released content revision and update `content_version` on affected activities.
7. Run `python scripts/validate_content.py` and, after dependencies are installed, `npm run typecheck`, `npm test` and `npm run build`.

## Content-specific implementation rules

- S1 accepts an equivalent fraction such as `2/4`; `0.5` is identified as numerically equivalent but is not accepted as the requested fraction format.
- S2 evaluates the numerical value and unit separately. The configured accepted units are stored in its question record.
- D2's MVP interactive model uses distance values in 60 km increments and times from 1 to 6 hours. Every configured combination yields a whole-number speed, keeping the current activity aligned with the Grade 5 learning scope.
- Explain activities have `store_raw_response: false`. The app stores the response length, selected language mode and a generated response reference in the event record, not the learner's free-text explanation.
- Pronunciation currently uses browser speech synthesis. No reviewed audio recording files are bundled.

## Review status and intended use

The supplied JSON is an implementation draft converted from Document 04. The content validator checks structure and references; it does not establish mathematical correctness, linguistic quality or pedagogical validity. Obtain Mathematics, English-language and instructional review before using the prototype with students.
