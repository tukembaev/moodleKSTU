const sessions = new Map();

const MIME = {
  css: "text/css",
  gif: "image/gif",
  html: "text/html",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  js: "text/javascript",
  json: "application/json",
  m4a: "audio/mp4",
  mp3: "audio/mpeg",
  mp4: "video/mp4",
  ogg: "audio/ogg",
  ogv: "video/ogg",
  png: "image/png",
  svg: "image/svg+xml",
  ttf: "font/ttf",
  txt: "text/plain",
  vtt: "text/vtt",
  wav: "audio/wav",
  webm: "video/webm",
  webp: "image/webp",
  woff: "font/woff",
  woff2: "font/woff2",
  xml: "application/xml",
};

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object") return;
  if (data.type === "H5P_PUT" && typeof data.sessionId === "string" && data.files) {
    sessions.set(data.sessionId, data.files);
    event.ports[0]?.postMessage({ ok: true });
    return;
  }
  if (data.type === "H5P_DROP" && typeof data.sessionId === "string") {
    sessions.delete(data.sessionId);
    return;
  }
  if (data.type === "H5P_CLAIM") {
    self.clients.claim();
  }
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  const marker = "/__h5p__/";
  const index = url.pathname.indexOf(marker);
  if (index === -1) return;

  event.respondWith(serveH5p(event.request, url.pathname.slice(index + marker.length)));
});

async function serveH5p(request, restPath) {
  let rest = restPath;
  try {
    rest = decodeURIComponent(restPath);
  } catch {
    return new Response("Bad path", { status: 400 });
  }
  const slash = rest.indexOf("/");
  if (slash === -1) return new Response("Not found", { status: 404 });

  const sessionId = rest.slice(0, slash);
  const filePath = rest.slice(slash + 1).replace(/^\/+/, "");
  const files = sessions.get(sessionId);
  const data = files?.[filePath];
  if (!data) return new Response("Not found", { status: 404 });

  const extension = filePath.split(".").pop()?.toLowerCase() || "";
  const headers = {
    "Content-Type": MIME[extension] || "application/octet-stream",
    "Cache-Control": "no-store",
    "Accept-Ranges": "bytes",
  };
  const bytes = data instanceof ArrayBuffer ? new Uint8Array(data) : new Uint8Array(data);
  const range = request.headers.get("range");
  const match = range && /^bytes=(\d+)-(\d*)$/.exec(range);
  if (match) {
    const start = Number(match[1]);
    const end = match[2] ? Number(match[2]) : bytes.byteLength - 1;
    if (start <= end && end < bytes.byteLength) {
      const slice = bytes.slice(start, end + 1);
      return new Response(slice, {
        status: 206,
        headers: {
          ...headers,
          "Content-Range": `bytes ${start}-${end}/${bytes.byteLength}`,
          "Content-Length": String(slice.byteLength),
        },
      });
    }
  }

  return new Response(bytes, {
    status: 200,
    headers: {
      ...headers,
      "Content-Length": String(bytes.byteLength),
    },
  });
}
