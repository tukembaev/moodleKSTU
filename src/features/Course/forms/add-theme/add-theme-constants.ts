import { LuCaptionsOff } from "react-icons/lu";
import type { ThemeGradingMode } from "entities/Course/model/types/course";

export const TYPE_SELECT_ORDER = [
  "md",
  "sb",
  "wp",
  "gl",
  "lc",
  "pr",
  "lb",
  "srs",
  "rgz",
  "test",
  "lit",
  "other",
] as const;

export const TYPE_LABELS: Record<string, string> = {
  md: "Модуль дисциплины",
  sb: "Силлабус",
  wp: "Рабочая программа",
  gl: "Глоссарии",
  lc: "Лекционные материалы",
  pr: "Практические материалы",
  lb: "Лабораторные",
  srs: "СРС",
  rgz: "РГЗ/РП",
  test: "Тесты",
  lit: "Литература",
  other: "Другое",
  antiplag: "Антиплагиат",
};

export const TYPE_LESS: Record<string, string> = {
  md: "Мд",
  sb: "Сил",
  wp: "РП",
  gl: "Гл",
  lc: "Лк",
  pr: "Пр",
  lb: "Лб",
  srs: "СРС",
  rgz: "РГЗ",
  test: "Тест",
  lit: "Лит",
  other: "Другое",
  antiplag: "Антиплагиат",
};

export const GRADED_THEME_TYPES = ["lc", "pr", "lb", "srs", "rgz", "antiplag"] as const;

export const TYPE_LABEL_ORDER = TYPE_SELECT_ORDER.map((key) => TYPE_LABELS[key]);

const TYPE_ALIASES: Record<string, string> = {
  "лекционное занятие": TYPE_LABELS.lc,
  "лекционные материла": TYPE_LABELS.lc,
  "практическое занятие": TYPE_LABELS.pr,
  "лабораторная работа": TYPE_LABELS.lb,
  глоссарий: TYPE_LABELS.gl,
  тест: TYPE_LABELS.test,
  тесты: TYPE_LABELS.test,
  ргз: TYPE_LABELS.rgz,
  ргр: TYPE_LABELS.rgz,
  "ргз/рп": TYPE_LABELS.rgz,
  rgr: TYPE_LABELS.rgz,
  антиплагиат: TYPE_LABELS.antiplag,
  antiplag: TYPE_LABELS.antiplag,
  antiplagiat: TYPE_LABELS.antiplag,
};

const normalizeThemeType = (value: string) =>
  value.trim().toLowerCase().replace(/\.+$/, "");

const THEME_TYPE_LOOKUP = (() => {
  const lookup = new Map<string, string>();

  const add = (value: string | undefined, label: string) => {
    if (!value) return;
    lookup.set(normalizeThemeType(value), label);
  };

  for (const key of TYPE_SELECT_ORDER) {
    const label = TYPE_LABELS[key];
    add(key, label);
    add(label, label);
    add(TYPE_LESS[key], label);
  }

  for (const [alias, label] of Object.entries(TYPE_ALIASES)) {
    add(alias, label);
  }

  return lookup;
})();

export const resolveThemeTypeLabel = (type?: string | null): string => {
  if (!type?.trim()) return TYPE_LABELS.other;
  return THEME_TYPE_LOOKUP.get(normalizeThemeType(type)) ?? TYPE_LABELS.other;
};

const GRADED_LABELS = new Set(
  GRADED_THEME_TYPES.map((key) => TYPE_LABELS[key])
);

export const isGradableThemeType = (type?: string | null): boolean => {
  if (!type) return false;
  return GRADED_LABELS.has(resolveThemeTypeLabel(type));
};

export const isTestThemeType = (type?: string | null): boolean => {
  if (!type) return false;
  return resolveThemeTypeLabel(type) === TYPE_LABELS.test;
};

export const AUTO_FILLED_THEME_TYPES = ["md", "sb", "gl", "wp"] as const;

export const isAutoFilledThemeType = (type?: string | null): boolean => {
  if (!type) return false;
  const canonical = resolveThemeTypeLabel(type);
  return (
    canonical === TYPE_LABELS.md ||
    canonical === TYPE_LABELS.sb ||
    canonical === TYPE_LABELS.gl ||
    canonical === TYPE_LABELS.wp
  );
};

