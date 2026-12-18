import {
  FileArchiveIcon,
  FileAudioIcon,
  FileCodeIcon,
  FileIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FileVideoIcon,
  PresentationIcon,
  PuzzleIcon,
  type LucideIcon,
} from "lucide-react";

export const IMAGE_EXT = ["svg", "png", "jpg", "jpeg", "gif", "webp", "bmp", "avif"];
export const AUDIO_EXT = ["mp3", "wav", "flac", "aac", "ogg"];
export const VIDEO_EXT = ["mp4", "mkv", "avi", "mov", "webm"];
export const ARCHIVE_EXT = ["zip", "rar", "7z", "tar", "gz"];
export const SPREADSHEET_EXT = ["xls", "xlsx", "csv"];
export const CODE_EXT = [
  "js",
  "ts",
  "tsx",
  "jsx",
  "py",
  "java",
  "cpp",
  "c",
  "html",
  "css",
  "json",
  "xml",
];

export function getExtension(fileName: string) {
  const clean = fileName.split("?")[0].split("#")[0];
  return (clean.split(".").pop() || "").toLowerCase();
}

export function isImageExt(extension: string) {
  return IMAGE_EXT.includes(extension);
}

export function isPdfExt(extension: string) {
  return extension === "pdf";
}

export function isDocxExt(extension: string) {
  return extension === "docx";
}

export const PRESENTATION_EXT = ["ppt", "pptx"];
export const H5P_EXT = ["h5p", "hp5"];

export const MATERIAL_FILE_ACCEPT =
  "application/pdf,image/*,.pdf,.png,.jpg,.jpeg,.gif,.webp,.bmp,.svg,.avif";

export const COURSE_MATERIAL_FILE_ACCEPT = [
  MATERIAL_FILE_ACCEPT,
  ".ppt,.pptx,.xls,.xlsx,.h5p,.hp5",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
].join(",");

export function isPresentationExt(extension: string) {
  return PRESENTATION_EXT.includes(extension);
}

export function isSpreadsheetFileExt(extension: string) {
  return extension === "xls" || extension === "xlsx";
}

export function isH5pExt(extension: string) {
  return H5P_EXT.includes(extension);
}

export function isAllowedMaterialFile(file: File) {
  const ext = getExtension(file.name);
  if (isPdfExt(ext) || isImageExt(ext)) return true;
  const type = (file.type || "").toLowerCase();
  return type === "application/pdf" || type.startsWith("image/");
}

export function isAllowedCourseMaterialFile(file: File) {
  if (isAllowedMaterialFile(file)) return true;
  const ext = getExtension(file.name);
  return isPresentationExt(ext) || isSpreadsheetFileExt(ext) || isH5pExt(ext);
}

/** Крупнее этого размера загрузка обрывается сетью (в отчётах — PDF около 180 МБ). */
export const UPLOAD_FILE_MAX_BYTES = 100 * 1024 * 1024;

export function isUploadTooLarge(file: File, maxBytes = UPLOAD_FILE_MAX_BYTES) {
  return file.size > maxBytes;
}

export function formatUploadMegabytes(bytes: number) {
  return Math.max(1, Math.ceil(bytes / (1024 * 1024)));
}

export function normalizeMaterialUrl(value: string) {
  let text = value.trim().replace(/^url\s*:\s*/i, "");
  text = text.replace(/\s+/g, "");
  if (text && !/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) {
    text = `https://${text}`;
  }
  return text;
}

export function splitMaterialFiles(files: File[]) {
  return splitFilesBy(files, isAllowedMaterialFile);
}

export function splitCourseMaterialFiles(files: File[]) {
  return splitFilesBy(files, isAllowedCourseMaterialFile);
}

function splitFilesBy(files: File[], allow: (file: File) => boolean) {
  const accepted: File[] = [];
  const rejected: File[] = [];
  for (const file of files) {
    if (allow(file)) {
      accepted.push(file);
    } else {
      rejected.push(file);
    }
  }
  return { accepted, rejected };
}

export function getFileKindIcon(extension: string): LucideIcon {
  if (isImageExt(extension)) return FileIcon;
  if (isH5pExt(extension)) return PuzzleIcon;
  if (isPresentationExt(extension)) return PresentationIcon;
  if (isPdfExt(extension) || ["doc", "docx", "txt"].includes(extension))
    return FileTextIcon;
  if (AUDIO_EXT.includes(extension)) return FileAudioIcon;
  if (VIDEO_EXT.includes(extension)) return FileVideoIcon;
  if (ARCHIVE_EXT.includes(extension)) return FileArchiveIcon;
  if (SPREADSHEET_EXT.includes(extension)) return FileSpreadsheetIcon;
  if (CODE_EXT.includes(extension)) return FileCodeIcon;
  return FileIcon;
}

export function getYouTubeId(url: string): string | null {
  if (!url) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/shorts\/([^&\n?#]+)/,
  ];
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}
