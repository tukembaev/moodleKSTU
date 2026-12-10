import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  changePassword,
  getCurrentUserAndSyncPasswordFlag,
  patchCurrentUser,
} from "entities/User/model/userAPI";
import { FieldLabel } from "shared/components/FieldLabel";
import { Button } from "shared/shadcn/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "shared/shadcn/ui/dialog";
import { Input } from "shared/shadcn/ui/input";
import { cn } from "shared/lib/utils";
import { getApiErrorMessage } from "../lib/api-error";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FormValues = {
  email: string;
  new_password: string;
  new_password_confirm: string;
};

type Props = {
  open: boolean;
  email: string;
  loginUsername: string;
  onComplete: () => void;
  onClose: () => void | Promise<void>;
};

export function AccountSafetyAfterLoginDialog({
  open,
  email,
  loginUsername,
  onComplete,
  onClose,
}: Props) {
  const { t } = useTranslation();
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [closing, setClosing] = useState(false);
  const pin = loginUsername.trim();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      email: email ?? "",
      new_password: "",
      new_password_confirm: "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        email: email ?? "",
        new_password: "",
        new_password_confirm: "",
      });
    }
  }, [open, email, reset]);

  const handleClose = async () => {
    if (isSubmitting || closing) return;
    setClosing(true);
    try {
      await onClose();
    } finally {
      setClosing(false);
    }
  };

  const onSubmit = handleSubmit(async (values) => {
    try {
      // Сначала email (если изменили), потом пароль — чтобы при ошибке email
      // пароль ещё не ушёл. Ответ PATCH флаг не определяет.
      const newEmail = values.email.trim();
      if (newEmail !== (email ?? "").trim()) {
        await patchCurrentUser({ email: newEmail });
      }

      // В forced-change текущий пароль = логин (username из /me).
      await changePassword({
        current_password: loginUsername.trim(),
        new_password: values.new_password,
      });

      // Флаг берём только из GET /me.
      const stillRequired = await getCurrentUserAndSyncPasswordFlag()
        .then((me) => me.must_change_password === true)
        .catch(() => true);

      if (stillRequired) {
        toast.error(t("Не удалось сохранить"), {
          description: t("Пароль всё ещё требует смены. Попробуйте другой пароль."),
        });
        return;
      }

      toast.success(t("Данные учётной записи сохранены"));
      onComplete();
    } catch (err) {
      toast.error(t("Не удалось сохранить"), {
        description: getApiErrorMessage(
          err,
          t("Проверьте поля или попробуйте позже.")
        ),
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent
        hideClose
        className="max-h-[min(90vh,640px)] overflow-y-auto sm:max-w-[440px]"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-left text-lg">
            {t("Безопасный пароль и почта")}
          </DialogTitle>
          <DialogDescription className="text-left text-[13px] leading-relaxed">
            {t(
              "Пароль совпадает с ПИН — задайте другой. Укажите или проверьте электронную почту: она понадобится, чтобы сбросить пароль, если забудете его."
            )}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <FieldLabel htmlFor="safety-email" required>
              {t("Электронная почта")}
            </FieldLabel>
            <Input
              id="safety-email"
              type="email"
              autoComplete="email"
              disabled={isSubmitting || closing}
              className="h-11"
              {...register("email", {
                validate: (value) => {
                  const v = value.trim();
                  if (!v) return t("Укажите почту");
                  if (!EMAIL_RE.test(v)) return t("Некорректный email");
                  return true;
                },
              })}
            />
            {errors.email && (
              <p className="text-[13px] text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-amber-50 px-3 py-2 text-[13px] text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
            {t(
              "Использовать ПИН как пароль небезопасно — придумайте отдельный пароль."
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <FieldLabel htmlFor="safety-new-pw" required>
              {t("Новый пароль")}
            </FieldLabel>
            <div className="relative">
              <Input
                id="safety-new-pw"
                type={showNewPassword ? "text" : "password"}
                autoComplete="new-password"
                disabled={isSubmitting || closing}
                className={cn("h-11 pr-11")}
                {...register("new_password", {
                  validate: (value) => {
                    if (value.length < 8) return t("Не менее 8 символов");
                    if (value === pin) return t("Пароль не должен совпадать с ПИН");
                    return true;
                  },
                })}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                aria-label={
                  showNewPassword ? t("Скрыть пароль") : t("Показать пароль")
                }
                onClick={() => setShowNewPassword((prev) => !prev)}
              >
                {showNewPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden />
                )}
              </button>
            </div>
            {errors.new_password && (
              <p className="text-[13px] text-destructive">
                {errors.new_password.message}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <FieldLabel htmlFor="safety-new-pw2" required>
              {t("Повторите пароль")}
            </FieldLabel>
            <div className="relative">
              <Input
                id="safety-new-pw2"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                disabled={isSubmitting || closing}
                className={cn("h-11 pr-11")}
                {...register("new_password_confirm", {
                  validate: (value, formValues) => {
                    if (!value) return t("Повторите пароль");
                    if (value !== formValues.new_password) {
                      return t("Пароли не совпадают");
                    }
                    return true;
                  },
                })}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                aria-label={
                  showConfirmPassword ? t("Скрыть пароль") : t("Показать пароль")
                }
                onClick={() => setShowConfirmPassword((prev) => !prev)}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden />
                )}
              </button>
            </div>
            {errors.new_password_confirm && (
              <p className="text-[13px] text-destructive">
                {errors.new_password_confirm.message}
              </p>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting || closing}
              className="w-full rounded-xl font-semibold sm:w-auto"
              onClick={handleClose}
            >
              {closing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("Закрыть")}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || closing}
              className="w-full rounded-xl font-semibold sm:w-auto"
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("Сохранить и продолжить")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
