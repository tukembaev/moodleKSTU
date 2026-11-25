const SW_URL = "/h5p-preview-sw.js";

export async function ensureH5pPreviewController(): Promise<ServiceWorker> {
  if (!("serviceWorker" in navigator)) {
    throw new Error("service-worker-unavailable");
  }

  const controlled = new Promise<ServiceWorker | null>((resolve) => {
    if (navigator.serviceWorker.controller) {
      resolve(navigator.serviceWorker.controller);
      return;
    }
    const timeout = window.setTimeout(() => resolve(navigator.serviceWorker.controller), 5000);
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      () => {
        window.clearTimeout(timeout);
        resolve(navigator.serviceWorker.controller);
      },
      { once: true }
    );
  });

  const registration = await navigator.serviceWorker.register(SW_URL, {
    scope: "/",
    updateViaCache: "none",
  });
  const ready = await navigator.serviceWorker.ready;
  ready.active?.postMessage({ type: "H5P_CLAIM" });

  const controller = (await controlled) || navigator.serviceWorker.controller || registration.active;
  if (!controller || !navigator.serviceWorker.controller) {
    throw new Error("service-worker-inactive");
  }
  return navigator.serviceWorker.controller;
}

export function putH5pSession(
  controller: ServiceWorker,
  sessionId: string,
  files: Record<string, ArrayBuffer>
): Promise<void> {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timer = window.setTimeout(() => reject(new Error("h5p-sw-timeout")), 15000);
    channel.port1.onmessage = () => {
      window.clearTimeout(timer);
      resolve();
    };
    controller.postMessage({ type: "H5P_PUT", sessionId, files }, [
      channel.port2,
      ...Object.values(files),
    ]);
  });
}

export function dropH5pSession(sessionId: string) {
  navigator.serviceWorker?.controller?.postMessage({ type: "H5P_DROP", sessionId });
}
