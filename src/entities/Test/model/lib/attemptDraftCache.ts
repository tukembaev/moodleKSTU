import type { SavedAttemptAnswer, TestAnswer } from "../types/test";

const storageKey = (testId: string) => `test-attempt-draft:${testId}`;

export interface LocalAttemptDraft {
  startedAt: number;
  timeLimitSeconds: number;
  answers: SavedAttemptAnswer[];
  questionIds?: string[];
}

const emptyAnswers = (
  answers: Array<TestAnswer | SavedAttemptAnswer> | undefined
): SavedAttemptAnswer[] => {
  if (!Array.isArray(answers)) return [];
  return answers.map((item) => ({
    questionId: item.questionId,
    selectedOptions: item.selectedOptions ?? [],
    textAnswer: item.textAnswer ?? "",
  }));
};

export const readAttemptDraft = (testId: string): LocalAttemptDraft | null => {
  try {
    const raw = localStorage.getItem(storageKey(testId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocalAttemptDraft | TestAnswer[];
    if (Array.isArray(parsed)) {
      return null;
    }
    if (!parsed?.startedAt || typeof parsed.timeLimitSeconds !== "number") {
      return null;
    }
    return {
      startedAt: parsed.startedAt,
      timeLimitSeconds: parsed.timeLimitSeconds,
      answers: emptyAnswers(parsed.answers),
      questionIds: Array.isArray(parsed.questionIds)
        ? parsed.questionIds.filter((id) => typeof id === "string")
        : undefined,
    };
  } catch {
    return null;
  }
};

export const writeAttemptDraft = (testId: string, draft: LocalAttemptDraft) => {
  try {
    localStorage.setItem(storageKey(testId), JSON.stringify(draft));
  } catch {
    // quota / private mode
  }
};

export const clearAttemptDraft = (testId: string) => {
  try {
    localStorage.removeItem(storageKey(testId));
  } catch {
    // ignore
  }
};

export const remainingSecondsFromDraft = (draft: LocalAttemptDraft, now = Date.now()): number => {
  if (!draft.timeLimitSeconds) return 0;
  const elapsed = Math.floor((now - draft.startedAt) / 1000);
  return Math.max(0, draft.timeLimitSeconds - elapsed);
};

/** Время, до которого сервер ещё примет ответы: личный таймер и closesAt + timeLimit. */
export const attemptFinishAt = (
  draft: LocalAttemptDraft,
  closesAt?: string | null,
  now = Date.now()
): number | null => {
  if (!draft.timeLimitSeconds) return null;
  const attemptEnds = draft.startedAt + draft.timeLimitSeconds * 1000;
  const closes = closesAt ? Date.parse(closesAt) : Number.NaN;
  const scheduleEnds = Number.isFinite(closes)
    ? closes + draft.timeLimitSeconds * 1000
    : null;
  const deadline = scheduleEnds == null ? attemptEnds : Math.min(attemptEnds, scheduleEnds);
  return Math.max(deadline, now);
};

export const remainingSecondsForAttempt = (
  draft: LocalAttemptDraft,
  closesAt?: string | null,
  now = Date.now()
): number => {
  const finishAt = attemptFinishAt(draft, closesAt, now);
  if (finishAt == null) return 0;
  return Math.max(0, Math.floor((finishAt - now) / 1000));
};

export const ensureAttemptDraft = (
  testId: string,
  timeLimitSeconds: number
): LocalAttemptDraft => {
  const existing = readAttemptDraft(testId);
  if (existing) {
    if (existing.timeLimitSeconds !== timeLimitSeconds) {
      const next = { ...existing, timeLimitSeconds };
      writeAttemptDraft(testId, next);
      return next;
    }
    return existing;
  }
  const created: LocalAttemptDraft = {
    startedAt: Date.now(),
    timeLimitSeconds,
    answers: [],
  };
  writeAttemptDraft(testId, created);
  return created;
};

export const saveDraftAnswers = (
  testId: string,
  answers: Array<TestAnswer | SavedAttemptAnswer>
) => {
  const existing = readAttemptDraft(testId);
  if (!existing) return;
  writeAttemptDraft(testId, {
    ...existing,
    answers: emptyAnswers(answers),
  });
};

export const hasActiveLocalAttempt = (testId: string): boolean => {
  const draft = readAttemptDraft(testId);
  if (!draft) return false;
  return remainingSecondsFromDraft(draft) > 0;
};
