import path from "path"
import { createReadStream, cpSync, existsSync, statSync } from "node:fs"
import type { IncomingMessage, ServerResponse } from "node:http"
import react from "@vitejs/plugin-react"
import { defineConfig, type Plugin, type PreviewServer, type ProxyOptions, type ViteDevServer } from "vite"
import tailwindcss from "@tailwindcss/vite"
import { API_TARGET, LOCAL_DJANGO_ORIGIN } from "./src/shared/api/api-target"
// import basicSsl from "@vitejs/plugin-basic-ssl"
// import { analyzer } from 'vite-bundle-analyzer'

/**
 * Auth cookies from uadmin come as Domain=.kstu.kg; Secure; SameSite=None.
 * On http://localhost Chrome keeps them until DevTools is open, then drops
 * the whole jar on reload. Rewrite them into ordinary first-party cookies.
 */
function relaxDevCookies(proxyRes: IncomingMessage, req: IncomingMessage) {
  const raw = proxyRes.headers["set-cookie"]
  if (!raw?.length) return
  const browserIsHttps = Boolean(
    (req.socket as { encrypted?: boolean }).encrypted
  )
  proxyRes.headers["set-cookie"] = raw.map((cookie) => {
    let next = cookie
      .replace(/;\s*Domain=[^;]*/gi, "")
      .replace(/;\s*Partitioned/gi, "")
      .replace(/;\s*Path=[^;]*/i, "; Path=/")
    if (!/;\s*Path=/i.test(next)) next += "; Path=/"
    if (!browserIsHttps) {
      next = next
        .replace(/;\s*Secure/gi, "")
        .replace(/;\s*SameSite=None/gi, "; SameSite=Lax")
    }
    return next
  })
}

const cookieProxy: ProxyOptions = {
  changeOrigin: true,
  configure: (proxy) => {
    proxy.on("proxyRes", relaxDevCookies)
  },
}

const localProxy =
  API_TARGET === "local"
    ? {
        "/api": {
          target: LOCAL_DJANGO_ORIGIN,
          ...cookieProxy,
        },
        "/media": {
          target: LOCAL_DJANGO_ORIGIN,
          changeOrigin: true,
        },
        "/users": {
          target: "https://uadmin.kstu.kg",
          secure: true,
          ...cookieProxy,
        },
      }
    : undefined;

/**
 * Production (nginx / Django static) often has no MIME mapping for `.mjs`
 * and answers with application/octet-stream. Chrome then refuses to run
 * the pdf.js module worker ("Setting up fake worker"). `.js` is already
 * served as JavaScript, same as the rest of the bundle.
 */
function pdfWorkerAsJavaScript(): Plugin {
  return {
    name: "pdf-worker-javascript-mime",
    generateBundle(_options, bundle) {
      const renames: Array<[string, string]> = []
      for (const [fileName, item] of Object.entries(bundle)) {
        if (item.type !== "asset" || !/pdf\.worker.+\.mjs$/.test(fileName)) continue
        const next = fileName.replace(/\.mjs$/, ".js")
        item.fileName = next
        renames.push([fileName, next])
      }
      for (const [from, to] of renames) {
        const item = bundle[from]
        delete bundle[from]
        bundle[to] = item
      }
      if (!renames.length) return
      for (const item of Object.values(bundle)) {
        if (item.type !== "chunk") continue
        let code = item.code
        for (const [from, to] of renames) {
          const fromBase = from.split("/").pop()
          const toBase = to.split("/").pop()
          if (fromBase && toBase && fromBase !== toBase) {
            code = code.split(fromBase).join(toBase)
          }
        }
        item.code = code
      }
    },
  }
}

function h5pAssetType(filePath: string) {
  if (filePath.endsWith(".js")) return "text/javascript"
  if (filePath.endsWith(".css")) return "text/css"
  if (filePath.endsWith(".woff2")) return "font/woff2"
  if (filePath.endsWith(".woff")) return "font/woff"
  if (filePath.endsWith(".gif")) return "image/gif"
  if (filePath.endsWith(".svg")) return "image/svg+xml"
  if (filePath.endsWith(".png")) return "image/png"
  return "application/octet-stream"
}

