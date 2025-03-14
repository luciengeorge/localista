# Localista Development Commands

## Build/Test/Lint

- Build: `npm run build`
- Development: `npm run dev`
- Test with Vitest: `npx vitest run [test-file-path]`
- Test single file: `npx vitest run tests/path/to/test.ts`
- Lint: `npm run lint`
- Lint & fix: `npm run lint:fix`
- Type check: `npm run typecheck`
- Format code: `npm run format`

## Code Style Guidelines

- TypeScript: Define with interfaces, explicit types, avoid `any`
- Imports order: Remix core → React/core libs → Third-party → App-specific →
  Environment → Relative
- File naming: kebab-case.tsx for components, .ts for utilities
- Variables: camelCase, Components: PascalCase, Constants: UPPERCASE
- Error handling: Use error boundaries and descriptive error types
- Use single quotes for strings, 2-space indentation
- Favor functional patterns over class-based/imperative code
- Prefer Remix data loading patterns (loaders/actions)
- Implement proper CSRF protection and input validation
- Follow Shadcn UI and Tailwind CSS conventions
