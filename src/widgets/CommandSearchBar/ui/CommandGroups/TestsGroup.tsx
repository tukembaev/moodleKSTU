import { CommandSeparator } from "cmdk";
import { Lock, LockOpen } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { openCourse } from "shared/lib/navigation/hidden-ids";
import { CommandGroup, CommandItem } from "shared/shadcn/ui/command";
import { SearchTest } from "../../model/search";

const TestsGroup = ({ data }: { data: SearchTest[] }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  if (data.length === 0) return null;

  return (
    <CommandGroup heading={t("Тесты")}>
      {data.map((item) => (
        <CommandItem
          key={`${item.id}-${item.course_id}`}
          value={`${item.title} ${item.discipline_name} ${item.id} ${item.course_id}`}
          className="py-3"
          onSelect={() => {
            openCourse(navigate, item.course_id, {
              selectedItem: { kind: "test", id: item.id },
            });
          }}
        >
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="font-medium leading-none">{item.title}</span>
            <span className="mt-1 text-xs text-muted-foreground">
              {item.discipline_name}
            </span>
          </div>
          {item.is_open ? (
            <LockOpen
              className="h-4 w-4 shrink-0 text-muted-foreground"
              aria-label={t("Открыт")}
            />
          ) : (
            <Lock
              className="h-4 w-4 shrink-0 text-muted-foreground"
              aria-label={t("Закрыт")}
            />
          )}
        </CommandItem>
      ))}
      <CommandSeparator />
    </CommandGroup>
  );
};

export default TestsGroup;
