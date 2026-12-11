# RocketInvoice agent guide

RocketInvoice manages businesses, clients, products, tax rates, and invoices with PDF downloads. These instructions apply throughout the repository.

## Start here

- This is NOT the Next.js you know. This version has breaking changes. Read the relevant guide in `node_modules/next/dist/docs/` before writing application code, and heed deprecation notices.
- Inspect the implementation and `git status` before editing. Preserve unrelated user changes.
- Ask questions when requirements are ambiguous, implementation choices have meaningful tradeoffs, or an action is destructive. Use the question tool when available and batch related questions.
- Load relevant available skills before implementation. Do not assume a skill or tool exists just because it is mentioned here.
- Record verified repository gotchas here concisely and remove stale guidance. Existing violations are issues to address within scope, not patterns to copy.
- Never expose internal database errors, query details, credentials, or stack traces to users.

## Stack and repository layout

- Next.js 16.2, React 19.2, strict TypeScript, App Router, Turbopack, React Compiler, and `typedRoutes: true`.
- Prisma 7 with PostgreSQL and `@prisma/adapter-neon`; Better Auth with Argon2 password hashing.
- Tailwind CSS v4, shadcn/ui Base Luma, and `@base-ui/react` primitives.
- Zod v4, React Hook Form, `@hookform/resolvers/zod`, and T3 environment validation.
- React PDF Renderer for invoices, `decimal.js`, date-fns v4, and lucide-react.
- next-themes defaults to dark with `enableSystem={false}`; react-toastify handles notifications.

| Path                                                                      | Purpose                                                                                                |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `src/app/(public)/`                                                       | Public home, about, contact, and development pages                                                     |
| `src/app/auth/`                                                           | Sign-in and sign-up pages and auth layout                                                              |
| `src/app/(private)/`                                                      | Authenticated dashboard, businesses, clients, products, tax rates, invoices, settings, and admin pages |
| `src/app/api/auth/[...all]/route.ts`                                      | Better Auth GET/POST handler                                                                           |
| `src/app/globals.css`                                                     | Tailwind configuration, theme tokens, and global styles                                                |
| `src/components/<Domain>/`                                                | Application components, generally PascalCase folders and files; preserve existing names                |
| `src/components/shadcnui/`                                                | Generated shadcn primitives with kebab-case filenames                                                  |
| `src/server/<domain>/`                                                    | Actions and private queries: admin, business, client, invoice, product, taxrate, and user              |
| `src/lib/zodSchema.ts`                                                    | Shared input schemas and inferred types                                                                |
| `src/lib/types.ts`, `src/lib/utils.ts`                                    | Shared types and helpers, including `ApiResponse<T>`, `LayoutChildrenProps`, and `cn(...)`             |
| `src/lib/database/`                                                       | Prisma singleton and business ownership helper                                                         |
| `src/lib/auth.ts`, `src/lib/auth-client.ts`, `src/lib/authPermissions.ts` | Server auth, browser client, and access control                                                        |
| `src/lib/env/`                                                            | Server and client environment validation                                                               |
| `prisma/`                                                                 | Schema, committed migrations, and admin seed script                                                    |
| `generated/prisma/`                                                       | Ignored generated client; never hand-edit                                                              |
| `public/`                                                                 | Static assets served from the site root                                                                |
| `.github/`                                                                | Dependabot configuration; no CI workflows currently                                                    |

Root configuration includes `package.json`, `bun.lock`, `next.config.ts`, `prisma.config.ts`, `components.json`, `tsconfig.json`, `eslint.config.mjs`, and `.prettierrc`. Import aliases are `@/*` to `src/*` and `@generated/*` to `generated/*`.

## Setup and running locally

Use Bun as the primary package manager and keep `bun.lock` in sync with dependency changes. `package.json` requires Node.js 24+ and npm 11+ when using npm.

1. Run `bun install`.
2. Copy `.env.example` to `.env` only if `.env` does not already exist. In PowerShell, use `Copy-Item .env.example .env` after checking that it will not overwrite local configuration.
3. Set the following values locally:

   ```dotenv
   DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
   BETTER_AUTH_SECRET=replace-with-a-secret-at-least-32-characters-long
   BETTER_AUTH_URL=http://localhost:3000
   CHECKPOINT_DISABLE=1
   ```

   Use a development Neon PostgreSQL database compatible with the configured adapter. `.env.example` and parts of `README.md` still describe SQLite; their `file:./...` URL is stale and incompatible with the current schema and adapter. The URL above is a placeholder.

4. Run `bun migrate` against your development database to apply migrations and generate the client. Do not accept a database reset without approval.
5. Run `bun dev` and open `http://localhost:3000`.
6. Optionally set `ADMIN_EMAIL` and `ADMIN_PASSWORD` locally and run `bun seed` to create an admin. Never commit credentials. The seed catches errors, so inspect its output and verify the result instead of relying only on its exit code.

