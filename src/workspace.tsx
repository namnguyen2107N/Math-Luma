import { Fragment, useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { activityPaths, content, topicSlug, type Activity, type Question, type Vocabulary } from './content';
import { evaluate, type Result } from './answers';
import { useLearning, useLearningActions, type ActivityProgress } from './learning';
import { Breadcrumb } from './app';
import { FractionDiagram, Icon, JourneyDiagram } from './illustrations';

type OpenWord = (word: Vocabulary) => void;
const supportOptions = [
  { type: 'language', label: 'Words', icon: 'book' },
  { type: 'mathematical_interpretation', label: 'Understanding the math', icon: 'pie' },
  { type: 'strategy', label: 'Choosing a strategy', icon: 'light' },
];
const labels: Record<string, string> = { DISCOVER: 'Discover', SOLVE: 'Solve', EXPLAIN: 'Explain' };

function VocabularyText({ text, words, open }: { text: string; words: Vocabulary[]; open: OpenWord }) {
  const lookup = new Map(words.map(item => [item.term_en.toLowerCase(), item]));
  for (const [alias, term] of [['travels', 'travel'], ['travelled', 'travel'], ['kilometers', 'kilometer'], ['hours', 'hour'], ['halves', 'half']]) {
    const entry = lookup.get(term);
    if (entry) lookup.set(alias, entry);
  }
  const pattern = [...lookup.keys()].sort((left, right) => right.length - left.length)
    .map(text => text.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')).join('|');
  if (!pattern) return <>{text}</>;
  return <>{text.split(new RegExp('\\b(' + pattern + ')\\b', 'gi')).map((part, index) => {
    const item = lookup.get(part.toLowerCase());
    return item ? <button className="inline-term" key={index} type="button" onClick={() => open(item)}>{part}</button> : <Fragment key={index}>{part}</Fragment>;
  })}</>;
}

function VocabularyDialog({ word, close, activity }: { word: Vocabulary; close: () => void; activity: Activity }) {
  const learning = useLearningActions();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [audio, setAudio] = useState('');
  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement;
    if (element && !element.open) element.showModal();
    return () => {
      if (element?.open) element.close();
      window.speechSynthesis?.cancel();
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);
  function play() {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      setAudio('Pronunciation is unavailable on this device. You can read the word above.');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(word.term_en);
    utterance.lang = 'en-US';
    utterance.rate = .82;
    utterance.onstart = () => {
      setAudio('Playing pronunciation…');
      void learning.event('AUDIO_PLAYED', activity.activity_code, { vocabulary_id: word.vocabulary_id });
    };
    utterance.onend = () => setAudio('');
    utterance.onerror = () => setAudio('Pronunciation is unavailable. The definition is still shown here.');
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }
  return <dialog ref={dialog} className="vocab-dialog" aria-labelledby={title}
    onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="dialog-card">
      <div className="dialog-heading"><span className="module-icon mint"><Icon name="book" size={24}/></span>
        <button className="icon-button" type="button" onClick={close} aria-label="Close vocabulary" autoFocus><Icon name="close"/></button></div>
      <h2 id={title}>{word.term_en}</h2>
      <p className="definition-vi" lang="vi">{word.meaning_vi}</p>
      <p>{word.definition_en}</p>
      {word.example_en && <blockquote>{word.example_en}</blockquote>}
      <button className="button secondary" type="button" onClick={play}><Icon name="volume" size={20}/> Play pronunciation</button>
      <div role="status" className="audio-status">{audio}</div>
    </div>
  </dialog>;
}

function WordBank({ words, open }: { words: Vocabulary[]; open: OpenWord }) {
  return <section className="card support-card">
    <h2><Icon name="book" size={22}/> Vocabulary</h2>
    <div className="chip-list">{words.map(word => <button key={word.vocabulary_id} className="chip" type="button" onClick={() => open(word)}>{word.term_en}</button>)}</div>
  </section>;
}

function Stepper({ label, value, min, max, step = 1, unit, set }: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string; set: (value: number) => void;
}) {
  return <div className="stepper"><span>{label}</span>
    <div className="stepper-controls" role="group" aria-label={label}>
      <button type="button" aria-label={'Decrease ' + label.toLowerCase()} disabled={value <= min} onClick={() => set(value - step)}>−</button>
      <output aria-live="polite">{value}{unit && ' ' + unit}</output>
      <button type="button" aria-label={'Increase ' + label.toLowerCase()} disabled={value >= max} onClick={() => set(value + step)}>+</button>
    </div>
  </div>;
}

function Model({ activity, progress, discovering, open, words }: {
  activity: Activity; progress?: ActivityProgress; discovering: boolean; open: OpenWord; words: Vocabulary[];
}) {
  const learning = useLearningActions();
  const spec = activity.interaction_spec;
  const fraction = spec?.model_code === 'FRACTION_MODEL';
  const initial = spec?.initial_state ?? {};
  const [values, setValues] = useState(() => ({ ...initial, ...progress?.model }));
  const constraints = spec?.constraints ?? {};
  const parts = values.parts_total ?? 2;
  const selected = values.selected_parts ?? 1;
  const distance = values.distance_km ?? 60;
  const hours = values.time_hours ?? 1;
  const minParts = Number(constraints.parts_total_min ?? 2);
  const maxParts = Number(constraints.parts_total_max ?? 8);
  const minSelected = Number(constraints.selected_parts_min ?? 1);
  const text = (value: string) => <VocabularyText text={value} words={words} open={open}/>;
  function set(next: Record<string, number>, action: string) {
    setValues(next);
    void learning.model(activity, next, action);
  }
  return <section className="card model-card">
    <div className="card-heading"><h2>{fraction ? 'Fraction model' : 'Journey model'}</h2>
      <button className="button text-button" type="button" onClick={() => set(initial, 'RESET_MODEL')}><Icon name="reset" size={19}/> Reset model</button></div>
    {discovering && activity.learner_content.instruction_en && <p>{text(activity.learner_content.instruction_en)}</p>}
    <div className={'model-stage ' + (fraction ? 'mint' : 'sky')}>
      {fraction
        ? <><FractionDiagram parts={parts} selected={selected}/>
          {discovering && <div className="model-summary" aria-live="polite">
            <span className="fraction-number">{selected}<span/>{parts}</span>
            <span>{text('Numerator')}: {selected}<br/>{text('Denominator')}: {parts}</span>
          </div>}</>
        : <><JourneyDiagram distance={distance} hours={hours}/>
          <div className="model-summary" aria-live="polite"><strong>{distance / hours} km/h</strong><span>{activity.learner_content.formula_en}</span></div></>}
    </div>
    <div className="stepper-grid">
      {fraction ? <>
        <Stepper label="Equal parts" value={parts} min={minParts} max={maxParts}
          set={value => set({ parts_total: value, selected_parts: Math.min(selected, value) }, 'SET_PARTS_TOTAL')}/>
        <Stepper label="Shaded parts" value={selected} min={minSelected} max={parts}
          set={value => set({ parts_total: parts, selected_parts: value }, 'SET_SELECTED_PARTS')}/>
      </> : <>
        <Stepper label="Distance" value={distance} min={Number(constraints.distance_min)} max={Number(constraints.distance_max)}
          step={Number(constraints.distance_step)} unit="km" set={value => set({ distance_km: value, time_hours: hours }, 'SET_DISTANCE')}/>
        <Stepper label="Time" value={hours} min={Number(constraints.time_min)} max={Number(constraints.time_max)}
          unit="h" set={value => set({ distance_km: distance, time_hours: value }, 'SET_TIME')}/>
      </>}
    </div>
    {!fraction && activity.learner_content.guiding_questions && <details className="disclosure">
      <summary>Compare two journeys</summary>
      <div>{activity.learner_content.guiding_questions.map(item => <p key={item.question_en}>{item.question_en}</p>)}</div>
    </details>}
  </section>;
}

function AnswerForm({ question, activity, words, open, showPrompt = true }: {
  question: Question; activity: Activity; words: Vocabulary[]; open: OpenWord; showPrompt?: boolean;
}) {
  const learning = useLearningActions();
  const [answer, setAnswer] = useState('');
  const [unit, setUnit] = useState('');
  const [result, setResult] = useState<Result>();
  const [submitting, setSubmitting] = useState(false);
  const id = useId();
  const feedback = useRef<HTMLDivElement>(null);
  const numericWithUnit = question.type === 'numeric_with_unit';
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const evaluation = evaluate(question, answer, unit);
    setResult(evaluation);
    setSubmitting(true);
    try {
      await learning.answer(activity, question, evaluation);
    } finally {
      setSubmitting(false);
    }
  }
  useEffect(() => { if (result) feedback.current?.focus(); }, [result]);
  const text = result?.feedbackId ? content.byFeedback.get(result.feedbackId)?.message_en : result?.message;
  const status = result?.status;
  const caption = status === 'correct' ? 'Correct!' : status === 'partial' ? 'Almost there' : status === 'incorrect' ? 'Try again' : 'Check your answer format';
  return <form className="answer-form" onSubmit={submit} noValidate aria-label={question.prompt_en}>
    {showPrompt && <p className="question-text" id={id + '-prompt'}><VocabularyText text={question.prompt_en} words={words} open={open}/></p>}
    {question.options ? <fieldset className="answer-options">
      <legend className="sr-only">Choose an answer</legend>
      {question.options.map(option => <label key={option.value} className={answer === option.value ? 'picked' : ''}>
        <input type="radio" name={id+'-answer'} value={option.value} checked={answer === option.value} onChange={() => { setAnswer(option.value); setResult(undefined); }}/>
        <span>{option.label_en}</span>
      </label>)}
    </fieldset> : <div className="fields">
      <div><label htmlFor={id}>Your answer</label>
        <input id={id} value={answer} autoComplete="off" maxLength={64}
          placeholder={question.type === 'fraction_input' ? 'e.g. 3/8' : 'Enter a number'}
          inputMode={question.type === 'short_numeric' ? 'numeric' : undefined}
          aria-invalid={status === 'invalid' || status === 'empty' || undefined}
          onChange={event => { setAnswer(event.target.value); setResult(undefined); }}/></div>
      {numericWithUnit && <div><label htmlFor={id+'-unit'}>Unit</label>
        <select id={id+'-unit'} value={unit} onChange={event => { setUnit(event.target.value); setResult(undefined); }}>
          <option value="">Choose a unit</option><option value="km/h">km/h</option><option value="km">km</option><option value="h">h</option><option value="m/h">m/h</option>
        </select></div>}
    </div>}
    <button type="submit" className="button primary" disabled={submitting}>Check answer <Icon name="arrow" size={19}/></button>
    {result && <div ref={feedback} tabIndex={-1} className={'feedback ' + status} role="status">
      <Icon name={status === 'correct' ? 'check' : 'light'} size={23}/>
      <div><strong>{caption}</strong><p>{text}</p></div>
    </div>}
  </form>;
}

