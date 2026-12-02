import { format } from "date-fns";
import { useTranslation } from "react-i18next";
import { getDateLocale } from "shared/config/i18n/dateLocale";
import { makeIsRead } from "entities/Course/model/services/courseAPI";
import { courseQueries } from "entities/Course/model/services/courseQueryFactory";
import { FileAnswer } from "entities/Course/model/types/course";
import { DownloadIcon, Trash2Icon } from "lucide-react";
import { UseConfirmationDialog, UseTooltip } from "shared/components";
import ImagePreview from "shared/components/ImagePreview";
import PdfViewer from "shared/components/PdfPreview";
import { DocumentPreview } from "shared/components/DocumentPreview";
import { downloadRemoteFile } from "shared/lib/downloadFile";
import { getExtension, getFileKindIcon, isDocxExt, isImageExt, isPdfExt } from "shared/lib/fileKind";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "shared/shadcn/ui/attachment";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "shared/shadcn/ui/dialog";
import { AntiplagiatBadge } from "entities/Antiplagiat/ui/AntiplagiatBadge";
import { LuShieldCheck } from "react-icons/lu";
import { Button } from "shared/shadcn/ui/button";
import { toast } from "sonner";

function markRead(fileId: string, onRead?: () => void) {
  makeIsRead(fileId).then(() => onRead?.());
}

