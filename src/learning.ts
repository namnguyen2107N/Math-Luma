import { createContext, createElement, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { content, type Activity, type Question } from './content';
import type { Result } from './answers';
import { remoteEnabled as shouldUpload, type Account } from './auth-config';

export const storageKey = 'mathluma.learning.v1';
const appVersion = '0.1.0';

type Payload = Record<string, string | number | boolean | null | Record<string, number>>;
export type EventType = 'SESSION_STARTED' | 'MODULE_OPENED' | 'LESSON_STARTED' | 'VOCABULARY_OPENED' | 'AUDIO_PLAYED'
  | 'MODEL_INTERACTION' | 'HINT_REQUESTED' | 'ANSWER_SUBMITTED' | 'FEEDBACK_VIEWED' | 'EXPLANATION_SUBMITTED'
  | 'SUPPORT_OPENED' | 'ACTIVITY_COMPLETED' | 'LESSON_COMPLETED';

interface LearningSession {
  session_id: string;
  started_at: string;
  app_version: string;
  content_version: string;
  storage_mode: 'local' | 'remote';
}
interface LearningEvent {
  event_id: string;
  session_id: string;
  event_type: EventType;
  activity_code: string | null;
  occurred_at: string;
  schema_version: 1;
  payload: Payload;
}
interface Attempt {
  attempt_id: string;
  session_id: string;
  activity_code: string;
  attempt_number: number;
  submitted_at: string;
  answer_type: string;
  answer_value: Record<string, unknown>;
  is_correct: boolean | null;
  feedback_code: string | null;
}
export interface ActivityProgress {
  modelInteractions: number;
  model: Record<string, number>;
  answers: string[];
  attempts: number;
  viewedCheck: boolean;
  submittedExplanation: boolean;
  completed: boolean;
  updatedAt: string;
}
interface Snapshot {
  session: LearningSession;
  sessionStarted?: boolean;
  progress: Record<string, ActivityProgress>;
  events: LearningEvent[];
  attempts: Attempt[];
  lastActivity: string | null;
}

const now = () => new Date().toISOString();
function uuid() {
  if (globalThis.crypto.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

function blankProgress(): ActivityProgress {
  return { modelInteractions: 0, model: {}, answers: [], attempts: 0, viewedCheck: false, submittedExplanation: false, completed: false, updatedAt: now() };
}

export function isComplete(activity: Activity, progress: ActivityProgress) {
  const rule = activity.completion_rule;
  return progress.modelInteractions >= (rule.minimum_model_interactions ?? 0)
    && progress.answers.length >= (rule.minimum_quick_checks ?? 0)
    && (!rule.answer_submitted || progress.answers.length > 0)
    && (!rule.check_prompt_viewed || progress.viewedCheck)
    && (!rule.response_submitted || progress.submittedExplanation);
}

function createLearningStore(account: Account) {
  const remoteEnabled = shouldUpload && !account.demo;
  const mode = remoteEnabled ? 'remote' : 'local';
  const suffix = account.demo ? '' : '.' + account.id;
  const effectKey = mode + '.' + content.meta.content_version + suffix;
  const storageName = storageKey + '.' + effectKey;
  const retryEvent = 'mathluma-sync-retry.' + effectKey;

  const listeners = new Set<() => void>();
  const syncListeners = new Set<() => void>();
  let storageAvailable = true;
  let syncState: 'idle' | 'waiting' | 'syncing' | 'synced' | 'paused' = 'idle';
  let cached: Snapshot | undefined;
  let cachedText: string | null | undefined;

  function makeSnapshot(): Snapshot {
    return {
      session: { session_id: uuid(), started_at: now(), content_version: content.meta.content_version,
        app_version: appVersion, storage_mode: mode },
      progress: {}, events: [], attempts: [], lastActivity: null,
    };
  }

  function read() {
    if (!storageAvailable) return cached ??= makeSnapshot();
    try {
      const text = localStorage.getItem(storageName);
      if (text === cachedText && cached) return cached;
      cachedText = text;
      if (text) {
        const item = JSON.parse(text) as Snapshot;
        if (item.session?.session_id && item.progress && Array.isArray(item.events) && Array.isArray(item.attempts)) {
          return cached = item;
        }
      }
    } catch {
      storageAvailable = false;
    }
    return cached ??= makeSnapshot();
  }

  function write(snapshot: Snapshot) {
    cached = snapshot;
    if (storageAvailable) {
      try {
        cachedText = JSON.stringify(snapshot);
        localStorage.setItem(storageName, cachedText);
      } catch {
        storageAvailable = false;
      }
    }
    listeners.forEach(notify => notify());
  }

  function edit(change: (draft: Snapshot) => void) {
    const run = () => {
      const draft = structuredClone(read());
      if (!draft.sessionStarted) {
        emit(draft, 'SESSION_STARTED', null, {
          content_version: draft.session.content_version, app_version: appVersion, storage_mode: mode,
        });
        draft.sessionStarted = true;
      }
      change(draft);
      if (mode === 'local') {
        draft.events = draft.events.slice(-500);
        draft.attempts = draft.attempts.slice(-250);
      }
      write(draft);
    };
    return navigator.locks?.request('mathluma-store-' + effectKey, run) ?? Promise.resolve().then(run);
  }

  function emit(draft: Snapshot, event_type: EventType, activity_code: string | null, payload: Payload = {}) {
    draft.events.push({
      event_id: uuid(), session_id: draft.session.session_id,
      event_type, activity_code, payload, occurred_at: now(), schema_version: 1,
    });
  }

  function updateActivity(activity: Activity, change: (draft: Snapshot, progress: ActivityProgress) => void) {
    return edit(draft => {
      const code = activity.activity_code;
      const progress = draft.progress[code] ??= blankProgress();
      draft.lastActivity = code;
      progress.updatedAt = now();
      change(draft, progress);
      if (!progress.completed && isComplete(activity, progress)) {
        progress.completed = true;
        emit(draft, 'ACTIVITY_COMPLETED', code, { lesson_code: activity.lesson_code });
        const lesson = content.lessons.find(item => item.lesson_code === activity.lesson_code);
        if (lesson?.activity_codes.every(id => draft.progress[id]?.completed)) {
          emit(draft, 'LESSON_COMPLETED', code, { lesson_code: lesson.lesson_code, completion_status: 'completed' });
        }
      }
    });
  }

  const actions = {
    open(activity: Activity) {
      return edit(draft => {
        const code = activity.activity_code;
        if (!draft.progress[code]) {
          emit(draft, 'LESSON_STARTED', code, { lesson_code: activity.lesson_code, module_code: activity.module_code });
          draft.progress[code] = blankProgress();
        }
        draft.lastActivity = code;
      });
    },
    event(type: EventType, code: string | null, payload?: Payload) {
      return edit(draft => emit(draft, type, code, payload));
    },
    model(activity: Activity, values: Record<string, number>, action: string) {
      return updateActivity(activity, (draft, progress) => {
        progress.model = values;
        if (action !== 'RESET_MODEL') progress.modelInteractions += 1;
        emit(draft, 'MODEL_INTERACTION', activity.activity_code, {
          model_code: activity.interaction_spec?.model_code ?? 'MODEL', action_code: action, state_summary: values,
        });
      });
    },
    answer(activity: Activity, question: Question, result: Result) {
      if (result.status === 'invalid' || result.status === 'empty') return Promise.resolve();
      return updateActivity(activity, (draft, progress) => {
        const attemptId = uuid();
        progress.attempts += 1;
        if (!progress.answers.includes(question.question_id)) progress.answers.push(question.question_id);
        draft.attempts.push({
          attempt_id: attemptId, session_id: draft.session.session_id, activity_code: activity.activity_code,
          attempt_number: progress.attempts, submitted_at: now(), answer_type: question.type,
          answer_value: { ...result.normalized, question_id: question.question_id, state: result.status },
          is_correct: result.status === 'correct', feedback_code: result.feedbackId ?? null,
        });
        emit(draft, 'ANSWER_SUBMITTED', activity.activity_code, {
          question_id: question.question_id, attempt_number: progress.attempts, answer_type: question.type,
          is_correct: result.status === 'correct', feedback_code: result.feedbackId ?? null,
        });
        emit(draft, 'FEEDBACK_VIEWED', activity.activity_code, {
          question_id: question.question_id, feedback_code: result.feedbackId ?? null, state: result.status,
        });
      });
    },
    viewCheck(activity: Activity) {
      return updateActivity(activity, (_draft, progress) => { progress.viewedCheck = true; });
    },
    explain(activity: Activity, length: number, language: string) {
      return updateActivity(activity, (draft, progress) => {
        const reference = uuid();
        progress.attempts += 1;
        progress.submittedExplanation = true;
        const metadata = { response_reference: reference, text_length: length, language_mode: language };
        draft.attempts.push({
          attempt_id: reference, session_id: draft.session.session_id, activity_code: activity.activity_code,
          attempt_number: progress.attempts, submitted_at: now(), answer_type: 'open_explanation', answer_value: metadata,
          is_correct: null, feedback_code: null,
        });
        emit(draft, 'EXPLANATION_SUBMITTED', activity.activity_code, metadata);
      });
    },
  };

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }

  function setSync(state: typeof syncState) {
    syncState = state;
    syncListeners.forEach(notify => notify());
  }

  async function flush() {
    const snapshot = read();
    if (!snapshot.events.length && !snapshot.attempts.length) return;
    const { remote } = await import('./remote');
    const events = snapshot.events.slice(0, 100);
    const attempts = snapshot.attempts.slice(0, 100);
    setSync('syncing');
    await remote(account.id, snapshot.session, attempts, events);
    const eventIds = new Set(events.map(event => event.event_id));
    const attemptIds = new Set(attempts.map(attempt => attempt.attempt_id));
    await edit(draft => {
      draft.events = draft.events.filter(event => !eventIds.has(event.event_id));
      draft.attempts = draft.attempts.filter(attempt => !attemptIds.has(attempt.attempt_id));
    });
    setSync('synced');
  }

  function start() {
    void edit(() => {});
    let stopped = false;
    let running = false;
    let timer = 0;
    let failures = 0;
    let delay = 1500;
    const maxFailures = 6;
    function schedule(wait = 900) {
      if (stopped || running || !remoteEnabled || failures >= maxFailures) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void sync(), wait);
    }
    async function sync() {
      if (stopped || running) return;
      if (!navigator.onLine) { setSync('waiting'); return; }
      running = true;
      try {
        await (navigator.locks?.request('mathluma-sync-' + effectKey, flush) ?? flush());
        failures = 0;
        delay = 1500;
      } catch {
        failures += 1;
        setSync(failures >= maxFailures ? 'paused' : 'waiting');
        delay = Math.min(delay * 2, 60_000);
      } finally {
        running = false;
        if (read().events.length || read().attempts.length) schedule(delay);
      }
    }
    function changed(event: StorageEvent) {
      if (event.key === storageName || event.key === null) {
        cachedText = undefined;
        if (!event.newValue) cached = undefined;
        listeners.forEach(notify => notify());
      }
    }
    const unsubscribe = subscribe(() => schedule());
    function retry() {
      failures = 0;
      delay = 1500;
      schedule(50);
    }
    window.addEventListener('online', retry);
    window.addEventListener(retryEvent, retry);
    window.addEventListener('storage', changed);
    schedule();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      unsubscribe();
      window.removeEventListener('online', retry);
      window.removeEventListener(retryEvent, retry);
      window.removeEventListener('storage', changed);
    };
  }

  function subscribeSync(notify: () => void) {
    syncListeners.add(notify);
    return () => { syncListeners.delete(notify); };
  }

  return {
    actions, read, subscribe, start, subscribeSync,
    remoteEnabled,
    getSyncState: () => syncState,
    isPersistent: () => storageAvailable,
    retry: () => window.dispatchEvent(new Event(retryEvent)),
  };
}

const LearningContext = createContext<ReturnType<typeof createLearningStore> | null>(null);

export function LearningProvider({ account, children }: { account: Account; children: ReactNode }) {
  const [store] = useState(() => createLearningStore(account));
  useEffect(store.start, [store]);
  return createElement(LearningContext.Provider, { value: store }, children);
}

function useLearningStore() {
  const store = useContext(LearningContext);
  if (!store) throw new Error('LearningProvider is missing.');
  return store;
}

export function useLearningActions() {
  return useLearningStore().actions;
}

export function useLearning() {
  const store = useLearningStore();
  return useSyncExternalStore(store.subscribe, store.read);
}

export function useStorageStatus() {
  const store = useLearningStore();
  const sync = useSyncExternalStore(store.subscribeSync, store.getSyncState);
  const persistent = useSyncExternalStore(store.subscribe, store.isPersistent);
  return { remoteEnabled: store.remoteEnabled, sync, persistent, retry: store.retry };
}

