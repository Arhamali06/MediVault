# MediVault

Healthcare coordination and medical-records app. This repository is the **merged** application: the
Authentication screens, the Patient Dashboard and the Doctor Dashboard live in one React + Vite + TypeScript project with
one router.

> **Status: front-end only.** There is no backend yet. Sign-in uses two hardcoded Patient accounts and
> two hardcoded Doctor accounts, and registration only validates forms. Supabase is planned (see [Moving to Supabase](#moving-to-supabase)).

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173  ->  opens on the Login screen
npm run build      # type-check (tsc) + production build into dist/
npm run preview    # serve the production build locally
```

Use a current Node LTS (Vite 8 needs Node 20.19+ / 22.12+).

## Temporary login (mock)

| Role    | Email                   | Password      | Opens      |
| ------- | ----------------------- | ------------- | ---------- |
| Patient | `patient@medivault.com` | `Patient@123` | `/patient` |
| Patient | `patient2@medivault.com` | `Patient@123` | `/patient` |
| Doctor  | `doctor@medivault.com`  | `Doctor@123`  | `/doctor`  |
| Doctor  | `doctor2@medivault.com` | `Doctor@123`  | `/doctor`  |

The second accounts exist to try the rules between several patients and doctors.

Defined in one place: [`src/config/mockAuth.ts`](src/config/mockAuth.ts). The email is case-insensitive.

## How authentication works

```
App starts ─► "/" ─► RootRedirect ─► not signed in ─► /login
                                      signed in      ─► /patient or /doctor (by role)
/login ─► AuthContext.login() ─► authService.signIn() ─► user stored ─► /patient or /doctor
/patient/*, /doctor/* ─► ProtectedRoute (no user ─► /login, other role ─► own dashboard)
Logout (sidebar or Settings) ─► confirm dialog ─► AuthContext.logout() ─► user cleared ─► /login
```

- **Guards** (`src/routes/guards.tsx`): `GuestOnlyRoute` sends signed-in users away from Login/Sign-up to
  their dashboard; `ProtectedRoute` sends visitors without a session to `/login`; unknown URLs go to `/`.
- **Roles**: `patient`, `doctor`, `admin` exist as types. **Patient** and **Doctor** have a dashboard
  (`src/config/roles.ts`). Admin cannot sign in yet and there is no placeholder dashboard.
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
| `/doctor` | Overview | Doctor |
| `/doctor/appointments` (`?tab=availability`, `?view=all`) `/patients` `/records` `/assistant` `/settings` | Dashboard pages | Doctor |

All URLs are constants in `src/routes/paths.ts`. Each dashboard has its own prefix, so pages with
the same name (such as `appointments`) do not collide.

## Project structure

```
src/
  assets/
    images/            dashboard images           (+ index.ts registry)
    auth/              login/sign-up illustrations and icons (+ index.ts)
  components/
    auth/              auth screen pieces; auth/ui/ = form primitives (TextField, Button, ...)
    patient/           dashboard components: icons, layout, modals, profile, ui
    doctor/            doctor components: layout, modals, ui (reuses patient Icon, Modal and Dropdown)
  config/              mockAuth.ts (credentials), roles.ts, patientNavigation.ts, doctorNavigation.ts, formOptions.ts
  context/             AuthContext.tsx (session), AppStore.tsx (patient view), DoctorStore.tsx (doctor view)
  data/                sample data; clinicSeed.ts builds the shared clinic data
  hooks/               useAuth, useForm, useDocumentTitle, useActionHandler, useLogoutRequest, ...
  layouts/             AuthLayout.tsx, PatientLayout.tsx, DoctorLayout.tsx (wrap the store + shell)
  pages/
    auth/              Login, RoleSelection, Patient/Doctor registration, ForgotPassword, DoctorPending
    patient/           Overview, MedicalRecords, MedicalHistory, FindDoctors, Appointments, ...
    doctor/            Overview, Appointments (+ Availability), Patients, Records, AiAssistant, Settings
  routes/              AppRoutes.tsx, guards.tsx, paths.ts
  services/auth/       authService.ts (contract), mockAuthService.ts, mockSession.ts, index.ts (swap point)
  services/clinic/     shared data and rules: clinicStore, access, appointments, records, requests, people, summarizer
  styles/
    auth/              tokens, base, layout, forms, status
    patient/           global, interactions, responsive (shared by both dashboards)
    doctor/            doctor, responsive (every class starts with `d-` or is under `.doc`)
  types/               auth.ts, clinic.ts (shared data), patient.ts, doctor.ts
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
6. Replace the bodies of the functions in `src/services/clinic/` with API calls and enforce the same rules on the server
   (for example with row level security). Accounts are linked to their data by `profileId`.

## Shared clinic data and rules

Both dashboards read and change one data set (`src/services/clinic/clinicStore.ts`, saved in `localStorage`), so a
request made by a patient appears on the doctor side with the same status.

- **Appointments:** a reason is required and a new appointment is *Requested*. Only the assigned doctor can accept
  (*Confirmed*) or reject it. A slot can be taken once, and a patient can have one active appointment per doctor per day.
- **My Patients:** patients with at least one appointment that this doctor accepted. Completing or cancelling it, or
  rejecting a later request, does not remove the patient.
- **Record access:** association + the patient shared that record + the permission is active. Every list, search,
  preview, download and summary checks this in `access.ts`. Being a patient of a doctor does not give access to records.
- **Record requests:** a doctor can ask a patient of theirs for types of records and must give a reason. The patient
  chooses which records to share, or declines. A request gives no access and does not show the doctor which records exist.
  One request can be open per doctor and patient; it expires when its appointment is over or cancelled (`requests.ts`).
- **AI Report Summarizer:** checks access again right before it summarizes. The output is a labelled sample; files are not read.
- **Medical history:** entries made by the patient are never marked as verified.
- **Doctor verification** can only be changed by an administrator. The Admin portal does not exist yet.

> **These checks run in the browser.** Anyone can open DevTools and read or change `localStorage`. They show the intended
> behaviour but do not protect real medical data. That needs a server.

The sample data has 247 patients for the first doctor and appointments that are placed around today's date.
The AI Assistant gives prepared answers (`src/data/doctorAssistant.ts`), and changing the password is simulated.

## Changes made to the Patient Dashboard

Only what integration required: routes moved under `/patient` (centralised in `routes/paths.ts`); the placeholder
Logout dialog now really logs out (same confirm-dialog pattern); the dashboard store is mounted inside
`PatientLayout`; the scoped element-level CSS described above; and files were relocated (imports/`url()` paths
rewritten by script, no other line changes). Pages, components, data and `responsive.css` are otherwise untouched.

## Notes

- `npm run build` runs `tsc --noEmit` first, so type errors fail the build.
- Three auth icons (`lock`, `medical-cross`, `pill`) are provided but not referenced by any screen yet.
- The clinic data is in `localStorage` (`medivault-clinic`) and uploaded
  files in IndexedDB (`medivault-files`, see `src/utils/fileStore.ts`); settings and chat use
  `medivault-preferences`, `medivault-theme`, `medivault-doctor-state` and `medivault-doctor-theme`. Older saved data
  (`medivault-state`) is moved over once. Logging out does not clear them.
