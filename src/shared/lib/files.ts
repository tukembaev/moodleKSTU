import i18n from "shared/config/i18n/i18n";

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () =>
      reject(reader.error ?? new Error(i18n.t("Не удалось прочитать файл")));
    reader.readAsDataURL(file);
  });
}

/**
 * Даёт файлу уникальное имя. Нужно, когда пользователь вставляет несколько
 * картинок из Word (формулы часто называются одинаково: image1.png и т.д.),
 * иначе бэкенд путает файлы по имени и все варианты получают последний.
 */
export function withUniqueFileName(file: File, prefix = "img"): File {
  const dot = file.name.lastIndexOf(".");
  const ext =
    dot > 0 ? file.name.slice(dot) : `.${file.type.split("/")[1] || "png"}`;
  const unique = `${prefix}-${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 10)}${ext}`;
  return new File([file], unique, {
    type: file.type,
    lastModified: file.lastModified,
  });
}

export async function dataUrlToFile(
  dataUrl: string,
  filename = "image"
): Promise<File> {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const ext = blob.type.split("/")[1]?.split("+")[0] || "png";
  const name = filename.includes(".") ? filename : `${filename}.${ext}`;
  return new File([blob], name, { type: blob.type || "image/png" });
}
