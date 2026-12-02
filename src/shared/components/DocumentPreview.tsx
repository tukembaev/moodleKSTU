import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { downloadRemoteFile } from "shared/lib/downloadFile";
import { Button } from "shared/shadcn/ui/button";
import { dropH5pSession, ensureH5pPreviewController, putH5pSession } from "shared/lib/h5p/h5pPreviewWorker";

export type DocumentPreviewKind = "pptx" | "excel" | "h5p" | "docx";

async function fetchFileBuffer(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url, { credentials: "include" });
  if (!response.ok) throw new Error("download-failed");
  return response.arrayBuffer();
}

function waitForWidth(element: HTMLElement): Promise<number> {
  return new Promise((resolve) => {
    const read = () => element.clientWidth;
    if (read() > 40) {
      resolve(read());
      return;
    }
    const observer = new ResizeObserver(() => {
      if (read() > 40) {
        observer.disconnect();
        resolve(read());
      }
    });
    observer.observe(element);
    window.setTimeout(() => {
      observer.disconnect();
      resolve(Math.max(read(), 360));
    }, 500);
  });
}

function officeEmbedUrl(fileUrl: string): string | null {
  try {
    const absolute = new URL(fileUrl, window.location.href);
    if (absolute.protocol !== "http:" && absolute.protocol !== "https:") return null;
    if (absolute.hostname === "localhost" || absolute.hostname === "127.0.0.1") return null;
    return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(absolute.toString())}`;
  } catch {
    return null;
  }
}

function PreviewFallback({
  url,
  fileName,
  message,
}: {
  url: string;
  fileName: string;
  message: string;
}) {
  const { t } = useTranslation();
  const [pending, setPending] = useState(false);
  return (
    <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button
        type="button"
        disabled={pending}
        onClick={() => {
          setPending(true);
          downloadRemoteFile(url, fileName)
            .catch(() => toast.error(t("Не удалось скачать файл")))
            .finally(() => setPending(false));
        }}
      >
        {t("Скачать файл")}
      </Button>
    </div>
  );
}

function PreviewStatus({ label }: { label: string }) {
  return (
    <div className="flex h-full min-h-[240px] items-center justify-center px-6 text-sm text-muted-foreground">
      {label}
    </div>
  );
}

export function DocumentPreview({
  url,
  fileName,
  kind,
}: {
  url: string;
  fileName: string;
  kind: DocumentPreviewKind;
}) {
  if (kind === "h5p") return <H5pPreview url={url} fileName={fileName} />;
  if (kind === "excel") return <ExcelPreview url={url} fileName={fileName} />;
  if (kind === "docx") return <DocxPreview url={url} fileName={fileName} />;
  return <PptxPreview url={url} fileName={fileName} />;
}

async function fetchDocxBuffer(url: string) {
  try {
    const response = await fetch(url);
    if (response.ok) return response.arrayBuffer();
  } catch {
    // Presigned storage URLs often reject credentialed CORS.
  }
  return fetchFileBuffer(url);
}

function DocxPreview({ url, fileName }: { url: string; fileName: string }) {
  const { t } = useTranslation();
  const hostRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;

    const run = async () => {
      try {
        const [{ renderAsync }, buffer] = await Promise.all([
          import("docx-preview"),
          fetchDocxBuffer(url),
        ]);
        if (cancelled || !hostRef.current) return;
        hostRef.current.replaceChildren();
        await renderAsync(buffer, hostRef.current, hostRef.current, {
          className: "docx",
          inWrapper: true,
          breakPages: true,
        });
        if (!cancelled) setState("ready");
      } catch {
        if (!cancelled) setState("error");
      }
    };

    void run();
    return () => {
      cancelled = true;
      host.replaceChildren();
    };
  }, [url]);

  if (state === "error") {
    return (
      <PreviewFallback
        url={url}
        fileName={fileName}
        message={t("Не удалось открыть предпросмотр")}
      />
    );
  }

  return (
    <div className="relative h-full min-h-[70vh] w-full overflow-auto bg-muted/40">
      {state === "loading" && (
        <div className="absolute inset-0 z-10 bg-background">
          <PreviewStatus label={t("Открываем предпросмотр...")} />
        </div>
      )}
      <div ref={hostRef} className="min-h-[70vh] w-full [&_.docx-wrapper]:bg-transparent [&_.docx-wrapper]:p-4" />
    </div>
  );
}

function PptxPreview({ url, fileName }: { url: string; fileName: string }) {
  const { t } = useTranslation();
  const hostRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "office" | "error">("loading");
  const embedUrl = officeEmbedUrl(url);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let previewer: { destroy?: () => void } | null = null;

    const run = async () => {
      try {
        const [{ init }, buffer] = await Promise.all([
          import("pptx-preview"),
          fetchFileBuffer(url),
        ]);
        if (cancelled || !hostRef.current) return;
        const measured = await waitForWidth(hostRef.current);
        if (cancelled || !hostRef.current) return;
        const width = Math.max(measured - 16, 320);
        const height = Math.max(Math.round(width * 0.62), 420);
        hostRef.current.replaceChildren();
        const viewer = init(hostRef.current, { width, height });
        previewer = viewer;
        await viewer.preview(buffer);
        if (!cancelled) setState("ready");
      } catch {
        previewer?.destroy?.();
        if (cancelled) return;
        if (embedUrl) setState("office");
        else setState("error");
      }
    };

    void run();
    return () => {
      cancelled = true;
      previewer?.destroy?.();
      host.replaceChildren();
    };
  }, [embedUrl, url]);

  if (state === "error") {
    return (
      <PreviewFallback
        url={url}
        fileName={fileName}
        message={t("Не удалось открыть предпросмотр")}
      />
    );
  }

  if (state === "office" && embedUrl) {
    return (
      <iframe
        title={fileName}
        src={embedUrl}
        className="h-full min-h-[70vh] w-full border-0 bg-white"
      />
    );
  }

  return (
    <div className="relative h-full min-h-[70vh] w-full overflow-auto">
      {state === "loading" && (
        <div className="absolute inset-0 z-10">
          <PreviewStatus label={t("Открываем предпросмотр...")} />
        </div>
      )}
      <div ref={hostRef} className="min-h-[70vh] w-full" />
    </div>
  );
}

function ExcelPreview({ url, fileName }: { url: string; fileName: string }) {
  const { t } = useTranslation();
  const hostRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "office" | "error">("loading");
  const embedUrl = officeEmbedUrl(url);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let previewer: { destroy?: () => void } | null = null;

    const run = async () => {
      try {
        const [{ default: jsPreviewExcel }, buffer] = await Promise.all([
          import("@js-preview/excel"),
          import("@js-preview/excel/lib/index.css"),
          fetchFileBuffer(url),
        ]).then(([excel, , buffer]) => [excel, buffer] as const);
        if (cancelled || !hostRef.current) return;
        hostRef.current.replaceChildren();
        const viewer = jsPreviewExcel.init(hostRef.current);
        previewer = viewer;
        await viewer.preview(buffer);
        if (!cancelled) setState("ready");
      } catch {
        previewer?.destroy?.();
        if (cancelled) return;
        if (embedUrl) setState("office");
        else setState("error");
      }
    };

    void run();
    return () => {
      cancelled = true;
      previewer?.destroy?.();
      host.replaceChildren();
    };
  }, [embedUrl, url]);

  if (state === "error") {
    return (
      <PreviewFallback
        url={url}
        fileName={fileName}
        message={t("Не удалось открыть предпросмотр")}
      />
    );
  }

  if (state === "office" && embedUrl) {
    return (
      <iframe
        title={fileName}
        src={embedUrl}
        className="h-full min-h-[70vh] w-full border-0 bg-white"
      />
    );
  }

  return (
    <div className="relative h-full min-h-[70vh] w-full overflow-hidden">
      {state === "loading" && (
        <div className="absolute inset-0 z-10 bg-background">
          <PreviewStatus label={t("Открываем предпросмотр...")} />
        </div>
      )}
      <div ref={hostRef} className="h-full min-h-[70vh] w-full" />
    </div>
  );
}

function H5pPreview({ url, fileName }: { url: string; fileName: string }) {
  const { t } = useTranslation();
  const hostRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const sessionId = crypto.randomUUID();
    let cancelled = false;

    const run = async () => {
      try {
        const buffer = await fetchFileBuffer(url);
        if (cancelled) return;
        const [{ unpackH5p }, { H5P }] = await Promise.all([
          import("shared/lib/h5p/unpackH5p"),
          import("h5p-standalone"),
        ]);
        const files = await unpackH5p(buffer);
        const controller = await ensureH5pPreviewController();
        if (cancelled) return;
        await putH5pSession(controller, sessionId, files);
        if (cancelled || !hostRef.current) return;
        hostRef.current.replaceChildren();
        await new H5P(hostRef.current, {
          h5pJsonPath: `/__h5p__/${sessionId}`,
          frameJs: "/h5p-player/frame.bundle.js",
          frameCss: "/h5p-player/styles/h5p.css",
          embedType: "div",
          frame: true,
          fullScreen: true,
          icon: true,
          copyright: false,
          export: false,
        });
        if (!cancelled) setState("ready");
      } catch {
        if (!cancelled) setState("error");
      }
    };

    void run();
    return () => {
      cancelled = true;
      dropH5pSession(sessionId);
      host.replaceChildren();
    };
  }, [url]);

  if (state === "error") {
    return (
      <PreviewFallback
        url={url}
        fileName={fileName}
        message={t("Не удалось открыть предпросмотр")}
      />
    );
  }

  return (
    <div className="relative h-full min-h-[70vh] w-full overflow-auto bg-white">
      {state === "loading" && (
        <div className="absolute inset-0 z-10 bg-background">
          <PreviewStatus label={t("Открываем предпросмотр...")} />
        </div>
      )}
      <div ref={hostRef} className="min-h-[70vh] w-full" />
    </div>
  );
}