Environment validation runs when Next.js loads `next.config.ts`, including during builds. Update the corresponding schema in `src/lib/env/` and the non-secret `.env.example` template when adding variables. Never expose server secrets through client environment variables.

## Commands and verification

| Command                                 | Behavior                                                                            |
| --------------------------------------- | ----------------------------------------------------------------------------------- |
| `bun dev`                               | Start the development server                                                        |
| `bun lint`                              | Run ESLint with Next.js core-web-vitals and TypeScript rules                        |
| `bun run build`                         | Run `prisma generate && next build`; production compilation and TypeScript gate     |
| `bun start`                             | Serve an existing production build                                                  |
| `bun prod`                              | Generate Prisma, lint, build, then start the production server; stays running       |
| `bun migrate`                           | Run `prisma migrate dev && prisma generate`; creates/applies development migrations |
| `bun studio`                            | Run Prisma Studio headlessly; open the printed URL manually                         |
| `bun seed`                              | Run `prisma db seed`, which invokes `bun prisma/seed.ts`                            |
| `bunx prettier --check <changed-files>` | Check formatting of changed files                                                   |
| `bunx prettier --write <changed-files>` | Format changed files using repository settings                                      |

- There is no test script, test framework, or separate typecheck script. Do not report automated tests as passing when none ran. Build is the standard TypeScript gate.
- For application changes, run `bun lint` and `bun run build`, then smoke-test the affected flow. For documentation-only changes, check formatting, paths, and command accuracy; a full application build is unnecessary.
- For schema or environment changes, also verify migrations and production startup against a development database with valid environment values. `bun prod` combines checks and startup; stop it when verification is complete.
- Prefer formatting changed files to avoid unrelated churn. `.prettierrc` enables semicolons, `singleAttributePerLine`, `bracketSameLine`, `experimentalTernaries`, and `prettier-plugin-tailwindcss`.
- ESLint excludes `.next/**`, `out/**`, `build/**`, `next-env.d.ts`, and `generated/**`. There is no CI workflow to run checks for you.

## Engineering conventions

### Components, routes, and styling

- Use arrow functions for application code: `const name = (...) => ...`. Do not rewrite generated shadcn functions solely to change their declaration style.
- Keep pages requiring authentication under `(private)`. Its layout redirects unauthenticated users to `/auth/signin`; server operations must independently enforce authorization.
- Preserve existing typed-route casts (`as never` or `as unknown as never`) where required for dynamic links.
- Tailwind v4 configuration lives in `src/app/globals.css` through `@theme inline` and `@custom-variant`. Do not create `tailwind.config.ts`.
- Keep the `shadcn/tailwind.css` and `tw-animate-css` imports for component tokens and animations.
- `components.json` uses `base-luma` and maps primitives to `@/components/shadcnui`. Add primitives with `bunx shadcn add ...`.
- Use Base UI primitives. Do not introduce Radix or react-aria primitives.
- Reuse `cn(...)`, shared types, date-fns named exports, and lucide-react icons.

### Forms and validation

- Define schemas in `src/lib/zodSchema.ts` and export inferred types: `export type MyInput = z.infer<typeof mySchema>`.
- Form components use `"use client"`, React Hook Form, `zodResolver`, explicit default values, and `mode: "all"`.

```tsx
const {
  handleSubmit,
  control,
  formState: { isSubmitting },
} = useForm({
  resolver: zodResolver(mySchema),
  defaultValues: { name: "" },
  mode: "all",
});
```

- Render each field through `Controller` and the shadcn field primitives:

```tsx
<Controller
  name="name"
  control={control}
  render={({ field, fieldState }) => (
    <Field data-invalid={fieldState.invalid}>
      <FieldLabel htmlFor={field.name}>Name</FieldLabel>
      <Input
        {...field}
        id={field.name}
        aria-invalid={fieldState.invalid}
        autoComplete="name"
      />
      {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
    </Field>
  )}
/>
```

- Use `<form onSubmit={handleSubmit(handler)} noValidate>`. Disable the submit button while submitting and toggle its loading icon.
- Client validation complements server validation; it never replaces it.

### Server actions and authorization

- Use one action per file under `src/server/<domain>/<actionName>.ts`, starting with `"use server"`.
- Mutations return `ApiResponse<T>`: `{ success: boolean; data?: T; error?: string }`. Return expected failures through `error`; throw only for exceptional cases. Older actions may differ; follow this contract for new work.
- Read-only queries return domain types directly without a success/error envelope.
- Every action accepting user input must validate it with the corresponding shared Zod schema before database operations.
- Read sessions with `auth.api.getSession({ headers: await headers() })`; Next.js headers are async.
- Every private query and mutation must authenticate and authorize access. Never trust a client-supplied resource or business ID.
- Scope resources through an authenticated user's owned, active business. Use `src/lib/database/getOwnedBusinessId.ts` for business IDs and relation filters such as `business: { userId: session.user.id, deletedAt: null }` for resource queries.
- Admin operations must separately enforce the configured admin role and permissions.
- Revalidate affected paths with `revalidatePath(...)` after successful mutations.
- Return safe user-facing errors; never expose internal database failures.