export const themeTypeSortIndex = (label: string) => {
  const canonical = resolveThemeTypeLabel(label);
  const index = TYPE_LABEL_ORDER.indexOf(canonical);
  return index >= 0 ? index : TYPE_LABEL_ORDER.length;
};

export const LOCKED_OPTIONS = [
  {
    label: "Закрытый",
    description: "Эта тема будет закрыта по умолчанию для каждого студента",
    value: "locked",
    icon: LuCaptionsOff,
  },
];

export const isAntiplagiatThemeType = (type?: string | null): boolean => {
  if (!type) return false;
  const canonical = resolveThemeTypeLabel(type);
  if (canonical === TYPE_LABELS.antiplag) return true;
  const normalized = normalizeThemeType(type);
  return (
    normalized === "antiplag" ||
    normalized === "антиплагиат" ||
    normalized === "antiplagiat"
  );
};

export const GRADING_MODE_OPTIONS: { value: ThemeGradingMode; label: string }[] = [
  { value: "none", label: "Не для сдачи" },
  { value: "pass_fail", label: "Зачет / незачет" },
  { value: "points", label: "Баллы" },
];

export const DEFAULT_THEME_DESCRIPTIONS: Record<string, string> = {
  lc: "Лекционный материал по теме занятия",
  pr: "Практическое занятие по теме",
  lb: "Лабораторная работа по теме",
  srs: "Самостоятельная работа студента по теме",
  rgz: "Расчетно-графическое задание по теме",
  lit: "Список литературы по дисциплине",
  other: "Дополнительный материал по теме",
  antiplag: "Проверка работы на антиплагиат",
};

const DESCRIPTION_THEME_KEYS = [
  "lc",
  "pr",
  "lb",
  "srs",
  "rgz",
  "lit",
  "other",
  "antiplag",
] as const;

export const getDefaultThemeDescription = (typeLabel?: string | null): string => {
  if (!typeLabel) return "";
  const canonical = resolveThemeTypeLabel(typeLabel);
  const key = DESCRIPTION_THEME_KEYS.find((k) => TYPE_LABELS[k] === canonical);
  return key ? DEFAULT_THEME_DESCRIPTIONS[key] : "";
};

export const PREFILLED_THEME_KEYS = DESCRIPTION_THEME_KEYS;

export const THEME_TITLE_MAX_LENGTH = 60;

const NUMBERED_THEME_TITLES: Record<(typeof DESCRIPTION_THEME_KEYS)[number], string> = {
  lc: "Лекционное занятие # {{n}}",
  pr: "Практическое занятие # {{n}}",
  lb: "Лабораторная работа # {{n}}",
  srs: "СРС # {{n}}",
  rgz: "РГЗ # {{n}}",
  lit: "Литература # {{n}}",
  other: "Другое # {{n}}",
  antiplag: "Антиплагиат # {{n}}",
};

export const isPrefilledThemeType = (type?: string | null): boolean => {
  if (!type) return false;
  const canonical = resolveThemeTypeLabel(type);
  return PREFILLED_THEME_KEYS.some((key) => TYPE_LABELS[key] === canonical);
};

export const getNumberedThemeTitleKey = (typeLabel?: string | null): string => {
  if (!typeLabel) return "";
  const canonical = resolveThemeTypeLabel(typeLabel);
  const key = PREFILLED_THEME_KEYS.find((item) => TYPE_LABELS[item] === canonical);
  return key ? NUMBERED_THEME_TITLES[key] : "";
};

type GradingModeSource = {
  grading_mode?: ThemeGradingMode | null;
  max_points?: number | null;
};

export const resolveGradingMode = (
  theme?: GradingModeSource | null
): ThemeGradingMode => {
  if (!theme) return "none";
  if (theme.grading_mode) return theme.grading_mode;
  return (theme.max_points ?? 0) > 0 ? "points" : "none";
};

export const isSubmittableTheme = (
  theme?: (GradingModeSource & { type_less?: string | null }) | null
): boolean => {
  if (!theme) return false;
  return (
    isGradableThemeType(theme.type_less) && resolveGradingMode(theme) !== "none"
  );
};

export const isPassFailTheme = (theme?: GradingModeSource | null): boolean =>
  resolveGradingMode(theme) === "pass_fail";
