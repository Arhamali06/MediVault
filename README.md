# MediVault

Healthcare coordination and medical-records app. This repository is the **merged** application: the
Authentication screens and the Patient, Doctor and Admin Dashboards live in one React + Vite + TypeScript project with
one router.

> **Status: front-end only.** There is no backend yet. Sign-in uses the demo accounts below and accounts created on
> the Sign Up screen, and all data stays in the browser. See [Connecting a backend](#connecting-a-backend).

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
| Admin   | `admin@medivault.com`   | `Admin@123`   | `/admin`   |

Or create your own account on the Sign Up screen. The second accounts exist to try the rules between several
patients and doctors. There is one administrator, who uses the same Login screen as everyone else. An administrator cannot register.

Defined in one place: [`src/config/mockAuth.ts`](src/config/mockAuth.ts). The email is case-insensitive.

## How authentication works

```
App starts ─► "/" ─► RootRedirect ─► not signed in ─► /login
                                      signed in      ─► /patient, /doctor or /admin (by role)
/login ─► AuthContext.login() ─► authService.signIn() ─► user stored ─► /patient, /doctor or /admin
/patient/*, /doctor/*, /admin/* ─► ProtectedRoute (no user ─► /login, other role ─► own dashboard)
Logout (sidebar or Settings) ─► confirm dialog ─► AuthContext.logout() ─► user cleared ─► /login
```

- **Guards** (`src/routes/guards.tsx`): `GuestOnlyRoute` sends signed-in users away from Login/Sign-up to
  their dashboard; `ProtectedRoute` sends visitors without a session to `/login`; unknown URLs go to `/`.
- **Roles**: `patient`, `doctor` and `admin` each have a dashboard (`src/config/roles.ts`).
- **Account status**: suspended accounts, and doctors who are not verified, cannot sign in. Suspending someone who is
  signed in ends that session (`src/services/clinic/accounts.ts`).
- **Session**: kept in `sessionStorage` (ends with the tab), or `localStorage` when "Remember me" is ticked.
  The stored user is re-built from config on reload, so edited storage cannot change the role.
  This is a client-side mock: anyone can forge storage in DevTools. Real protection needs a backend.
- **Patient sign-up**: creates an account that can sign in at once and starts empty. The Admin sees the new patient
  and gets a notification.
- **Doctor sign-up**: creates an account that is *Pending* and sends the application to the Admin (Doctor Management).
  Four steps: personal details with the CNIC number, medical background with the PMDC number and its expiry date,
  documents, and the account. Required files (PDF, JPG or PNG, up to 5 MB): CNIC front and back, medical license, degree,
  and for specialists a specialization certificate (`src/config/doctorDocuments.ts`). A CNIC or PMDC number can be used
  once. The doctor cannot sign in and is hidden from patients until it is approved; a rejected doctor is told the reason
  when signing in. "Check approval status" shows the current state.
- **Changes requested**: the Admin can ask for documents again. The doctor signs in, sees the message and sends only those
  files on `/doctor/documents`. This opens no session, and the page is only reachable right after the right password.
- **Where accounts live**: only in the browser they were created in (`services/clinic/registration.ts`), so another
  computer does not know them. An email can be used once. The sign-in email stays the one used to register. Passwords are
  stored as a salted PBKDF2 hash under `medivault-credentials`, apart from the shared data. Hashing needs https or
  localhost. This is still a mock and not real protection.
- **Change password** (Settings of every role): checks the current password and stores the new one as a hash in this
  browser. This also works for the demo accounts; removing `medivault-credentials` from the browser storage brings their
  passwords from the table back, but also deletes the sign-in details of accounts registered there.
- **Forgot password**: validates the email and shows an honest "no email was sent" message.

## Routes

| Path | Screen | Access |
| --- | --- | --- |
| `/` | redirect (Login or dashboard) | everyone |
| `/login`, `/signup`, `/signup/patient`, `/signup/doctor`, `/forgot-password`, `/doctor/pending`, `/doctor/documents` | Authentication | guests only |
| `/patient` | Overview | Patient |
| `/patient/records` `/history` `/doctors` `/appointments` `/shared` `/assistant` `/settings` | Dashboard pages | Patient |
| `/doctor` | Overview | Doctor |
| `/doctor/appointments` (`?tab=availability`, `?view=all`) `/patients` `/records` `/assistant` `/settings` | Dashboard pages | Doctor |
| `/admin` | Overview | Admin |
| `/admin/users` (`?status=Suspended`) `/doctors` (`?tab=pending`) `/patients` `/appointments` `/activity` `/notifications` `/analytics` `/settings` | Dashboard pages | Admin |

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
    admin/             admin components: layout, modals, ui (tables, charts; reuses doctor and patient parts)
  config/              mockAuth.ts (credentials), roles.ts, patientNavigation.ts, doctorNavigation.ts,
                       adminNavigation.ts, formOptions.ts, doctorDocuments.ts (documents and checklist)
  context/             AuthContext.tsx (session), AppStore.tsx (patient view), DoctorStore.tsx (doctor view),
                       AdminStore.tsx (admin view)
  data/                sample data; clinicSeed.ts builds the shared clinic data, adminSeed.ts its accounts and log
  hooks/               useAuth, useForm, useDocumentTitle, useActionHandler, useLogoutRequest, ...
  layouts/             AuthLayout.tsx, PatientLayout.tsx, DoctorLayout.tsx, AdminLayout.tsx (wrap the store + shell)
  pages/
    auth/              Login, RoleSelection, Patient/Doctor registration, ForgotPassword, DoctorPending, DoctorCorrection
    patient/           Overview, MedicalRecords, MedicalHistory, FindDoctors, Appointments, ...
    doctor/            Overview, Appointments (+ Availability), Patients, Records, AiAssistant, Settings
    admin/             Overview, Users, Doctors, Patients, Appointments, Activity, Notifications, Analytics, Settings
  routes/              AppRoutes.tsx, guards.tsx, paths.ts
  services/auth/       authService.ts (contract), mockAuthService.ts, mockSession.ts, mockCredentials.ts, index.ts (swap point)
  services/clinic/     shared data and rules: clinicStore, access, appointments, records, requests, people, summarizer,
                       accounts (who may sign in), registration (sign-up), admin (admin actions), adminView (what an admin may see), events
  styles/
    auth/              tokens, base, layout, forms, status
    patient/           global, interactions, responsive (shared by all dashboards)
    doctor/            doctor, responsive (every class starts with `d-` or is under `.doc`)
    admin/             admin (every class starts with `a-` or is under `.adm`)
  types/               auth.ts, clinic.ts (shared data), patient.ts, doctor.ts, admin.ts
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
- Light and dark: one saved choice (`medivault-theme`, `utils/theme.ts`) for the sign-in screens and all three
  dashboards. Change it with the button on the sign-in screens or in Settings. Every color is a CSS variable with a
  light and a dark value, in `styles/patient/global.css` (dashboards) and `styles/auth/tokens.css` (sign-in screens),
  so new styles should use those variables. The dark theme's own gradients, buttons and pictures are in
  `styles/dark.css` and `assets/dark/`. Printed reports are always light.

## Connecting a backend

Everything the UI needs goes through the `AuthService` interface in `src/services/auth/authService.ts`.

1. Create a service that calls the backend and implements `AuthService`
   (`signIn`, `signOut`, `changePassword`, `registerPatient`, `registerDoctor`, `requestPasswordReset`,
   `getDoctorVerificationStatus`, `getCurrentUser`, `getRememberedEmail`).
2. Change the single export in `src/services/auth/index.ts` to use it.
3. `getCurrentUser()` is synchronous because the mock reads browser storage. A backend is asked
   asynchronously: make it async and add an `isLoading` flag to `AuthContext` so the guards wait.
4. Resolve the **role** and doctor **status** (`active` / `pending`) on the server inside `signIn`. The guards
   then send people to the right dashboard.
5. Delete `src/config/mockAuth.ts`, `mockAuthService.ts`, `mockCredentials.ts` and `mockSession.ts`.
6. Replace the bodies of the functions in `src/services/clinic/` with API calls and enforce the same rules on the
   server. Accounts are linked to their data by `profileId`.

## Shared clinic data and rules

All dashboards read and change one data set (`src/services/clinic/clinicStore.ts`, saved in `localStorage`), so a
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
- **Medical history:** entries made by the patient are never marked as verified. A doctor sees them only while the
  patient shares "My medical history", with the same rules, expiry and revoking as records. Doctors can ask for it.
- **Doctor verification** can only be changed by an administrator, and a rejection needs a reason. Approving needs all
  required documents, a license that has not expired and a complete checklist (`admin.ts`). The PMDC register is checked by
  the administrator by hand; there is no automatic lookup. Verification and
  account status are separate. Patients only find and book doctors who are verified and not suspended.
- **Suspending** an account blocks signing in and deletes nothing. Existing appointments stay.
- **Identity documents:** the CNIC number and files belong to the application. No patient page reads them. They are kept in
  the browser where the doctor registered, so use sample documents and never a real CNIC until there is a server.
- **What an administrator sees:** accounts, applications, and the time and status of appointments. Pages read
  `adminView.ts`, which leaves out records, diagnoses, prescriptions, allergies and the reason and notes of a visit.
- **Audit log:** sign-ups, verification, account changes, appointments and sharing are logged with who, what and when,
  never with the title or content of a medical record.

> **These checks run in the browser.** Anyone can open DevTools and read or change `localStorage`. They show the intended
> behaviour but do not protect real medical data. That needs a server.

The sample data has 247 patients for the first doctor and appointments that are placed around today's date.
The AI Assistant gives prepared answers (`src/data/doctorAssistant.ts`).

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
  `medivault-preferences` (one per patient), `medivault-credentials`, `medivault-theme`, `medivault-doctor-state`
  and `medivault-admin-state`. Older saved data
  (`medivault-state`) is moved over once. Logging out does not clear them.