### Database and money

- Import the shared default Prisma instance from `src/lib/database/dbClient.ts`. It is a `globalThis` singleton using `PrismaNeon`; do not instantiate `PrismaClient` elsewhere.
- The generator is `provider = "prisma-client"`, with `output = "../generated/prisma"`. Use `@generated/prisma/client` and related generated modules, not the `@prisma/client` import surface.
- The schema uses `provider = "postgresql"` with no inline datasource URL. `prisma.config.ts` loads `dotenv/config` and reads `env("DATABASE_URL")`.
- Committed migrations live under `prisma/migrations/`. Use `bun migrate` for schema changes; commit schema and migration files together. Do not substitute `prisma db push` or rewrite applied migrations.
- `build` and `prod` generate Prisma first. A raw `next build` can fail if generated types are missing or stale.
- Use Prisma Decimal for persisted money and decimal arithmetic for prices, totals, GST/tax, discounts, and payments. Never use binary floating-point numbers for financial calculations. Preserve precision across serialization boundaries; existing number-based DTOs are not a precedent for new calculations.

### Auth and deletion policy

- Server auth is in `src/lib/auth.ts`; the browser client is in `src/lib/auth-client.ts`. Current server plugins include `nextCookies()`, username, admin, and Expo.
- Password helpers in `src/lib/argon2.ts` wrap `@node-rs/argon2` and use `BETTER_AUTH_SECRET` as the pepper. Always use `hashPasswordFunction` / `verifyPasswordFunction` instead of calling Argon2 directly.
- Custom rate-limit configuration is currently commented out. Do not assume custom limits or password reset email delivery are configured.
- Soft-delete users, clients (the current customer model), and products using `deletedAt`.
- Business soft deletion is restricted to the super-admin permission level. The schema currently defines only `USER` and `ADMIN`, with `ADMIN` mapped to `superAdmin` in auth configuration. Clarify authorization before implementing business deletion rather than referencing a nonexistent `SUPER_ADMIN` enum.
- Never delete invoices. Use a cancelled status. Invoice status is currently a string; there is no generated `InvoiceStatus.CANCELLED` enum. Follow existing status values and validate any new status contract.

### Image uploads

- Use `useFilePicker` from `use-file-picker` when implementing image selection. It is not currently installed; add it through Bun when needed. Do not use a native file input unless there is a specific reason to bypass the hook.
- Configure `readAs: "DataURL"`, `accept: "image/*"`, `multiple: false`, and `new FileSizeValidator({ maxFileSize: 5 * 1024 * 1024 })`.
- Maintain `isFile` state; set it to true in `onFilesSuccessfullySelected` and false in `onClear`.
- Preview through `filesContent` with responsive `object-cover`, show an error above 5 MB, and provide a "Choose Image" button calling `openFilePicker`.
- Removing a selection must call `clear()` and restore the placeholder. The standard `/static/placeholder.svg` asset is currently absent; supply it when implementing this flow.
- Enforce file validation and size limits on the server too. `next.config.ts` currently has no custom `serverActions.bodySizeLimit`; do not assume a 5 MB action payload is accepted.

## PR expectations

- Keep changes focused on the requested behavior. Avoid unrelated refactors, formatting, generated output, and dependency updates.
- Describe the concrete problem, resulting behavior, and relevant tradeoffs. Include screenshots for visible UI changes and reproduction/verification steps for bug fixes.
- List exact checks run and their results. Explain any check you could not complete and its blocker; distinguish existing failures from regressions.
- Call out migrations, environment changes, dependencies, and compatibility or operational impacts. Update documentation and `.env.example` when those contracts change.
- Never commit `.env`, credentials, database dumps, `node_modules/`, `.next/`, or generated Prisma output. Review the final diff for secrets and unintended changes.

## Definition of done

- Requested behavior works end to end, including relevant loading, empty, validation, and error states.
- Authentication, business ownership, decimal precision, and deletion rules remain enforced. For data-access changes, check signed-out access and attempts to access another user's resources.
- Relevant lint, build, formatting, and manual checks pass, or remaining failures are explicitly reported with evidence. For invoice changes, verify totals, persistence, and PDF output as applicable. For UI changes, check responsive layouts and both themes.
- Required migrations, environment documentation, and lockfile updates are included. No unrelated user changes are overwritten.
- The final response states what changed, how it was verified, and any remaining limitations. Documentation-only work is complete when instructions match the repository and formatting and the diff have been checked.
