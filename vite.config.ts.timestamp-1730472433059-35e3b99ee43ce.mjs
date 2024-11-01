// vite.config.ts
import { vitePlugin as remix } from "file:///home/willneve/localista/localista-app/node_modules/@remix-run/dev/dist/index.js";
import dsv from "file:///home/willneve/localista/localista-app/node_modules/@rollup/plugin-dsv/dist/es/index.js";
import { sentryVitePlugin } from "file:///home/willneve/localista/localista-app/node_modules/@sentry/vite-plugin/dist/esm/index.mjs";
import { flatRoutes } from "file:///home/willneve/localista/localista-app/node_modules/remix-flat-routes/dist/index.js";
import { defineConfig } from "file:///home/willneve/localista/localista-app/node_modules/vite/dist/node/index.js";
import { envOnlyMacros } from "file:///home/willneve/localista/localista-app/node_modules/vite-env-only/dist/index.js";
import tsconfigPaths from "file:///home/willneve/localista/localista-app/node_modules/vite-tsconfig-paths/dist/index.mjs";
var vite_config_default = defineConfig({
  server: {
    port: 3e3
  },
  clearScreen: false,
  optimizeDeps: {
    exclude: ["@appsignal/nodejs"]
  },
  plugins: [
    remix({
      ignoredRouteFiles: ["**/*.css"],
      routes: async (defineRoutes) => {
        return flatRoutes("routes", defineRoutes, {
          ignoredRouteFiles: [
            ".*",
            "**/*.css",
            "**/*.test.{js,jsx,ts,tsx}",
            "**/__*.*"
          ]
        });
      },
      future: {
        v3_singleFetch: true,
        v3_lazyRouteDiscovery: true,
        v3_throwAbortReason: true,
        v3_fetcherPersist: true,
        v3_relativeSplatPath: true
      }
    }),
    tsconfigPaths(),
    envOnlyMacros(),
    dsv(),
    sentryVitePlugin({
      authToken: process.env.SENTRY_AUTH_TOKEN,
      org: "localista-ak",
      project: "localista"
    })
  ],
  build: {
    sourcemap: true,
    cssMinify: process.env.NODE_ENV === "production"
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
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvaG9tZS93aWxsbmV2ZS9sb2NhbGlzdGEvbG9jYWxpc3RhLWFwcFwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL2hvbWUvd2lsbG5ldmUvbG9jYWxpc3RhL2xvY2FsaXN0YS1hcHAvdml0ZS5jb25maWcudHNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL2hvbWUvd2lsbG5ldmUvbG9jYWxpc3RhL2xvY2FsaXN0YS1hcHAvdml0ZS5jb25maWcudHNcIjtpbXBvcnQge3ZpdGVQbHVnaW4gYXMgcmVtaXh9IGZyb20gJ0ByZW1peC1ydW4vZGV2J1xuaW1wb3J0IGRzdiBmcm9tICdAcm9sbHVwL3BsdWdpbi1kc3YnXG5pbXBvcnQge3NlbnRyeVZpdGVQbHVnaW59IGZyb20gJ0BzZW50cnkvdml0ZS1wbHVnaW4nXG5pbXBvcnQge2ZsYXRSb3V0ZXN9IGZyb20gJ3JlbWl4LWZsYXQtcm91dGVzJ1xuaW1wb3J0IHtkZWZpbmVDb25maWd9IGZyb20gJ3ZpdGUnXG5pbXBvcnQge2Vudk9ubHlNYWNyb3N9IGZyb20gJ3ZpdGUtZW52LW9ubHknXG5pbXBvcnQgdHNjb25maWdQYXRocyBmcm9tICd2aXRlLXRzY29uZmlnLXBhdGhzJ1xuXG5kZWNsYXJlIG1vZHVsZSAnQHJlbWl4LXJ1bi9zZXJ2ZXItcnVudGltZScge1xuXHRpbnRlcmZhY2UgRnV0dXJlIHtcblx0XHR2M19zaW5nbGVGZXRjaDogdHJ1ZVxuXHR9XG59XG5cbmV4cG9ydCBkZWZhdWx0IGRlZmluZUNvbmZpZyh7XG5cdHNlcnZlcjoge1xuXHRcdHBvcnQ6IDMwMDAsXG5cdH0sXG5cdGNsZWFyU2NyZWVuOiBmYWxzZSxcblx0b3B0aW1pemVEZXBzOiB7XG5cdFx0ZXhjbHVkZTogWydAYXBwc2lnbmFsL25vZGVqcyddLFxuXHR9LFxuXHRwbHVnaW5zOiBbXG5cdFx0cmVtaXgoe1xuXHRcdFx0aWdub3JlZFJvdXRlRmlsZXM6IFsnKiovKi5jc3MnXSxcblx0XHRcdHJvdXRlczogYXN5bmMgZGVmaW5lUm91dGVzID0+IHtcblx0XHRcdFx0cmV0dXJuIGZsYXRSb3V0ZXMoJ3JvdXRlcycsIGRlZmluZVJvdXRlcywge1xuXHRcdFx0XHRcdGlnbm9yZWRSb3V0ZUZpbGVzOiBbXG5cdFx0XHRcdFx0XHQnLionLFxuXHRcdFx0XHRcdFx0JyoqLyouY3NzJyxcblx0XHRcdFx0XHRcdCcqKi8qLnRlc3Que2pzLGpzeCx0cyx0c3h9Jyxcblx0XHRcdFx0XHRcdCcqKi9fXyouKicsXG5cdFx0XHRcdFx0XSxcblx0XHRcdFx0fSlcblx0XHRcdH0sXG5cdFx0XHRmdXR1cmU6IHtcblx0XHRcdFx0djNfc2luZ2xlRmV0Y2g6IHRydWUsXG5cdFx0XHRcdHYzX2xhenlSb3V0ZURpc2NvdmVyeTogdHJ1ZSxcblx0XHRcdFx0djNfdGhyb3dBYm9ydFJlYXNvbjogdHJ1ZSxcblx0XHRcdFx0djNfZmV0Y2hlclBlcnNpc3Q6IHRydWUsXG5cdFx0XHRcdHYzX3JlbGF0aXZlU3BsYXRQYXRoOiB0cnVlLFxuXHRcdFx0fSxcblx0XHR9KSxcblx0XHR0c2NvbmZpZ1BhdGhzKCksXG5cdFx0ZW52T25seU1hY3JvcygpLFxuXHRcdGRzdigpLFxuXHRcdHNlbnRyeVZpdGVQbHVnaW4oe1xuXHRcdFx0YXV0aFRva2VuOiBwcm9jZXNzLmVudi5TRU5UUllfQVVUSF9UT0tFTixcblx0XHRcdG9yZzogJ2xvY2FsaXN0YS1haycsXG5cdFx0XHRwcm9qZWN0OiAnbG9jYWxpc3RhJyxcblx0XHR9KSxcblx0XSxcblx0YnVpbGQ6IHtcblx0XHRzb3VyY2VtYXA6IHRydWUsXG5cdFx0Y3NzTWluaWZ5OiBwcm9jZXNzLmVudi5OT0RFX0VOViA9PT0gJ3Byb2R1Y3Rpb24nLFxuXHR9LFxuXHRyZXNvbHZlOiB7XG5cdFx0YWxpYXM6IHtcblx0XHRcdCcucHJpc21hL2NsaWVudC9pbmRleC1icm93c2VyJzpcblx0XHRcdFx0Jy4vbm9kZV9tb2R1bGVzLy5wcmlzbWEvY2xpZW50L2luZGV4LWJyb3dzZXIuanMnLFxuXHRcdH0sXG5cdH0sXG59KVxuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUFvUyxTQUFRLGNBQWMsYUFBWTtBQUN0VSxPQUFPLFNBQVM7QUFDaEIsU0FBUSx3QkFBdUI7QUFDL0IsU0FBUSxrQkFBaUI7QUFDekIsU0FBUSxvQkFBbUI7QUFDM0IsU0FBUSxxQkFBb0I7QUFDNUIsT0FBTyxtQkFBbUI7QUFRMUIsSUFBTyxzQkFBUSxhQUFhO0FBQUEsRUFDM0IsUUFBUTtBQUFBLElBQ1AsTUFBTTtBQUFBLEVBQ1A7QUFBQSxFQUNBLGFBQWE7QUFBQSxFQUNiLGNBQWM7QUFBQSxJQUNiLFNBQVMsQ0FBQyxtQkFBbUI7QUFBQSxFQUM5QjtBQUFBLEVBQ0EsU0FBUztBQUFBLElBQ1IsTUFBTTtBQUFBLE1BQ0wsbUJBQW1CLENBQUMsVUFBVTtBQUFBLE1BQzlCLFFBQVEsT0FBTSxpQkFBZ0I7QUFDN0IsZUFBTyxXQUFXLFVBQVUsY0FBYztBQUFBLFVBQ3pDLG1CQUFtQjtBQUFBLFlBQ2xCO0FBQUEsWUFDQTtBQUFBLFlBQ0E7QUFBQSxZQUNBO0FBQUEsVUFDRDtBQUFBLFFBQ0QsQ0FBQztBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFBQSxRQUNQLGdCQUFnQjtBQUFBLFFBQ2hCLHVCQUF1QjtBQUFBLFFBQ3ZCLHFCQUFxQjtBQUFBLFFBQ3JCLG1CQUFtQjtBQUFBLFFBQ25CLHNCQUFzQjtBQUFBLE1BQ3ZCO0FBQUEsSUFDRCxDQUFDO0FBQUEsSUFDRCxjQUFjO0FBQUEsSUFDZCxjQUFjO0FBQUEsSUFDZCxJQUFJO0FBQUEsSUFDSixpQkFBaUI7QUFBQSxNQUNoQixXQUFXLFFBQVEsSUFBSTtBQUFBLE1BQ3ZCLEtBQUs7QUFBQSxNQUNMLFNBQVM7QUFBQSxJQUNWLENBQUM7QUFBQSxFQUNGO0FBQUEsRUFDQSxPQUFPO0FBQUEsSUFDTixXQUFXO0FBQUEsSUFDWCxXQUFXLFFBQVEsSUFBSSxhQUFhO0FBQUEsRUFDckM7QUFBQSxFQUNBLFNBQVM7QUFBQSxJQUNSLE9BQU87QUFBQSxNQUNOLGdDQUNDO0FBQUEsSUFDRjtBQUFBLEVBQ0Q7QUFDRCxDQUFDOyIsCiAgIm5hbWVzIjogW10KfQo=
