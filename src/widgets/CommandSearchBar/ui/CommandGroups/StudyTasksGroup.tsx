import { CommandSeparator } from "cmdk";
import { LuListTodo } from "react-icons/lu";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { openCourse } from "shared/lib/navigation/hidden-ids";
import { CommandGroup, CommandItem } from "shared/shadcn/ui/command";
import { SearchTheme } from "../../model/search";

const StudyTasksGroup = ({ data }: { data: SearchTheme[] }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  if (data.length === 0) return null;

  return (
    <CommandGroup heading={t("Темы")}>
      {data.map((item) => (
        <CommandItem
          key={`${item.id}-${item.course_id}`}
          value={`${item.title} ${item.discipline_name} ${item.course_id} ${item.id}`}
          className="py-3"
          onSelect={() => {
            openCourse(navigate, item.course_id, { themeId: item.id });
          }}
        >
          <LuListTodo className="h-4 w-4 text-primary" />
          <div className="flex min-w-0 flex-col">
            <span className="font-medium leading-none">{item.title}</span>
            <span className="mt-1 text-xs text-muted-foreground">
              {item.discipline_name}
            </span>
          </div>
        </CommandItem>
      ))}
      <CommandSeparator />
    </CommandGroup>
  );
};

export default StudyTasksGroup;
