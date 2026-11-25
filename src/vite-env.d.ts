/// <reference types="vite/client" />

declare module "pptx-preview" {
  export function init(
    container: HTMLElement,
    options: { width: number; height: number }
  ): {
    preview: (buffer: ArrayBuffer) => Promise<unknown> | void;
    destroy?: () => void;
  };
}

declare module "h5p-standalone" {
  export class H5P {
    constructor(
      element: HTMLElement,
      options: {
        h5pJsonPath: string;
        frameJs: string;
        frameCss: string;
        embedType?: "div" | "iframe";
        frame?: boolean;
        fullScreen?: boolean;
        icon?: boolean;
        copyright?: boolean;
        export?: boolean;
      }
    );
  }
}

interface ImportMetaEnv {
  /** OAuth 2.0 Client ID (Google Cloud Console → Веб-клиент) */
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  /** Опционально: точный redirect URI, если не совпадает с `window.location.origin` */
  readonly VITE_GOOGLE_REDIRECT_URI?: string;
}
