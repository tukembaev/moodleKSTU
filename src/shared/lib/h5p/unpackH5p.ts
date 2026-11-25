import JSZip from "jszip";

export async function unpackH5p(buffer: ArrayBuffer): Promise<Record<string, ArrayBuffer>> {
  const zip = await JSZip.loadAsync(buffer);
  const raw: Record<string, ArrayBuffer> = {};

  await Promise.all(
    Object.values(zip.files).map(async (entry) => {
      if (entry.dir) return;
      const path = entry.name.replace(/\\/g, "/").replace(/^\/+/, "");
      if (!path || path.startsWith("__MACOSX/") || path.split("/").includes(".DS_Store")) return;
      raw[path] = await entry.async("arraybuffer");
    })
  );

  const h5pKey = Object.keys(raw).find((key) => key === "h5p.json" || key.endsWith("/h5p.json"));
  if (!h5pKey) {
    throw new Error("h5p-json-missing");
  }

  const prefix = h5pKey.slice(0, h5pKey.length - "h5p.json".length);
  if (!prefix) return raw;

  const files: Record<string, ArrayBuffer> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (key.startsWith(prefix)) files[key.slice(prefix.length)] = value;
  }
  return files;
}
