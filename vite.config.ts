import path from "path"
import type { IncomingMessage } from "http"
import react from "@vitejs/plugin-react"
import { defineConfig, type ProxyOptions } from "vite"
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

export default defineConfig({
  plugins: [
    react(), // Fast Refresh включен по умолчанию для лучшего HMR
    tailwindcss(),
    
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
    alias: {
      'app': path.resolve("./src/app/"),
      'entities': path.resolve("./src/entities/"),
      'features': path.resolve("./src/features/"),
      'pages': path.resolve("./src/pages/"),
      'shared': path.resolve("./src/shared/"),
      'widgets': path.resolve("./src/widgets/"),
      '@': path.resolve("./src/@/"),
      'lib': path.resolve("./src/lib"),
    }
  },
  // Оптимизация зависимостей для dev режима
  optimizeDeps: {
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
