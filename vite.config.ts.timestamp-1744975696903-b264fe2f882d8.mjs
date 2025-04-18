// vite.config.ts
import { vitePlugin as remix } from "file:///home/willneve/work/localista/localista-app/node_modules/@remix-run/dev/dist/index.js";
import dsv from "file:///home/willneve/work/localista/localista-app/node_modules/@rollup/plugin-dsv/dist/es/index.js";
import { defineConfig } from "file:///home/willneve/work/localista/localista-app/node_modules/vite/dist/node/index.js";
import { envOnlyMacros } from "file:///home/willneve/work/localista/localista-app/node_modules/vite-env-only/dist/index.js";
import tsconfigPaths from "file:///home/willneve/work/localista/localista-app/node_modules/vite-tsconfig-paths/dist/index.mjs";
var vite_config_default = defineConfig(({ mode }) => ({
  server: {
    allowedHosts: mode === "development" ? ["localista.ngrok.app", "localista-will.ngrok.app"] : [],
    port: 3e3,
    warmup: {
      ssrFiles: ["app/**/*.tsx"]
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
    sourcemap: "inline",
    cssMinify: process.env.NODE_ENV === "production",
    rollupOptions: {
      output: {
        sourcemap: "inline"
      }
    }
  },
  resolve: {
    alias: {
      ".prisma/client/index-browser": "./node_modules/.prisma/client/index-browser.js"
    }
  }
}));
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvaG9tZS93aWxsbmV2ZS93b3JrL2xvY2FsaXN0YS9sb2NhbGlzdGEtYXBwXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvaG9tZS93aWxsbmV2ZS93b3JrL2xvY2FsaXN0YS9sb2NhbGlzdGEtYXBwL3ZpdGUuY29uZmlnLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9ob21lL3dpbGxuZXZlL3dvcmsvbG9jYWxpc3RhL2xvY2FsaXN0YS1hcHAvdml0ZS5jb25maWcudHNcIjtpbXBvcnQge3ZpdGVQbHVnaW4gYXMgcmVtaXh9IGZyb20gJ0ByZW1peC1ydW4vZGV2J1xuaW1wb3J0IGRzdiBmcm9tICdAcm9sbHVwL3BsdWdpbi1kc3YnXG5pbXBvcnQge2RlZmluZUNvbmZpZ30gZnJvbSAndml0ZSdcbmltcG9ydCB7ZW52T25seU1hY3Jvc30gZnJvbSAndml0ZS1lbnYtb25seSdcbmltcG9ydCB0c2NvbmZpZ1BhdGhzIGZyb20gJ3ZpdGUtdHNjb25maWctcGF0aHMnXG5cbmRlY2xhcmUgbW9kdWxlICdAcmVtaXgtcnVuL3NlcnZlci1ydW50aW1lJyB7XG5cdGludGVyZmFjZSBGdXR1cmUge1xuXHRcdHYzX3NpbmdsZUZldGNoOiB0cnVlXG5cdH1cbn1cblxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQ29uZmlnKCh7bW9kZX0pID0+ICh7XG5cdHNlcnZlcjoge1xuXHRcdGFsbG93ZWRIb3N0czpcblx0XHRcdG1vZGUgPT09ICdkZXZlbG9wbWVudCdcblx0XHRcdFx0PyBbJ2xvY2FsaXN0YS5uZ3Jvay5hcHAnLCAnbG9jYWxpc3RhLXdpbGwubmdyb2suYXBwJ11cblx0XHRcdFx0OiBbXSxcblx0XHRwb3J0OiAzMDAwLFxuXHRcdHdhcm11cDoge1xuXHRcdFx0c3NyRmlsZXM6IFsnYXBwLyoqLyoudHN4J10sXG5cdFx0fSxcblx0fSxcblx0Y2xlYXJTY3JlZW46IGZhbHNlLFxuXHRvcHRpbWl6ZURlcHM6IHtcblx0XHRleGNsdWRlOiBbJ0BhcHBzaWduYWwvbm9kZWpzJ10sXG5cdFx0ZW50cmllczogW10sXG5cdH0sXG5cdHBsdWdpbnM6IFtcblx0XHRyZW1peCh7XG5cdFx0XHRpZ25vcmVkUm91dGVGaWxlczogWycqKi8qLmNzcyddLFxuXHRcdFx0ZnV0dXJlOiB7XG5cdFx0XHRcdHYzX3NpbmdsZUZldGNoOiB0cnVlLFxuXHRcdFx0XHR2M19sYXp5Um91dGVEaXNjb3Zlcnk6IGZhbHNlLFxuXHRcdFx0XHR2M190aHJvd0Fib3J0UmVhc29uOiB0cnVlLFxuXHRcdFx0XHR2M19mZXRjaGVyUGVyc2lzdDogdHJ1ZSxcblx0XHRcdFx0djNfcmVsYXRpdmVTcGxhdFBhdGg6IHRydWUsXG5cdFx0XHRcdHYzX3JvdXRlQ29uZmlnOiB0cnVlLFxuXHRcdFx0XHR1bnN0YWJsZV9vcHRpbWl6ZURlcHM6IHRydWUsXG5cdFx0XHR9LFxuXHRcdH0pLFxuXHRcdHRzY29uZmlnUGF0aHMoKSxcblx0XHRlbnZPbmx5TWFjcm9zKCksXG5cdFx0ZHN2KCksXG5cdF0sXG5cdGJ1aWxkOiB7XG5cdFx0c291cmNlbWFwOiAnaW5saW5lJyxcblx0XHRjc3NNaW5pZnk6IHByb2Nlc3MuZW52Lk5PREVfRU5WID09PSAncHJvZHVjdGlvbicsXG5cdFx0cm9sbHVwT3B0aW9uczoge1xuXHRcdFx0b3V0cHV0OiB7XG5cdFx0XHRcdHNvdXJjZW1hcDogJ2lubGluZScsXG5cdFx0XHR9LFxuXHRcdH0sXG5cdH0sXG5cdHJlc29sdmU6IHtcblx0XHRhbGlhczoge1xuXHRcdFx0Jy5wcmlzbWEvY2xpZW50L2luZGV4LWJyb3dzZXInOlxuXHRcdFx0XHQnLi9ub2RlX21vZHVsZXMvLnByaXNtYS9jbGllbnQvaW5kZXgtYnJvd3Nlci5qcycsXG5cdFx0fSxcblx0fSxcbn0pKVxuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUFtVCxTQUFRLGNBQWMsYUFBWTtBQUNyVixPQUFPLFNBQVM7QUFDaEIsU0FBUSxvQkFBbUI7QUFDM0IsU0FBUSxxQkFBb0I7QUFDNUIsT0FBTyxtQkFBbUI7QUFRMUIsSUFBTyxzQkFBUSxhQUFhLENBQUMsRUFBQyxLQUFJLE9BQU87QUFBQSxFQUN4QyxRQUFRO0FBQUEsSUFDUCxjQUNDLFNBQVMsZ0JBQ04sQ0FBQyx1QkFBdUIsMEJBQTBCLElBQ2xELENBQUM7QUFBQSxJQUNMLE1BQU07QUFBQSxJQUNOLFFBQVE7QUFBQSxNQUNQLFVBQVUsQ0FBQyxjQUFjO0FBQUEsSUFDMUI7QUFBQSxFQUNEO0FBQUEsRUFDQSxhQUFhO0FBQUEsRUFDYixjQUFjO0FBQUEsSUFDYixTQUFTLENBQUMsbUJBQW1CO0FBQUEsSUFDN0IsU0FBUyxDQUFDO0FBQUEsRUFDWDtBQUFBLEVBQ0EsU0FBUztBQUFBLElBQ1IsTUFBTTtBQUFBLE1BQ0wsbUJBQW1CLENBQUMsVUFBVTtBQUFBLE1BQzlCLFFBQVE7QUFBQSxRQUNQLGdCQUFnQjtBQUFBLFFBQ2hCLHVCQUF1QjtBQUFBLFFBQ3ZCLHFCQUFxQjtBQUFBLFFBQ3JCLG1CQUFtQjtBQUFBLFFBQ25CLHNCQUFzQjtBQUFBLFFBQ3RCLGdCQUFnQjtBQUFBLFFBQ2hCLHVCQUF1QjtBQUFBLE1BQ3hCO0FBQUEsSUFDRCxDQUFDO0FBQUEsSUFDRCxjQUFjO0FBQUEsSUFDZCxjQUFjO0FBQUEsSUFDZCxJQUFJO0FBQUEsRUFDTDtBQUFBLEVBQ0EsT0FBTztBQUFBLElBQ04sV0FBVztBQUFBLElBQ1gsV0FBVyxRQUFRLElBQUksYUFBYTtBQUFBLElBQ3BDLGVBQWU7QUFBQSxNQUNkLFFBQVE7QUFBQSxRQUNQLFdBQVc7QUFBQSxNQUNaO0FBQUEsSUFDRDtBQUFBLEVBQ0Q7QUFBQSxFQUNBLFNBQVM7QUFBQSxJQUNSLE9BQU87QUFBQSxNQUNOLGdDQUNDO0FBQUEsSUFDRjtBQUFBLEVBQ0Q7QUFDRCxFQUFFOyIsCiAgIm5hbWVzIjogW10KfQo=