function h5pPlayerAssetsPlugin(): Plugin {
  const source = path.resolve("node_modules/h5p-standalone/dist")
  const sourceRoot = source.endsWith(path.sep) ? source : source + path.sep
  let outDir = path.resolve("dist")

  const handler = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    try {
      const raw = (req.url || "/").split("?")[0]
      const rel = decodeURIComponent(raw).replace(/^\/+/, "")
      if (!rel || rel.includes("\0") || rel.includes("..")) {
        next()
        return
      }
      const filePath = path.normalize(path.join(source, rel))
      if (filePath !== source && !filePath.startsWith(sourceRoot)) {
        res.statusCode = 403
        res.end()
        return
      }
      if (!existsSync(filePath) || !statSync(filePath).isFile()) {
        next()
        return
      }
      res.setHeader("Content-Type", h5pAssetType(filePath))
      createReadStream(filePath).pipe(res)
    } catch {
      next()
    }
  }

  return {
    name: "h5p-player-assets",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    configureServer(server: ViteDevServer) {
      server.middlewares.use("/h5p-player", handler)
    },
    configurePreviewServer(server: PreviewServer) {
      server.middlewares.use("/h5p-player", handler)
    },
    closeBundle() {
      cpSync(source, path.join(outDir, "h5p-player"), { recursive: true })
    },
  }
}

export default defineConfig({
  plugins: [
    react(), // Fast Refresh включен по умолчанию для лучшего HMR
    tailwindcss(),
    h5pPlayerAssetsPlugin(),
    pdfWorkerAsJavaScript(),
    
    // basicSsl() // Отключено - используем ngrok для HTTPS
  ],
  server: {
    host: '0.0.0.0',
    allowedHosts: true, // Разрешаем ngrok и другие хосты
    ...(localProxy ? { proxy: localProxy } : {}),
    // Оптимизация HMR
    hmr: {
      overlay: true, // Показывать ошибки как оверлей
    },
    // Улучшенное кэширование
    fs: {
      strict: false
    }
  },
  resolve: {
    alias: [
      // Exact match only. A string alias would also rewrite
      // pdfjs-dist/legacy/build/pdf.worker.min.mjs and break the worker.
      {
        find: /^pdfjs-dist$/,
        replacement: path.resolve("./node_modules/pdfjs-dist/legacy/build/pdf.mjs"),
      },
      { find: "app", replacement: path.resolve("./src/app/") },
      { find: "entities", replacement: path.resolve("./src/entities/") },
      { find: "features", replacement: path.resolve("./src/features/") },
      { find: "pages", replacement: path.resolve("./src/pages/") },
      { find: "shared", replacement: path.resolve("./src/shared/") },
      { find: "widgets", replacement: path.resolve("./src/widgets/") },
      { find: "@", replacement: path.resolve("./src/@/") },
      { find: "lib", replacement: path.resolve("./src/lib") },
    ],
  },
  // Оптимизация зависимостей для dev режима
  optimizeDeps: {
    exclude: ["pdfjs-dist"],
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      '@tanstack/react-query',
      'lucide-react'
    ],
    // Принудительная предварительная сборка для стабильности HMR
    force: false
  },
  build: {
    chunkSizeWarningLimit: 500,
    modulePreload: false,
    rollupOptions: {
      output: {
        assetFileNames(assetInfo) {
          const sourceName = assetInfo.names?.[0] ?? assetInfo.name ?? ""
          if (sourceName.includes("pdf.worker") && sourceName.endsWith(".mjs")) {
            return "assets/[name]-[hash].js"
          }
          return "assets/[name]-[hash][extname]"
        },
        manualChunks: {
          react: ['react', 'react-dom'],
          'react-router': ['react-router-dom'],
          'react-query': ['@tanstack/react-query'],
          charts: ['recharts'],
          icons: ['lucide-react', 'react-icons'],
        },
      },
    },
  },
  // Кэширование для ускорения пересборки
  cacheDir: 'node_modules/.vite'
})
