import {
  getTestStudentId,
  resolveTestPassed,
  studentNeedsReview,
  TestAttemptAnswer,
  TestQuestion,
  TestResult,
} from "entities/Test/model/types/test";
import { TestResultActions } from "./TestResultActions";
import { courseQueries } from "entities/Course/model/services/courseQueryFactory";
import { TeacherGradeComment } from "entities/Course/lib/teacherComment";
import { format } from "date-fns";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { getDateLocale } from "shared/config/i18n/dateLocale";
import { LuCheckCheck, LuChevronDown, LuUser, LuX } from "react-icons/lu";
import { useNavigate } from "react-router-dom";
import {
  QUESTION_TYPE_LABELS,
  resolveQuestionType,
} from "shared/components/QuestionEditor";
import { Avatar, AvatarImage, AvatarFallback } from "shared/shadcn/ui/avatar";
import { Badge } from "shared/shadcn/ui/badge";
import { Button } from "shared/shadcn/ui/button";
import { FieldLabel } from "shared/components/FieldLabel";
import { Textarea } from "shared/shadcn/ui/textarea";
import { cn } from "shared/lib/utils";

const optionText = (option: string | { id: string; text: string }) =>
  typeof option === "string" ? option : option.text;

const EssayGradeForm = ({
  resultId,
  questionId,
  comment,
}: {
  resultId: string;
  questionId: string;
  comment?: string | null;
}) => {
  const { t } = useTranslation();
  const { mutate: rateAnswer, isPending } = courseQueries.rate_answer();
  const [teacherComment, setTeacherComment] = useState(comment ?? "");

  const grade = (points: number) => {
    rateAnswer({
      result: resultId,
      questionId,
      points,
      comment: teacherComment.trim() || null,
    });
  };

  return (
    <div className="mt-3 space-y-2 rounded-lg border bg-background p-3">
      <FieldLabel className="text-xs text-muted-foreground">
        {t("Комментарий к ответу")}
      </FieldLabel>
      <Textarea
        value={teacherComment}
        onChange={(event) => setTeacherComment(event.target.value)}
        placeholder={t("Необязательный комментарий")}
        rows={3}
        className="min-h-16 resize-none"
      />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={isPending}
          onClick={() => grade(1)}
        >
          {t("Зачесть")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isPending}
          onClick={() => grade(0)}
        >
          {t("Не зачесть")}
        </Button>
      </div>
    </div>
  );
};

