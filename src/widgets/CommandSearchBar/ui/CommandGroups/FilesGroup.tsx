import { CommandSeparator } from "cmdk";
import { LuFolderDown } from "react-icons/lu";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { openCourse } from "shared/lib/navigation/hidden-ids";
import { Button } from "shared/shadcn/ui/button";
import { CommandGroup, CommandItem } from "shared/shadcn/ui/command";
import { SearchFile } from "../../model/search";

const FilesGroup = ({ data }: { data: SearchFile[] }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  if (data.length === 0) return null;

  return (
    <CommandGroup heading={t("Файлы")}>
      {data.map((item) => (
        <CommandItem
          key={`${item.id}-${item.course_id}`}
          value={`${item.file_names} ${item.discipline_name} ${item.course_id} ${item.id}`}
          className="flex justify-between py-3"
          onSelect={() => {
            openCourse(navigate, item.course_id, { themeId: item.theme_id });
          }}
        >
          <div className="flex min-w-0 flex-col">
            <span className="font-medium leading-none">{item.file_names}</span>
            <span className="mt-1 text-xs text-muted-foreground">
              {item.discipline_name}
            </span>
          </div>
          <Button variant="outline" size="icon" asChild>
            <a
              href={item.file}
              download={item.file_names}
              aria-label={t("Скачать")}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => event.stopPropagation()}
            >
              <LuFolderDown />
            </a>
          </Button>
        </CommandItem>
      ))}
      <CommandSeparator />
    </CommandGroup>
  );
};

export default FilesGroup;
