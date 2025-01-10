// vite.config.ts
import { vitePlugin as remix } from "file:///home/willneve/work/localista/localista-app/node_modules/@remix-run/dev/dist/index.js";
import dsv from "file:///home/willneve/work/localista/localista-app/node_modules/@rollup/plugin-dsv/dist/es/index.js";
import { defineConfig } from "file:///home/willneve/work/localista/localista-app/node_modules/vite/dist/node/index.js";
import { envOnlyMacros } from "file:///home/willneve/work/localista/localista-app/node_modules/vite-env-only/dist/index.js";
import tsconfigPaths from "file:///home/willneve/work/localista/localista-app/node_modules/vite-tsconfig-paths/dist/index.mjs";
var vite_config_default = defineConfig({
  server: {
    port: 3e3,
    warmup: {
      ssrFiles: [
        // 'app/routes/**/*.tsx',
        // 'app/root.tsx',
        // 'app/components/**/*/tsx',
        "app/**/*.tsx"
      ]
    }
  },
  clearScreen: false,
  optimizeDeps: {
    exclude: ["@appsignal/nodejs"],
    entries: []
  },
  plugins: [
    remix({
      ignoredRouteFiles: ["**/*.css"],
      future: {
        v3_singleFetch: true,
        v3_lazyRouteDiscovery: false,
        v3_throwAbortReason: true,
        v3_fetcherPersist: true,
        v3_relativeSplatPath: true,
        v3_routeConfig: true,
        unstable_optimizeDeps: true
      }
    }),
    tsconfigPaths(),
    envOnlyMacros(),
    dsv()
  ],
  build: {
    sourcemap: "hidden",
    cssMinify: process.env.NODE_ENV === "production",
    rollupOptions: {
      output: {
        sourcemap: "hidden",
        sourcemapBaseUrl: "https://app.localista.ai"
      }
    }
  },
  resolve: {
    alias: {
      ".prisma/client/index-browser": "./node_modules/.prisma/client/index-browser.js"
    }
  }
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvaG9tZS93aWxsbmV2ZS93b3JrL2xvY2FsaXN0YS9sb2NhbGlzdGEtYXBwXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvaG9tZS93aWxsbmV2ZS93b3JrL2xvY2FsaXN0YS9sb2NhbGlzdGEtYXBwL3ZpdGUuY29uZmlnLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9ob21lL3dpbGxuZXZlL3dvcmsvbG9jYWxpc3RhL2xvY2FsaXN0YS1hcHAvdml0ZS5jb25maWcudHNcIjtpbXBvcnQge3ZpdGVQbHVnaW4gYXMgcmVtaXh9IGZyb20gJ0ByZW1peC1ydW4vZGV2J1xuaW1wb3J0IGRzdiBmcm9tICdAcm9sbHVwL3BsdWdpbi1kc3YnXG5pbXBvcnQge2RlZmluZUNvbmZpZ30gZnJvbSAndml0ZSdcbmltcG9ydCB7ZW52T25seU1hY3Jvc30gZnJvbSAndml0ZS1lbnYtb25seSdcbmltcG9ydCB0c2NvbmZpZ1BhdGhzIGZyb20gJ3ZpdGUtdHNjb25maWctcGF0aHMnXG5cbmRlY2xhcmUgbW9kdWxlICdAcmVtaXgtcnVuL3NlcnZlci1ydW50aW1lJyB7XG5cdGludGVyZmFjZSBGdXR1cmUge1xuXHRcdHYzX3NpbmdsZUZldGNoOiB0cnVlXG5cdH1cbn1cblxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQ29uZmlnKHtcblx0c2VydmVyOiB7XG5cdFx0cG9ydDogMzAwMCxcblx0XHR3YXJtdXA6IHtcblx0XHRcdHNzckZpbGVzOiBbXG5cdFx0XHRcdC8vICdhcHAvcm91dGVzLyoqLyoudHN4Jyxcblx0XHRcdFx0Ly8gJ2FwcC9yb290LnRzeCcsXG5cdFx0XHRcdC8vICdhcHAvY29tcG9uZW50cy8qKi8qL3RzeCcsXG5cdFx0XHRcdCdhcHAvKiovKi50c3gnLFxuXHRcdFx0XSxcblx0XHR9LFxuXHR9LFxuXHRjbGVhclNjcmVlbjogZmFsc2UsXG5cdG9wdGltaXplRGVwczoge1xuXHRcdGV4Y2x1ZGU6IFsnQGFwcHNpZ25hbC9ub2RlanMnXSxcblx0XHRlbnRyaWVzOiBbXSxcblx0fSxcblx0cGx1Z2luczogW1xuXHRcdHJlbWl4KHtcblx0XHRcdGlnbm9yZWRSb3V0ZUZpbGVzOiBbJyoqLyouY3NzJ10sXG5cdFx0XHRmdXR1cmU6IHtcblx0XHRcdFx0djNfc2luZ2xlRmV0Y2g6IHRydWUsXG5cdFx0XHRcdHYzX2xhenlSb3V0ZURpc2NvdmVyeTogZmFsc2UsXG5cdFx0XHRcdHYzX3Rocm93QWJvcnRSZWFzb246IHRydWUsXG5cdFx0XHRcdHYzX2ZldGNoZXJQZXJzaXN0OiB0cnVlLFxuXHRcdFx0XHR2M19yZWxhdGl2ZVNwbGF0UGF0aDogdHJ1ZSxcblx0XHRcdFx0djNfcm91dGVDb25maWc6IHRydWUsXG5cdFx0XHRcdHVuc3RhYmxlX29wdGltaXplRGVwczogdHJ1ZSxcblx0XHRcdH0sXG5cdFx0fSksXG5cdFx0dHNjb25maWdQYXRocygpLFxuXHRcdGVudk9ubHlNYWNyb3MoKSxcblx0XHRkc3YoKSxcblx0XSxcblx0YnVpbGQ6IHtcblx0XHRzb3VyY2VtYXA6ICdoaWRkZW4nLFxuXHRcdGNzc01pbmlmeTogcHJvY2Vzcy5lbnYuTk9ERV9FTlYgPT09ICdwcm9kdWN0aW9uJyxcblx0XHRyb2xsdXBPcHRpb25zOiB7XG5cdFx0XHRvdXRwdXQ6IHtcblx0XHRcdFx0c291cmNlbWFwOiAnaGlkZGVuJyxcblx0XHRcdFx0c291cmNlbWFwQmFzZVVybDogJ2h0dHBzOi8vYXBwLmxvY2FsaXN0YS5haScsXG5cdFx0XHR9LFxuXHRcdH0sXG5cdH0sXG5cdHJlc29sdmU6IHtcblx0XHRhbGlhczoge1xuXHRcdFx0Jy5wcmlzbWEvY2xpZW50L2luZGV4LWJyb3dzZXInOlxuXHRcdFx0XHQnLi9ub2RlX21vZHVsZXMvLnByaXNtYS9jbGllbnQvaW5kZXgtYnJvd3Nlci5qcycsXG5cdFx0fSxcblx0fSxcbn0pXG4iXSwKICAibWFwcGluZ3MiOiAiO0FBQW1ULFNBQVEsY0FBYyxhQUFZO0FBQ3JWLE9BQU8sU0FBUztBQUNoQixTQUFRLG9CQUFtQjtBQUMzQixTQUFRLHFCQUFvQjtBQUM1QixPQUFPLG1CQUFtQjtBQVExQixJQUFPLHNCQUFRLGFBQWE7QUFBQSxFQUMzQixRQUFRO0FBQUEsSUFDUCxNQUFNO0FBQUEsSUFDTixRQUFRO0FBQUEsTUFDUCxVQUFVO0FBQUE7QUFBQTtBQUFBO0FBQUEsUUFJVDtBQUFBLE1BQ0Q7QUFBQSxJQUNEO0FBQUEsRUFDRDtBQUFBLEVBQ0EsYUFBYTtBQUFBLEVBQ2IsY0FBYztBQUFBLElBQ2IsU0FBUyxDQUFDLG1CQUFtQjtBQUFBLElBQzdCLFNBQVMsQ0FBQztBQUFBLEVBQ1g7QUFBQSxFQUNBLFNBQVM7QUFBQSxJQUNSLE1BQU07QUFBQSxNQUNMLG1CQUFtQixDQUFDLFVBQVU7QUFBQSxNQUM5QixRQUFRO0FBQUEsUUFDUCxnQkFBZ0I7QUFBQSxRQUNoQix1QkFBdUI7QUFBQSxRQUN2QixxQkFBcUI7QUFBQSxRQUNyQixtQkFBbUI7QUFBQSxRQUNuQixzQkFBc0I7QUFBQSxRQUN0QixnQkFBZ0I7QUFBQSxRQUNoQix1QkFBdUI7QUFBQSxNQUN4QjtBQUFBLElBQ0QsQ0FBQztBQUFBLElBQ0QsY0FBYztBQUFBLElBQ2QsY0FBYztBQUFBLElBQ2QsSUFBSTtBQUFBLEVBQ0w7QUFBQSxFQUNBLE9BQU87QUFBQSxJQUNOLFdBQVc7QUFBQSxJQUNYLFdBQVcsUUFBUSxJQUFJLGFBQWE7QUFBQSxJQUNwQyxlQUFlO0FBQUEsTUFDZCxRQUFRO0FBQUEsUUFDUCxXQUFXO0FBQUEsUUFDWCxrQkFBa0I7QUFBQSxNQUNuQjtBQUFBLElBQ0Q7QUFBQSxFQUNEO0FBQUEsRUFDQSxTQUFTO0FBQUEsSUFDUixPQUFPO0FBQUEsTUFDTixnQ0FDQztBQUFBLElBQ0Y7QUFBQSxFQUNEO0FBQ0QsQ0FBQzsiLAogICJuYW1lcyI6IFtdCn0K
