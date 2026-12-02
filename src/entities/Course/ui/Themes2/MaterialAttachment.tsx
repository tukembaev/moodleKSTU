import { CourseMaterials } from "entities/Course/model/types/course";
import { isTextMaterial } from "entities/Course/lib/textMaterial";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import i18n from "shared/config/i18n/i18n";
import {
  DownloadIcon,
  ExternalLinkIcon,
  FileTextIcon,
  LinkIcon,
  Trash2Icon,
} from "lucide-react";
import { RichTextView, UseConfirmationDialog, UseTooltip } from "shared/components";
import { FormQuery } from "shared/config/formConfig/formQuery";
import { useForm } from "shared/hooks";
import { DocumentPreview, type DocumentPreviewKind } from "shared/components/DocumentPreview";
import { downloadRemoteFile } from "shared/lib/downloadFile";
import ImagePreview from "shared/components/ImagePreview";
import PdfViewer from "shared/components/PdfPreview";
import {
  getExtension,
  getFileKindIcon,
  getYouTubeId,
  isDocxExt,
  isH5pExt,
  isImageExt,
  isPdfExt,
  isPresentationExt,
  isSpreadsheetFileExt,
} from "shared/lib/fileKind";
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
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "shared/shadcn/ui/dialog";

function downloadUrl(url: string, fileName?: string, extension?: string) {
  if (extension && isDocxExt(extension)) {
    void downloadRemoteFile(url, fileName || "file.docx").catch(() =>
      toast.error(i18n.t("Не удалось скачать файл"))
    );
    return;
  }
  const link = document.createElement("a");
  link.href = url;
  if (fileName) link.download = fileName;
  link.rel = "noopener noreferrer";
  link.target = "_blank";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function MaterialAttachment({
  material,
  canDelete = false,
  onDelete,
  className,
}: {
  material: CourseMaterials;
  canDelete?: boolean;
  onDelete?: (id: string) => void;
  className?: string;
}) {
  const { t } = useTranslation();
  const openForm = useForm();
  const isText = isTextMaterial(material);
  const isUrl = Boolean(material.url) && !isText;
  const youtubeId = isUrl ? getYouTubeId(material.url || "") : null;
  const sourceName = isText
    ? material.description || t("Текстовый материал")
    : isUrl
      ? material.url_name || t("Ссылка на материал")
      : material.file_name || t("Без названия");
  const fileSource = material.file || material.files || "";
  const extension = getExtension(material.file_name || fileSource);
  const isPdf = !isUrl && (isPdfExt(extension) || fileSource.toLowerCase().includes(".pdf"));
  const isImage = !isUrl && isImageExt(extension);
  const documentKind: DocumentPreviewKind | null =
    isUrl || isText
      ? null
      : isH5pExt(extension)
        ? "h5p"
        : isPresentationExt(extension)
          ? "pptx"
          : isSpreadsheetFileExt(extension)
            ? "excel"
            : isDocxExt(extension)
              ? "docx"
              : null;
  const FileKindIcon = getFileKindIcon(extension);

  const typeLabel = isUrl
    ? youtubeId
      ? "YouTube"
      : t("Ссылка")
    : extension
      ? extension.toUpperCase()
      : t("Файл");
  const description = [typeLabel, material.description].filter(Boolean).join(" · ");

  const deleteAction = canDelete ? (
    <UseConfirmationDialog
      title={t("Удалить материал?")}
      description={t("«{{name}}» будет удалён без возможности восстановления.", { name: sourceName })}
      onConfirm={() => onDelete?.(material.id)}
      trigger={
        <AttachmentAction
          variant="ghost"
          aria-label={t("Удалить {{name}}", { name: sourceName })}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2Icon />
        </AttachmentAction>
      }
    />
  ) : null;

  const title = (
    <UseTooltip text={sourceName}>
      <AttachmentTitle>{sourceName}</AttachmentTitle>
    </UseTooltip>
  );

  if (isText) {
    const titleText = material.description || t("Текстовый материал");
    const card = (
      <>
        <AttachmentMedia>
          <FileTextIcon />
        </AttachmentMedia>
        <AttachmentContent>
          <UseTooltip text={titleText}>
            <AttachmentTitle>{titleText}</AttachmentTitle>
          </UseTooltip>
          <AttachmentDescription>{t("Текст")}</AttachmentDescription>
        </AttachmentContent>
        <AttachmentActions>{deleteAction}</AttachmentActions>
      </>
    );

    if (canDelete) {
      return (
        <Attachment className={className}>
          {card}
          <AttachmentTrigger
            aria-label={t("Редактировать {{name}}", { name: titleText })}
            onClick={() =>
              openForm(FormQuery.ADD_MATERIAL, {
                id: material.course_detail,
                material: material.id,
              })
            }
          />
        </Attachment>
      );
    }

    return (
      <Dialog>
        <Attachment className={className}>
          {card}
          <DialogTrigger asChild>
            <AttachmentTrigger aria-label={t("Читать {{name}}", { name: titleText })} />
          </DialogTrigger>
        </Attachment>
        <DialogContent className="flex max-h-[90vh] w-[92vw] max-w-3xl flex-col overflow-hidden p-0 sm:max-w-3xl">
          <DialogHeader className="shrink-0 px-6 pt-6 pb-2">
            <DialogTitle>{titleText}</DialogTitle>
            <DialogDescription className="sr-only">
              {t("Текст учебного материала")}
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">
            <RichTextView content={material.content ?? ""} />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (isUrl && youtubeId) {
    const thumb = `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`;
    return (
      <Dialog>
        <Attachment className={className}>
          <AttachmentMedia variant="image">
            <img src={thumb} alt={sourceName} />
          </AttachmentMedia>
          <AttachmentContent>
            {title}
            <AttachmentDescription>{description}</AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentAction
              aria-label={t("Открыть {{name}} на YouTube", { name: sourceName })}
              onClick={() => window.open(material.url || "", "_blank", "noopener,noreferrer")}
            >
              <ExternalLinkIcon />
            </AttachmentAction>
            {deleteAction}
          </AttachmentActions>
          <DialogTrigger asChild>
            <AttachmentTrigger aria-label={t("Смотреть {{name}}", { name: sourceName })} />
          </DialogTrigger>
        </Attachment>
        <DialogContent className="max-w-4xl w-[90vw] overflow-hidden p-0">
          <DialogHeader className="px-6 pt-6 pb-2">
            <DialogTitle>{sourceName}</DialogTitle>
          </DialogHeader>
          <div className="px-6 pb-6">
            <div className="relative w-full overflow-hidden rounded-lg bg-muted pt-[56.25%]">
              <iframe
                className="absolute inset-0 size-full"
                src={`https://www.youtube.com/embed/${youtubeId}`}
                title={sourceName}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (isUrl) {
    return (
      <Attachment className={className}>
        <AttachmentMedia>
          <LinkIcon />
        </AttachmentMedia>
        <AttachmentContent>
          {title}
          <AttachmentDescription>{description}</AttachmentDescription>
        </AttachmentContent>
        <AttachmentActions>
          <AttachmentAction
            aria-label={t("Открыть {{name}}", { name: sourceName })}
            onClick={() => window.open(material.url || "", "_blank", "noopener,noreferrer")}
          >
            <ExternalLinkIcon />
          </AttachmentAction>
          {deleteAction}
        </AttachmentActions>
        <AttachmentTrigger
          asChild
          aria-label={t("Открыть {{name}}", { name: sourceName })}
        >
          <a href={material.url || ""} target="_blank" rel="noopener noreferrer" />
        </AttachmentTrigger>
      </Attachment>
    );
  }

  const actions = (
    <AttachmentActions>
      <AttachmentAction
        aria-label={t("Скачать {{name}}", { name: sourceName })}
        onClick={() =>
          downloadUrl(fileSource, material.file_name || sourceName, extension)
        }
      >
        <DownloadIcon />
      </AttachmentAction>
      {deleteAction}
    </AttachmentActions>
  );

  const media = isImage ? (
    <AttachmentMedia variant="image">
      <img src={fileSource} alt={sourceName} />
    </AttachmentMedia>
  ) : (
    <AttachmentMedia>
      <FileKindIcon />
    </AttachmentMedia>
  );

  const content = (
    <AttachmentContent>
      {title}
      <AttachmentDescription>{description}</AttachmentDescription>
    </AttachmentContent>
  );

  if (isPdf) {
    return (
      <Dialog>
        <Attachment className={className}>
          {media}
          {content}
          {actions}
          <DialogTrigger asChild>
            <AttachmentTrigger aria-label={t("Открыть превью {{name}}", { name: sourceName })} />
          </DialogTrigger>
        </Attachment>
        <DialogContent className="flex h-[96vh] max-h-[96vh] w-[96vw] max-w-[1800px] flex-col overflow-hidden p-0 sm:max-w-[1800px]">
          <DialogHeader className="shrink-0 px-6 pt-5 pb-2">
            <DialogTitle>{sourceName}</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-hidden px-4 pb-4">
            <PdfViewer url={fileSource} inDialog={true} />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (documentKind && fileSource) {
    return (
      <Dialog>
        <Attachment className={className}>
          {media}
          {content}
          {actions}
          <DialogTrigger asChild>
            <AttachmentTrigger aria-label={t("Открыть превью {{name}}", { name: sourceName })} />
          </DialogTrigger>
        </Attachment>
        <DialogContent className="flex h-[96vh] max-h-[96vh] w-[96vw] max-w-[1800px] flex-col overflow-hidden p-0 sm:max-w-[1800px]">
          <DialogHeader className="shrink-0 px-6 pt-5 pb-2">
            <DialogTitle>{sourceName}</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-hidden px-4 pb-4">
            <DocumentPreview url={fileSource} fileName={sourceName} kind={documentKind} />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (isImage) {
    return (
      <Dialog>
        <Attachment className={className}>
          {media}
          {content}
          {actions}
          <DialogTrigger asChild>
            <AttachmentTrigger aria-label={t("Открыть {{name}}", { name: sourceName })} />
          </DialogTrigger>
        </Attachment>
        <DialogContent className="flex h-[96vh] max-h-[96vh] w-[96vw] max-w-[1800px] flex-col overflow-hidden p-0 sm:max-w-[1800px]">
          <DialogHeader className="shrink-0 px-6 pt-5 pb-2">
            <DialogTitle>{sourceName}</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-hidden px-4 pb-4">
            <ImagePreview url={fileSource} alt={sourceName} />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Attachment className={className}>
      {media}
      {content}
      {actions}
      {isDocxExt(extension) ? (
        <AttachmentTrigger
          aria-label={t("Скачать {{name}}", { name: sourceName })}
          onClick={() => downloadUrl(fileSource, material.file_name || sourceName, extension)}
        />
      ) : (
        <AttachmentTrigger asChild aria-label={t("Скачать {{name}}", { name: sourceName })}>
          <a href={fileSource} download={material.file_name || undefined} />
        </AttachmentTrigger>
      )}
    </Attachment>
  );
}
