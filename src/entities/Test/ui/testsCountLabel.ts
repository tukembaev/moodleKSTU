import type { TFunction } from "i18next";

export const testsCountLabel = (count: number, t: TFunction) => {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return t("{{count}} тест", { count });
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return t("{{count}} теста", { count });
  }
  return t("{{count}} тестов", { count });
};