function HintPanel({ activity }: { activity: Activity }) {
  const learning = useLearningActions();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string>();
  const [revealed, setRevealed] = useState<string[]>([]);
  const id = useId();
  const hints = activity.hint_ids.map(key => content.byHint.get(key)!).sort((left, right) => left.level - right.level);
  function reveal(hint: typeof hints[number]) {
    if (revealed.includes(hint.hint_id)) return;
    setRevealed(previous => [...previous, hint.hint_id]);
    void learning.event('HINT_REQUESTED', activity.activity_code, { hint_id: hint.hint_id, hint_level: hint.level, support_type: hint.support_type });
  }
  const active = hints.find(hint => hint.support_type === selected);
  const optional = hints.filter(hint => hint.support_type === 'formula' || hint.support_type === 'check');
  return <section className="card support-card hint-card">
    <button type="button" className="panel-toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
      <span><Icon name="light" size={23}/> Need a hint?</span><Icon name="chevron" size={18}/>
    </button>
    {open && <div id={id} className="hint-content">
      <div className="hint-buttons">{supportOptions.map(option => <button key={option.type} type="button" className="chip"
        aria-pressed={selected === option.type} onClick={() => {
          setSelected(option.type);
          const hint = hints.find(item => item.support_type === option.type);
          if (hint) reveal(hint);
        }}><Icon name={option.icon} size={17}/> {option.label}</button>)}</div>
      {active && <p className="hint-note" role="status">{active.text_en}</p>}
      {active && optional.filter(item => item.support_type !== 'formula' || selected === 'strategy').map(hint => <div key={hint.hint_id}>
        {revealed.includes(hint.hint_id) ? <p className="hint-note" role="status">{hint.text_en}</p>
          : <button className="button text-button" type="button" onClick={() => reveal(hint)}>{hint.support_type === 'formula' ? 'Show formula hint' : 'Show checking hint'}</button>}
      </div>)}
    </div>}
  </section>;
}