const AnswerReview = ({
  answer,
  question,
  resultId,
}: {
  answer: TestAttemptAnswer;
  question?: TestQuestion;
  resultId?: string | null;
}) => {
  const { t } = useTranslation();
  const type = resolveQuestionType({
    questionType: answer.questionType || question?.questionType,
    multipleAnswers: question?.multipleAnswers,
  });
  const title = answer.questionText || question?.question || t("Вопрос");
  const selected = (answer.selectedOptions || []).map(optionText).filter(Boolean);
  const textAnswer = answer.textAnswer?.trim() || "";
  const pending = answer.needsReview === true;

  return (
    <div className="rounded-lg border p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Badge variant="secondary" className="font-normal">
          {QUESTION_TYPE_LABELS[type]}
        </Badge>
        {pending ? (
          <Badge className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20">
            {t("Требует проверки")}
          </Badge>
        ) : answer.isSkipped ? (
          <Badge variant="outline">{t("Пропущен")}</Badge>
        ) : answer.isCorrect ? (
          <Badge className="bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20">
            {t("Правильно")}
          </Badge>
        ) : answer.isCorrect === false ? (
          <Badge className="bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20">
            {t("Неправильно")}
          </Badge>
        ) : null}
      </div>
      <p className="text-sm font-medium">{title}</p>
      {type === "essay" || type === "short_answer" ? (
        <p className="mt-2 whitespace-pre-wrap break-words rounded-md bg-muted/50 px-3 py-2 text-sm">
          {textAnswer || t("Ответ не дан")}
        </p>
      ) : selected.length > 0 ? (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {selected.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">{t("Ответ не выбран")}</p>
      )}
      <TeacherGradeComment comment={answer.comment} className="mt-2" />
      {pending && resultId && (
        <EssayGradeForm
          resultId={resultId}
          questionId={answer.questionId}
          comment={answer.comment}
        />
      )}
    </div>
  );
};

const TestTable = ({
  data,
  testId,
  courseId,
  questions = [],
  minPoints = 0,
}: {
  data: TestResult[];
  testId: string | null;
  courseId: string | null;
  questions?: TestQuestion[];
  minPoints?: number;
}) => {
  const { t, i18n } = useTranslation();
  const dateLocale = getDateLocale(i18n.language);
  const navigate = useNavigate();
  const [onlyPending, setOnlyPending] = useState(false);
  const [openRows, setOpenRows] = useState<Set<string>>(new Set());
  const questionById = useMemo(
    () => new Map(questions.map((question) => [question.id, question])),
    [questions]
  );

  const rows = useMemo(
    () => (onlyPending ? data.filter(studentNeedsReview) : data),
    [data, onlyPending]
  );

  const toggleRow = (key: string) => {
    setOpenRows((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4">
        <LuUser className="h-12 w-12 text-muted-foreground mb-4" />
        <p className="text-lg font-medium text-muted-foreground">{t("Нет результатов")}</p>
        <p className="text-sm text-muted-foreground mt-1">
          {t("Студенты еще не проходили этот тест")}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          size="sm"
          variant={onlyPending ? "default" : "outline"}
          onClick={() => setOnlyPending((value) => !value)}
        >
          {t("Требует проверки")}
        </Button>
        {onlyPending && (
          <p className="text-sm text-muted-foreground">
            {t("Показаны студенты с непроверенными развёрнутыми ответами")}
          </p>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="rounded-md border px-4 py-8 text-center text-sm text-muted-foreground">
          {t("Нет работ, требующих проверки")}
        </div>
      ) : (
        <div className="flex min-w-0 flex-col gap-2">
          {rows.map((student, index) => {
            const hasResult = student.result !== null && student.result !== undefined;
            const resultValue = student.result || 0;
            const pending = studentNeedsReview(student);
            const passed = resolveTestPassed({
              result: student.result,
              minPoints,
              passed: student.passed,
              needsReview: pending,
            });
            const studentId = getTestStudentId(student);
            const answers = student.answers || [];
            const submittedAt = student.submittedAt ? new Date(student.submittedAt) : null;
            const submittedLabel =
              submittedAt && !Number.isNaN(submittedAt.getTime())
                ? format(submittedAt, "d MMM yyyy, HH:mm", { locale: dateLocale })
                : null;
            const rowKey = `${student.result_id || studentId}-${index}`;
            const answersOpen = openRows.has(rowKey);

            return (
              <div key={rowKey} className="min-w-0 rounded-lg border bg-card p-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-2 w-5 shrink-0 text-sm text-muted-foreground">
                    {index + 1}
                  </span>
                  <Avatar className="h-10 w-10 shrink-0">
                    <AvatarImage src={student.avatar} alt={student.name} />
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {student.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .toUpperCase()
                        .slice(0, 2)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <button
                      onClick={() => navigate(`/profile/${student.user_id || studentId}`)}
                      className="block max-w-full truncate text-left font-medium hover:text-primary hover:underline"
                    >
                      {student.name}
                    </button>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={passed === true ? "default" : "outline"}
                        className={cn(
                          "h-auto whitespace-normal",
                          pending
                            ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"
                            : passed === true
                              ? "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20"
                              : passed === false
                                ? "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20"
                                : "text-muted-foreground"
                        )}
                      >
                        {pending ? (
                          <span>{t("На проверке")}</span>
                        ) : passed === true ? (
                          <>
                            <LuCheckCheck className="h-3.5 w-3.5" />
                            <span>{t("Пройден")}</span>
                          </>
                        ) : passed === false ? (
                          <>
                            <LuX className="h-3.5 w-3.5" />
                            <span>{t("Не пройден")}</span>
                          </>
                        ) : (
                          <>
                            <LuX className="h-3.5 w-3.5" />
                            <span>{t("Не сдано")}</span>
                          </>
                        )}
                      </Badge>
                      {hasResult ? (
                        <span className="text-sm font-semibold">
                          {resultValue}{" "}
                          <span className="font-normal text-muted-foreground">{t("баллов")}</span>
                        </span>
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                      {submittedLabel && (
                        <span className="text-xs text-muted-foreground">
                          {t("Сдано {{date}}", { date: submittedLabel })}
                        </span>
                      )}
                    </div>
                    <TeacherGradeComment comment={student.comment} compact className="mt-1" />
                  </div>
                </div>

                {(answers.length > 0 || hasResult || student.retakeAllowed === true) && (
                  <div className="mt-3 min-w-0">
                    <TestResultActions
                      testId={testId}
                      courseId={courseId}
                      studentId={studentId}
                      hasResult={hasResult}
                      retakeAllowed={student.retakeAllowed === true}
                    >
                      {answers.length > 0 && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-auto min-h-8 w-full justify-center gap-1.5 whitespace-normal px-2.5 py-1.5"
                          onClick={() => toggleRow(rowKey)}
                        >
                          {t("Ответы")}
                          <LuChevronDown
                            className={cn(
                              "h-4 w-4 shrink-0 transition-transform",
                              answersOpen && "rotate-180"
                            )}
                          />
                        </Button>
                      )}
                    </TestResultActions>
                  </div>
                )}

                {answersOpen && answers.length > 0 && (
                  <div className="mt-3 space-y-3 border-t pt-3">
                    {answers.map((answer) => (
                      <AnswerReview
                        key={answer.questionId}
                        answer={answer}
                        question={questionById.get(answer.questionId)}
                        resultId={student.result_id}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TestTable;
