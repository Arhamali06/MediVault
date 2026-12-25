# MediVault

Healthcare coordination and medical-records app. This repository is the **merged** application: the
Authentication screens and the Patient Dashboard now live in one React + Vite + TypeScript project with
one router.

> **Status: front-end only.** There is no backend yet. Sign-in uses one hardcoded Patient account and
> registration only validates forms. Supabase is planned (see [Moving to Supabase](#moving-to-supabase)).

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173  ->  opens on the Login screen
npm run build      # type-check (tsc) + production build into dist/
npm run preview    # serve the production build locally
```

Use a current Node LTS (Vite 8 needs Node 20.19+ / 22.12+).

## Temporary login (mock)

| Field    | Value                  |
| -------- | ---------------------- |
| Email    | `patient@medivault.com` |
| Password | `Patient@123`          |

Defined in one place: [`src/config/mockAuth.ts`](src/config/mockAuth.ts). The email is case-insensitive.

## How authentication works

```
App starts ─► "/" ─► RootRedirect ─► not signed in ─► /login
                                      signed in      ─► /patient
/login ─► AuthContext.login() ─► authService.signIn() ─► user stored ─► /patient
/patient/* ─► ProtectedRoute (no user ─► /login)
Logout (sidebar or Settings) ─► confirm dialog ─► AuthContext.logout() ─► user cleared ─► /login
```

- **Guards** (`src/routes/guards.tsx`): `GuestOnlyRoute` sends signed-in users away from Login/Sign-up to
  their dashboard; `ProtectedRoute` sends visitors without a session to `/login`; unknown URLs go to `/`.
- **Roles**: `patient`, `doctor`, `admin` exist as types, but only **Patient** has a dashboard
  (`src/config/roles.ts`). Doctor/Admin cannot sign in yet and there are no placeholder dashboards.
- **Session**: kept in `sessionStorage` (ends with the tab), or `localStorage` when "Remember me" is ticked.
  The stored user is re-built from config on reload, so edited storage cannot change the role.
  This is a client-side mock: anyone can forge storage in DevTools. Real protection arrives with Supabase.
- **Patient sign-up**: full validation (required fields, email, phone, password strength/match, Terms),
  password visibility, loading and result states. **No account is created or saved**; the success panel
  says account creation will be enabled once backend authentication is integrated. (Registering with the
  demo email shows the "already exists" error so that error path can be seen.)
- **Doctor sign-up**: full validation including specialization, license, qualifications and experience.
  A valid form opens the **Verification Pending** screen with a "demo mode" notice. Nobody is registered or
  approved. "Check approval status" always reports *pending* for now.
- **Forgot password**: validates the email and shows an honest "no email was sent" message.

## Routes

| Path | Screen | Access |
| --- | --- | --- |
| `/` | redirect (Login or dashboard) | everyone |
| `/login`, `/signup`, `/signup/patient`, `/signup/doctor`, `/forgot-password`, `/doctor/pending` | Authentication | guests only |
| `/patient` | Overview | Patient |
| `/patient/records` `/history` `/doctors` `/appointments` `/shared` `/assistant` `/settings` | Dashboard pages | Patient |

All URLs are constants in `src/routes/paths.ts`. The dashboard sits under `/patient` so future
`/doctor/...` and `/admin/...` dashboards can have pages with the same names without colliding.

## Project structure

```
src/
  assets/
    images/            dashboard images           (+ index.ts registry)
    auth/              login/sign-up illustrations and icons (+ index.ts)
  components/
    auth/              auth screen pieces; auth/ui/ = form primitives (TextField, Button, ...)
    patient/           dashboard components: icons, layout, modals, profile, ui
  config/              mockAuth.ts (credentials), roles.ts, patientNavigation.ts, formOptions.ts
  context/             AuthContext.tsx (session), AppStore.tsx (dashboard data store)
  data/                dashboard sample data
  hooks/               useAuth, useForm, useDocumentTitle, useActionHandler, useLogoutRequest, ...
  layouts/             AuthLayout.tsx, PatientLayout.tsx (wraps the dashboard store + shell)
  pages/
    auth/              Login, RoleSelection, Patient/Doctor registration, ForgotPassword, DoctorPending
    patient/           Overview, MedicalRecords, MedicalHistory, FindDoctors, Appointments, ...
  routes/              AppRoutes.tsx, guards.tsx, paths.ts
  services/auth/       authService.ts (contract), mockAuthService.ts, mockSession.ts, index.ts (swap point)
  styles/
    auth/              tokens, base, layout, forms, status
    patient/           global, interactions, responsive
  types/               auth.ts
  utils/               storage, classNames, passwordStrength, validation/
```

## Keeping the two designs from clashing

- The dashboard's element-level rules (`*`, `body`, `button`, `a`, `:focus-visible`, reduced-motion) used to be
  global. They are now scoped to `body.mv-patient` with `:where()` (zero specificity, so cascade weights are
  unchanged). `PatientLayout` adds that class while mounted and removes it on unmount. Its Dropdown portals into
  `<body>`, which is why the scope is the body rather than `.app`.
- The auth reset is scoped to `.auth` the same way.
- Auth's `.btn`, `.card` and `.logo` collided with the dashboard's; the auth versions are now `.mv-btn`,
  `.mv-card`, `.mv-logo`. Every other class name was already unique to one side.
- The dashboard's dark mode inverts the whole `<html>`. `PatientLayout` clears `data-theme` when it unmounts so
  Login never renders inverted; the saved theme is re-applied on the next sign-in.

## Moving to Supabase

Everything the UI needs goes through the `AuthService` interface in `src/services/auth/authService.ts`.

1. Add `@supabase/supabase-js` and create `supabaseAuthService.ts` implementing `AuthService`
   (`signIn`, `signOut`, `registerPatient`, `registerDoctor`, `requestPasswordReset`,
   `getDoctorVerificationStatus`, `getCurrentUser`, `getRememberedEmail`).
2. Change the single export in `src/services/auth/index.ts` to use it.
3. `getCurrentUser()` is synchronous because the mock reads browser storage. Supabase restores sessions
   asynchronously: make it async and add an `isLoading` flag to `AuthContext` so the guards wait.
4. Resolve the **role** and doctor **status** (`active` / `pending`) from your profiles table inside `signIn`.
   Add each finished dashboard to `config/roles.ts` and `ROLE_HOME` in `routes/paths.ts`; the guards then
   route people to the right place.
5. Delete `src/config/mockAuth.ts`, `mockAuthService.ts` and `mockSession.ts`.
6. Link the dashboard profile (`context/AppStore.tsx`, currently sample data "Arham Ali") to the signed-in user.

## Changes made to the Patient Dashboard

Only what integration required: routes moved under `/patient` (centralised in `routes/paths.ts`); the placeholder
Logout dialog now really logs out (same confirm-dialog pattern); the dashboard store is mounted inside
`PatientLayout`; the scoped element-level CSS described above; and files were relocated (imports/`url()` paths
rewritten by script, no other line changes). Pages, components, data and `responsive.css` are otherwise untouched.

## Notes

- `npm run build` runs `tsc --noEmit` first, so type errors fail the build.
- Three auth icons (`lock`, `medical-cross`, `pill`) are provided but not referenced by any screen yet.
- The dashboard keeps its own data in `localStorage` (`medivault-state`, `medivault-theme`, `medivault-preferences`) and uploaded
  files in IndexedDB (`medivault-files`, see `src/utils/fileStore.ts`); logging out does not clear them.