function Explain({ activity, words, open, progress }: {
  activity: Activity; words: Vocabulary[]; open: OpenWord; progress?: ActivityProgress;
}) {
  const learning = useLearningActions();
  const [draft, setDraft] = useState('');
  const [review, setReview] = useState('');
  const [language, setLanguage] = useState('unspecified');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const instruction = useId();
  const learner = activity.learner_content;
  const spec = activity.response_spec!;
  const languages: Record<string, string> = { en: 'English', vi: 'Vietnamese', mixed: 'English and Vietnamese', unspecified: 'Prefer not to say' };
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending) return;
    const text = draft.trim();
    if (!text || text.length > spec.max_characters) {
      setError(!text ? 'Write a sentence about your thinking before submitting.' : 'Shorten your explanation before submitting.');
      input.current?.focus();
      return;
    }
    setSending(true);
    setError('');
    try {
      await learning.explain(activity, text.length, language);
      setReview(text);
    } finally {
      setSending(false);
    }
  }
  function insert(frame: string, index: number) {
    const element = input.current;
    if (!element) return;
    const start = element.selectionStart;
    const end = element.selectionEnd;
    const insertText = (start && !/\s/.test(draft[start-1]) ? ' ' : '') + frame.replace(/(?:…|\.+)\s*$/, '') + ' ';
    const value = draft.slice(0, start) + insertText + draft.slice(end);
    if (value.length > spec.max_characters) { setError('Make room before inserting a sentence starter.'); return; }
    setDraft(value);
    setError('');
    requestAnimationFrame(() => { element.focus(); element.setSelectionRange(start + insertText.length, start + insertText.length); });
    void learning.event('SUPPORT_OPENED', activity.activity_code, { support_type: 'sentence_frame', index });
  }
  return <>
    <section className="card activity-card">
      <h2><VocabularyText text={learner.main_prompt_en ?? ''} words={words} open={open}/></h2>
      <p id={instruction}>{learner.submission_instruction_en}</p>
      <form onSubmit={submit} className="explanation-form" noValidate>
        <label htmlFor="explanation">Your explanation</label>
        <textarea id="explanation" ref={input} rows={6} value={draft} maxLength={spec.max_characters} aria-invalid={!!error}
          aria-describedby={instruction + ' explanation-count explanation-privacy' + (error ? ' explanation-error' : '')}
          onChange={event => { setDraft(event.target.value); setError(''); }} placeholder="Write what you did and why…"/>
        <div className="field-notes"><span id="explanation-privacy">Leave out names and personal details.</span><span id="explanation-count">{draft.length}/{spec.max_characters}</span></div>
        {error && <p className="input-error" id="explanation-error" role="alert">{error}</p>}
        <div className="explain-actions">
          <div><label htmlFor="language-mode">Writing language (optional)</label><select id="language-mode" value={language}
            onChange={event => setLanguage(event.target.value)}>{spec.language_mode_options.map(option => <option key={option} value={option}>{languages[option]}</option>)}</select></div>
          <button type="submit" className="button primary" disabled={sending}>Submit explanation <Icon name="arrow" size={19}/></button>
        </div>
      </form>
      {(review || progress?.submittedExplanation) && <div className="feedback correct" role="status">
        <Icon name="check" size={23}/><div><strong>Explanation submitted</strong>
          {review ? <p className="review-text">{review}</p> : <p>You completed this activity. Submitted text is available only while the activity is open.</p>}</div>
      </div>}
    </section>
    <section className="card support-card sentence-card">
      <h2><Icon name="message" size={22}/> Sentence starters</h2>
      <div className="chip-list">{learner.sentence_frames?.map((frame, index) => <button className="chip" key={frame}
        type="button" onClick={() => insert(frame, index)}>{frame}</button>)}</div>
      <details className="disclosure" onToggle={event => {
        if (event.currentTarget.open) void learning.event('SUPPORT_OPENED', activity.activity_code, { support_type: 'reasoning_prompts' });
      }}><summary>Questions to help you think</summary><ul>{learner.reasoning_prompts?.map(prompt => <li key={prompt}>{prompt}</li>)}</ul></details>
    </section>
  </>;
}

