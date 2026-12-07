#!/usr/bin/env python3
"""Validate the standalone MathLuma content JSON export."""
import json
from pathlib import Path

path = Path(__file__).with_name('MathLuma_Content_Database_v1.0.0.json')
data = json.loads(path.read_text(encoding='utf-8'))
errors = []

def unique(items, key, label):
    values = [item[key] for item in items]
    duplicates = sorted({value for value in values if values.count(value) > 1})
    if duplicates:
        errors.append(f'Duplicate {label}: {duplicates}')
    return set(values)

activity_ids = unique(data['activities'], 'activity_code', 'activity_code')
vocab_ids = unique(data['vocabulary'], 'vocabulary_id', 'vocabulary_id')
question_ids = unique(data['questions'], 'question_id', 'question_id')
hint_ids = unique(data['hints'], 'hint_id', 'hint_id')
feedback_ids = unique(data['feedback'], 'feedback_id', 'feedback_id')
module_ids = unique(data['modules'], 'module_code', 'module_code')
lesson_ids = unique(data['lessons'], 'lesson_code', 'lesson_code')
activity_map = {item['activity_code']: item for item in data['activities']}
feedback_map = {item['feedback_id']: item for item in data['feedback']}

for activity in data['activities']:
    for field, known in [('vocabulary_ids', vocab_ids), ('question_ids', question_ids), ('hint_ids', hint_ids), ('feedback_ids', feedback_ids)]:
        for ref in activity.get(field, []):
            if ref not in known:
                errors.append(f"{activity['activity_code']} references missing {field}: {ref}")
    if activity['module_code'] not in module_ids:
        errors.append(f"{activity['activity_code']} references missing module {activity['module_code']}")
    if activity['lesson_code'] not in lesson_ids:
        errors.append(f"{activity['activity_code']} references missing lesson {activity['lesson_code']}")
    for field, collection, id_key in [('question_ids', data['questions'], 'question_id'), ('hint_ids', data['hints'], 'hint_id'), ('feedback_ids', data['feedback'], 'feedback_id')]:
        lookup = {item[id_key]: item for item in collection}
        for ref in activity.get(field, []):
            if ref in lookup and lookup[ref]['activity_code'] != activity['activity_code']:
                errors.append(f"{activity['activity_code']} references {ref} owned by {lookup[ref]['activity_code']}")

for module in data['modules']:
    for code in module['activity_codes']:
        if code not in activity_map:
            errors.append(f"{module['module_code']} references missing activity {code}")
        elif activity_map[code]['module_code'] != module['module_code']:
            errors.append(f"{module['module_code']} lists activity {code} assigned elsewhere")
for lesson in data['lessons']:
    for code in lesson['activity_codes']:
        if code not in activity_map:
            errors.append(f"{lesson['lesson_code']} references missing activity {code}")
        elif activity_map[code]['lesson_code'] != lesson['lesson_code']:
            errors.append(f"{lesson['lesson_code']} lists activity {code} assigned elsewhere")

for question in data['questions']:
    if question['activity_code'] not in activity_ids:
        errors.append(f"{question['question_id']} references missing activity {question['activity_code']}")
    for key in ('correct_feedback_id', 'incorrect_feedback_id', 'equivalent_feedback_id', 'invalid_feedback_id', 'empty_feedback_id', 'unit_missing_feedback_id', 'unit_wrong_feedback_id'):
        ref = question.get(key)
        if ref and ref not in feedback_map:
            errors.append(f"{question['question_id']} references missing feedback {ref}")
for collection in ('hints', 'feedback'):
    for item in data[collection]:
        if item['activity_code'] not in activity_ids:
            errors.append(f"{item.get('hint_id', item.get('feedback_id'))} references missing activity")

# The MVP's distance choices (multiples of 60) and time choices (1-6) must give integer speeds.
d2 = activity_map.get('D2_SDT')
if d2:
    constraints = d2.get('interaction_spec', {}).get('constraints', {})
    dmin, dmax, dstep = (constraints.get(k) for k in ('distance_min', 'distance_max', 'distance_step'))
    tmin, tmax = (constraints.get(k) for k in ('time_min', 'time_max'))
    if not all(isinstance(v, int) and v > 0 for v in (dmin, dmax, dstep, tmin, tmax)):
        errors.append('D2_SDT model constraints must be positive integers')
    elif dmax < dmin or tmax < tmin:
        errors.append('D2_SDT model constraints have invalid ranges')
    else:
        for distance in range(dmin, dmax + 1, dstep):
            for hours in range(tmin, tmax + 1):
                if distance % hours:
                    errors.append(f'D2_SDT can produce a non-integer speed for {distance} km / {hours} h')
                    break

for code in ('E1_EXPLAIN_FRACTION', 'E2_EXPLAIN_SPEED'):
    if activity_map.get(code, {}).get('response_spec', {}).get('store_raw_response') is not False:
        errors.append(f'{code} must keep store_raw_response=false')

if errors:
    print('CONTENT VALIDATION FAILED')
    print('\n'.join(f'- {e}' for e in errors))
    raise SystemExit(1)
print('CONTENT VALIDATION PASSED')
print(f"version={data['meta']['content_version']} activities={len(activity_ids)} vocabulary={len(vocab_ids)} questions={len(question_ids)} hints={len(hint_ids)} feedback={len(feedback_ids)}")
