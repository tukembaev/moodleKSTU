import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2 } from "lucide-react";
import {
  TechSupportCategory,
  TechSupportTicketDetail,
  useCreateTechSupportTicket,
} from "entities/TechSupport";
import { Button } from "shared/shadcn/ui/button";
import { Card, CardContent } from "shared/shadcn/ui/card";
import { Label } from "shared/shadcn/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "shared/shadcn/ui/select";
import { Textarea } from "shared/shadcn/ui/textarea";

const CATEGORIES: { value: TechSupportCategory; label: string }[] = [
  { value: "course", label: "Курс" },
  { value: "theme", label: "Создание темы" },
  { value: "test", label: "Тест" },
  { value: "other", label: "Другое" },
];

interface CreateTicketFormProps {
  onCreated: (ticket: TechSupportTicketDetail) => void;
}

export function CreateTicketForm({ onCreated }: CreateTicketFormProps) {
  const { t } = useTranslation();
  const createTicket = useCreateTechSupportTicket();
  const [category, setCategory] = useState<TechSupportCategory | "">("");
  const [description, setDescription] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = description.trim();
    if (!category || !text) return;
    createTicket.mutate(
      { category, description: text },
      {
        onSuccess: (ticket) => {
          setDescription("");
          setCategory("");
          onCreated(ticket);
        },
      }
    );
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="tech-support-category">{t("Раздел платформы")}</Label>
            <Select
              value={category || undefined}
              onValueChange={(value) => setCategory(value as TechSupportCategory)}
            >
              <SelectTrigger id="tech-support-category" className="w-full sm:w-72">
                <SelectValue placeholder={t("Выберите раздел")} />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {t(item.label)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="tech-support-description">{t("Описание проблемы")}</Label>
            <Textarea
              id="tech-support-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder={t("Что случилось?")}
              rows={4}
              maxLength={4000}
            />
          </div>
          <div>
            <Button type="submit" disabled={!category || !description.trim() || createTicket.isPending}>
              {createTicket.isPending && <Loader2 className="size-4 animate-spin" />}
              {t("Отправить обращение")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