export function ActivityPage({ activity }: { activity: Activity }) {
  const learning = useLearningActions();
  const { progress } = useLearning();
  const current = progress[activity.activity_code];
  const [word, setWord] = useState<Vocabulary | null>(null);
  useEffect(() => { void learning.open(activity); }, [activity]);
  const module = content.modules.find(item => item.module_code === activity.module_code)!;
  const lesson = content.lessons.find(item => item.lesson_code === activity.lesson_code)!;
  const topicPage = module.route + '/' + topicSlug(lesson.topic_code);
  const index = lesson.activity_codes.indexOf(activity.activity_code);
  const next = lesson.activity_codes[index + 1];
  const questions = activity.question_ids.map(key => content.byQuestion.get(key)!);
  const words = activity.vocabulary_ids.map(key => content.byVocab.get(key)!);
  const discovering = activity.module_code === 'DISCOVER';
  const solving = activity.module_code === 'SOLVE';
  const speedProblem = activity.activity_code === 'S2_AVERAGE_SPEED';
  const learner = activity.learner_content;
  const theme = discovering ? 'sky' : solving ? 'mint' : 'lilac';
  function open(entry: Vocabulary) {
    setWord(entry);
    void learning.event('VOCABULARY_OPENED', activity.activity_code, { vocabulary_id: entry.vocabulary_id });
  }
  function text(value?: string) { return value && <VocabularyText text={value} words={words} open={open}/>; }
  return <section className="shell interior workspace">
    <Breadcrumb entries={[{ name: labels[activity.module_code], to: module.route }, { name: lesson.title_en, to: topicPage }, { name: activity.title_en }]}/>
    <header className={'interior-heading ' + theme}>
      <span className="module-icon"><Icon name={discovering ? 'compass' : solving ? 'pencil' : 'message'} size={29}/></span>
      <div><div className="step-label">{labels[activity.module_code]} · Step {index + 1} of {lesson.activity_codes.length}</div>
        <h1>{activity.title_en}</h1><p>{activity.objectives.math[0]}</p></div>
      <span className="time-label"><Icon name="clock" size={18}/> {activity.estimated_minutes} min</span>
    </header>
    <div className="workspace-grid">
      <div className="workspace-main">
        {discovering && <>
          <section className="card activity-card"><h2>{text(learner.introduction_en)}</h2>
            {learner.introduction_vi && <details className="disclosure"><summary lang="vi">Giải thích tiếng Việt</summary>
              <p lang="vi">{learner.introduction_vi}</p>{learner.instruction_vi && <p lang="vi">{learner.instruction_vi}</p>}</details>}
          </section>
          <Model activity={activity} progress={current} discovering words={words} open={open}/>
          <section className="card activity-card quick-check"><h2>Quick check</h2>
            <p>Try at least one question. You can practice all three.</p>
            {questions.map(question => <AnswerForm key={question.question_id} question={question} activity={activity} words={words} open={open}/>)}
          </section>
        </>}
        {solving && <>
          <section className="card activity-card">
            <h2>{text(questions[0].prompt_en)}</h2><p>{learner.read_en}</p>
            <h3>Given / Find</h3><p>{text(learner.interpret_en)}</p>
            <dl className="given-grid">{learner.data_table?.map(row => <div key={row.label_en ?? row.quantity_en}>
              <dt>{text(row.label_en ?? row.quantity_en)}{row.status === 'To find' && <small>Find</small>}</dt><dd>{text(row.value)}</dd>
            </div>)}</dl>
          </section>
          {speedProblem ? <section className="card model-card"><h2>Journey model</h2><p>{text(learner.strategize_en)}</p>
            <div className="model-stage sky"><JourneyDiagram distance={120} hours={2} showSpeed={false}/></div>
          </section> : <Model activity={activity} progress={current} discovering={false} words={words} open={open}/>}
          <section className="card activity-card"><h2>Your answer</h2><p>{text(learner.solve_en)}</p>
            <AnswerForm question={questions[0]} activity={activity} words={words} open={open} showPrompt={false}/>
            {Boolean(current?.answers.length) && <details className="disclosure check-step" onToggle={event => {
              if (event.currentTarget.open) void learning.viewCheck(activity);
            }}><summary>Review your thinking</summary><p>{text(learner.check_en)}</p></details>}
          </section>
        </>}
        {!discovering && !solving && <Explain activity={activity} words={words} open={open} progress={current}/>}
        <section className="card next-card" aria-label="Activity navigation">
          <div><h2>{current?.completed ? 'Activity complete!' : 'Next step'}</h2>
            {current?.completed ? <p>{next ? 'Ready for ' + content.byActivity.get(next)!.title_en + '?' : 'See how far you’ve come.'}</p>
              : <p>{discovering ? 'Change the model and answer a quick check to continue.' : solving ? 'Check your answer and open the review to continue.' : 'Submit an explanation to continue.'}</p>}</div>
          {current?.completed && <Link className="button primary" to={next ? activityPaths[next] : '/progress'}>
            {next ? 'Continue' : 'My progress'}<Icon name="arrow" size={20}/></Link>}
          {!current?.completed && <Link className="button secondary" to={topicPage}><Icon name="back" size={19}/> Back to topic</Link>}
        </section>
      </div>
      <aside className="workspace-support" aria-label="Learning support">
        <WordBank words={words} open={open}/>
        {solving && <HintPanel activity={activity}/>}
      </aside>
    </div>
    {word && <VocabularyDialog word={word} activity={activity} close={() => setWord(null)}/>}
  </section>;
}

