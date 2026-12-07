import { useTranslation } from "react-i18next";
import { Badge } from "shared/shadcn/ui/badge";

export const MissedDeadlineBadge = ({
  missed,
}: {
  missed?: boolean | null;
}) => {
  const { t } = useTranslation();
  if (!missed) return null;
  return (
    <Badge
      variant="outline"
      className="border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
    >
      {t("Не сдал вовремя")}
    </Badge>
  );
};
