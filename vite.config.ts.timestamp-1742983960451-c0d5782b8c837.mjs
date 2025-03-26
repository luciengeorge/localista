// vite.config.ts
import { vitePlugin as remix } from "file:///Users/lucien/src/localista/localista/node_modules/@remix-run/dev/dist/index.js";
import dsv from "file:///Users/lucien/src/localista/localista/node_modules/@rollup/plugin-dsv/dist/es/index.js";
import { defineConfig } from "file:///Users/lucien/src/localista/localista/node_modules/vite/dist/node/index.js";
import { envOnlyMacros } from "file:///Users/lucien/src/localista/localista/node_modules/vite-env-only/dist/index.js";
import tsconfigPaths from "file:///Users/lucien/src/localista/localista/node_modules/vite-tsconfig-paths/dist/index.mjs";
var vite_config_default = defineConfig(({ mode }) => ({
  server: {
    allowedHosts: mode === "development" ? ["localista.ngrok.app"] : [],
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
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvVXNlcnMvbHVjaWVuL3NyYy9sb2NhbGlzdGEvbG9jYWxpc3RhXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvVXNlcnMvbHVjaWVuL3NyYy9sb2NhbGlzdGEvbG9jYWxpc3RhL3ZpdGUuY29uZmlnLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9Vc2Vycy9sdWNpZW4vc3JjL2xvY2FsaXN0YS9sb2NhbGlzdGEvdml0ZS5jb25maWcudHNcIjtpbXBvcnQge3ZpdGVQbHVnaW4gYXMgcmVtaXh9IGZyb20gJ0ByZW1peC1ydW4vZGV2J1xuaW1wb3J0IGRzdiBmcm9tICdAcm9sbHVwL3BsdWdpbi1kc3YnXG5pbXBvcnQge2RlZmluZUNvbmZpZ30gZnJvbSAndml0ZSdcbmltcG9ydCB7ZW52T25seU1hY3Jvc30gZnJvbSAndml0ZS1lbnYtb25seSdcbmltcG9ydCB0c2NvbmZpZ1BhdGhzIGZyb20gJ3ZpdGUtdHNjb25maWctcGF0aHMnXG5cbmRlY2xhcmUgbW9kdWxlICdAcmVtaXgtcnVuL3NlcnZlci1ydW50aW1lJyB7XG5cdGludGVyZmFjZSBGdXR1cmUge1xuXHRcdHYzX3NpbmdsZUZldGNoOiB0cnVlXG5cdH1cbn1cblxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQ29uZmlnKCh7bW9kZX0pID0+ICh7XG5cdHNlcnZlcjoge1xuXHRcdGFsbG93ZWRIb3N0czogbW9kZSA9PT0gJ2RldmVsb3BtZW50JyA/IFsnbG9jYWxpc3RhLm5ncm9rLmFwcCddIDogW10sXG5cdFx0cG9ydDogMzAwMCxcblx0XHR3YXJtdXA6IHtcblx0XHRcdHNzckZpbGVzOiBbXG5cdFx0XHRcdC8vICdhcHAvcm91dGVzLyoqLyoudHN4Jyxcblx0XHRcdFx0Ly8gJ2FwcC9yb290LnRzeCcsXG5cdFx0XHRcdC8vICdhcHAvY29tcG9uZW50cy8qKi8qL3RzeCcsXG5cdFx0XHRcdCdhcHAvKiovKi50c3gnLFxuXHRcdFx0XSxcblx0XHR9LFxuXHR9LFxuXHRjbGVhclNjcmVlbjogZmFsc2UsXG5cdG9wdGltaXplRGVwczoge1xuXHRcdGV4Y2x1ZGU6IFsnQGFwcHNpZ25hbC9ub2RlanMnXSxcblx0XHRlbnRyaWVzOiBbXSxcblx0fSxcblx0cGx1Z2luczogW1xuXHRcdHJlbWl4KHtcblx0XHRcdGlnbm9yZWRSb3V0ZUZpbGVzOiBbJyoqLyouY3NzJ10sXG5cdFx0XHRmdXR1cmU6IHtcblx0XHRcdFx0djNfc2luZ2xlRmV0Y2g6IHRydWUsXG5cdFx0XHRcdHYzX2xhenlSb3V0ZURpc2NvdmVyeTogZmFsc2UsXG5cdFx0XHRcdHYzX3Rocm93QWJvcnRSZWFzb246IHRydWUsXG5cdFx0XHRcdHYzX2ZldGNoZXJQZXJzaXN0OiB0cnVlLFxuXHRcdFx0XHR2M19yZWxhdGl2ZVNwbGF0UGF0aDogdHJ1ZSxcblx0XHRcdFx0djNfcm91dGVDb25maWc6IHRydWUsXG5cdFx0XHRcdHVuc3RhYmxlX29wdGltaXplRGVwczogdHJ1ZSxcblx0XHRcdH0sXG5cdFx0fSksXG5cdFx0dHNjb25maWdQYXRocygpLFxuXHRcdGVudk9ubHlNYWNyb3MoKSxcblx0XHRkc3YoKSxcblx0XSxcblx0YnVpbGQ6IHtcblx0XHRzb3VyY2VtYXA6ICdpbmxpbmUnLFxuXHRcdGNzc01pbmlmeTogcHJvY2Vzcy5lbnYuTk9ERV9FTlYgPT09ICdwcm9kdWN0aW9uJyxcblx0XHRyb2xsdXBPcHRpb25zOiB7XG5cdFx0XHRvdXRwdXQ6IHtcblx0XHRcdFx0c291cmNlbWFwOiAnaW5saW5lJyxcblx0XHRcdH0sXG5cdFx0fSxcblx0fSxcblx0cmVzb2x2ZToge1xuXHRcdGFsaWFzOiB7XG5cdFx0XHQnLnByaXNtYS9jbGllbnQvaW5kZXgtYnJvd3Nlcic6XG5cdFx0XHRcdCcuL25vZGVfbW9kdWxlcy8ucHJpc21hL2NsaWVudC9pbmRleC1icm93c2VyLmpzJyxcblx0XHR9LFxuXHR9LFxufSkpXG4iXSwKICAibWFwcGluZ3MiOiAiO0FBQWlTLFNBQVEsY0FBYyxhQUFZO0FBQ25VLE9BQU8sU0FBUztBQUNoQixTQUFRLG9CQUFtQjtBQUMzQixTQUFRLHFCQUFvQjtBQUM1QixPQUFPLG1CQUFtQjtBQVExQixJQUFPLHNCQUFRLGFBQWEsQ0FBQyxFQUFDLEtBQUksT0FBTztBQUFBLEVBQ3hDLFFBQVE7QUFBQSxJQUNQLGNBQWMsU0FBUyxnQkFBZ0IsQ0FBQyxxQkFBcUIsSUFBSSxDQUFDO0FBQUEsSUFDbEUsTUFBTTtBQUFBLElBQ04sUUFBUTtBQUFBLE1BQ1AsVUFBVTtBQUFBO0FBQUE7QUFBQTtBQUFBLFFBSVQ7QUFBQSxNQUNEO0FBQUEsSUFDRDtBQUFBLEVBQ0Q7QUFBQSxFQUNBLGFBQWE7QUFBQSxFQUNiLGNBQWM7QUFBQSxJQUNiLFNBQVMsQ0FBQyxtQkFBbUI7QUFBQSxJQUM3QixTQUFTLENBQUM7QUFBQSxFQUNYO0FBQUEsRUFDQSxTQUFTO0FBQUEsSUFDUixNQUFNO0FBQUEsTUFDTCxtQkFBbUIsQ0FBQyxVQUFVO0FBQUEsTUFDOUIsUUFBUTtBQUFBLFFBQ1AsZ0JBQWdCO0FBQUEsUUFDaEIsdUJBQXVCO0FBQUEsUUFDdkIscUJBQXFCO0FBQUEsUUFDckIsbUJBQW1CO0FBQUEsUUFDbkIsc0JBQXNCO0FBQUEsUUFDdEIsZ0JBQWdCO0FBQUEsUUFDaEIsdUJBQXVCO0FBQUEsTUFDeEI7QUFBQSxJQUNELENBQUM7QUFBQSxJQUNELGNBQWM7QUFBQSxJQUNkLGNBQWM7QUFBQSxJQUNkLElBQUk7QUFBQSxFQUNMO0FBQUEsRUFDQSxPQUFPO0FBQUEsSUFDTixXQUFXO0FBQUEsSUFDWCxXQUFXLFFBQVEsSUFBSSxhQUFhO0FBQUEsSUFDcEMsZUFBZTtBQUFBLE1BQ2QsUUFBUTtBQUFBLFFBQ1AsV0FBVztBQUFBLE1BQ1o7QUFBQSxJQUNEO0FBQUEsRUFDRDtBQUFBLEVBQ0EsU0FBUztBQUFBLElBQ1IsT0FBTztBQUFBLE1BQ04sZ0NBQ0M7QUFBQSxJQUNGO0FBQUEsRUFDRDtBQUNELEVBQUU7IiwKICAibmFtZXMiOiBbXQp9Cg==