export function AnswerFileAttachment({
  file,
  canDelete = false,
  markAsReadOnOpen = false,
  onRead,
  className,
  answersQueryKey,
  onSendToAntiplag,
  isAntiplagiatTheme = false,
}: {
  onSendToAntiplag?: (fileId: string) => void;
  file: FileAnswer;
  canDelete?: boolean;
  markAsReadOnOpen?: boolean;
  onRead?: () => void;
  className?: string;
  /** QueryKey для инвалидации после обновления Антиплагиат */
  answersQueryKey?: unknown[];
  /** Показывать badge/кнопку антиплагиата только для тем типа Антиплагиат */
  isAntiplagiatTheme?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const { mutate: deleteFile, isPending: isDeleting } =
    courseQueries.delete_answer();

  const extension = getExtension(file.file_names);
  const isPdf = isPdfExt(extension);
  const isImage = isImageExt(extension);
  const isDocx = isDocxExt(extension);
  const FileKindIcon = getFileKindIcon(extension);

  const createdLabel = file.created_at
    ? format(file.created_at, "d MMM yyyy", { locale: getDateLocale(i18n.language) })
    : null;
  const readLabel = file.is_read?.is_read
    ? file.is_read.read
      ? t("Просмотрен {{date}}", {
          date: format(file.is_read.read, "d MMM, p", {
            locale: getDateLocale(i18n.language),
          }),
        })
      : t("Просмотрен")
    : t("Не просмотрен");

  const description = [extension ? extension.toUpperCase() : null, createdLabel, readLabel]
    .filter(Boolean)
    .join(" · ");

  const handleOpen = () => {
    if (markAsReadOnOpen) {
      markRead(file.id, onRead);
    }
  };

  const downloadFile = () => {
    handleOpen();
    if (isDocx) {
      void downloadRemoteFile(file.file, file.file_names).catch(() =>
        toast.error(t("Не удалось скачать файл"))
      );
      return;
    }
    const link = document.createElement("a");
    link.href = file.file;
    link.download = file.file_names;
    link.rel = "noopener noreferrer";
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const previewTrigger = (
    <DialogTrigger asChild>
      <AttachmentTrigger
        aria-label={
          isPdf
            ? t("Открыть превью {{name}}", { name: file.file_names })
            : isDocx
              ? t("Открыть превью {{name}}", { name: file.file_names })
              : t("Открыть {{name}}", { name: file.file_names })
        }
        onClick={handleOpen}
      />
    </DialogTrigger>
  );

  const media = isImage ? (
    <AttachmentMedia variant="image">
      <img src={file.file} alt={file.file_names} />
    </AttachmentMedia>
  ) : (
    <AttachmentMedia>
      <FileKindIcon />
    </AttachmentMedia>
  );

  const content = (
    <AttachmentContent>
      <UseTooltip text={file.file_names}>
        <AttachmentTitle>{file.file_names}</AttachmentTitle>
      </UseTooltip>
      <AttachmentDescription>{description}</AttachmentDescription>
      {isAntiplagiatTheme && file.antiplagiat ? (
        <AntiplagiatBadge
          ap={file.antiplagiat}
          answersQueryKey={answersQueryKey}
          className="mt-1"
        />
      ) : isAntiplagiatTheme && onSendToAntiplag ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-6 gap-1 px-2 text-[11px] text-primary border-primary/30 hover:bg-primary/10 mt-1 self-start shadow-xs"
          onClick={(e) => {
            e.stopPropagation();
            onSendToAntiplag(file.id);
          }}
        >
          <LuShieldCheck className="size-3" />
          {t("Отправить на Антиплагиат")}
        </Button>
      ) : null}
    </AttachmentContent>
  );

  const actions = (
    <AttachmentActions>
      <AttachmentAction
        aria-label={t("Скачать {{name}}", { name: file.file_names })}
        onClick={downloadFile}
      >
        <DownloadIcon />
      </AttachmentAction>
      {canDelete && (
        <UseConfirmationDialog
          title={t("Удалить файл?")}
          description={t("Файл «{{name}}» будет удалён без возможности восстановления.", { name: file.file_names })}
          onConfirm={() => deleteFile(file.id)}
          trigger={
            <AttachmentAction
              variant="ghost"
              disabled={isDeleting}
              aria-label={t("Удалить {{name}}", { name: file.file_names })}
              className="text-destructive hover:text-destructive"
            >
              <Trash2Icon />
            </AttachmentAction>
          }
        />
      )}
    </AttachmentActions>
  );

  const body = (
    <>
      {media}
      {content}
      {actions}
    </>
  );

  if (isPdf) {
    return (
      <Dialog>
        <Attachment className={className} state={file.is_read?.is_read ? "done" : "idle"}>
          {body}
          {previewTrigger}
        </Attachment>
        <DialogContent className="flex h-[96vh] max-h-[96vh] w-[96vw] max-w-[1800px] flex-col overflow-hidden p-0 sm:max-w-[1800px]">
          <DialogHeader className="shrink-0 px-6 pt-5 pb-2">
            <DialogTitle>{file.file_names}</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-hidden px-4 pb-4">
            <PdfViewer url={file.file || ""} inDialog={true} />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (isDocx) {
    return (
      <Dialog>
        <Attachment className={className} state={file.is_read?.is_read ? "done" : "idle"}>
          {body}
          {previewTrigger}
        </Attachment>
        <DialogContent className="flex h-[96vh] max-h-[96vh] w-[96vw] max-w-[1800px] flex-col overflow-hidden p-0 sm:max-w-[1800px]">
          <DialogHeader className="shrink-0 px-6 pt-5 pb-2">
            <DialogTitle>{file.file_names}</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-hidden px-4 pb-4">
            <DocumentPreview url={file.file || ""} fileName={file.file_names} kind="docx" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (isImage) {
    return (
      <Dialog>
        <Attachment className={className} state={file.is_read?.is_read ? "done" : "idle"}>
          {body}
          {previewTrigger}
        </Attachment>
        <DialogContent className="flex h-[96vh] max-h-[96vh] w-[96vw] max-w-[1800px] flex-col overflow-hidden p-0 sm:max-w-[1800px]">
          <DialogHeader className="shrink-0 px-6 pt-5 pb-2">
            <DialogTitle>{file.file_names}</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-hidden px-4 pb-4">
            <ImagePreview url={file.file} alt={file.file_names} />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Attachment className={className} state={file.is_read?.is_read ? "done" : "idle"}>
      {body}
      <AttachmentTrigger
        asChild
        aria-label={t("Скачать {{name}}", { name: file.file_names })}
      >
        <a
          href={file.file}
          download={file.file_names}
          onClick={() => handleOpen()}
        />
      </AttachmentTrigger>
    </Attachment>
  );
}
