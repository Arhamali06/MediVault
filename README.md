# MediVault

**AI-Powered Medical Records and Healthcare Coordination Platform.** Final Year Project, Department of Computer Science,
University of Gujrat (BSCS 2022-2026), by Arham Ali and Mirza Abubakar.

Patients keep their medical records in one place, book doctors and decide who may read what. Doctors manage their
appointments and read only what a patient shared. An administrator checks doctors before patients can find them.

> **This repository is the 30% milestone: the complete front end.** There is no server, no database and no AI service.
> All data is sample data or what you type in, and it stays in your browser. The back end is the
> [next phase](#next-phase).

## Contents

[Quick start](#quick-start) · [Users and demo accounts](#users-and-demo-accounts) ·
[What every feature does](#what-every-feature-does) · [Requirements status](#requirements-status-30) ·
[Demo in five minutes](#demo-in-five-minutes) · [Known limits](#known-limits) · [Next phase](#next-phase) ·
[For developers](#how-authentication-works)

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173  ->  opens on the Login screen
npm run build      # type-check (tsc) + production build into dist/
npm run preview    # serve the production build locally
```

Use a current Node LTS (Vite 8 needs Node 20.19+ / 22.12+).
Built with React 19, TypeScript, Vite, React Router and plain CSS. Icons and charts are our own SVG, without a library.

## Users and demo accounts

There are **three kinds of users**, each with their own dashboard, and **five demo accounts**:

| Role | Can do | Gets an account by |
| --- | --- | --- |
| Patient | Keep records, book doctors, share and revoke access | Sign Up (works at once) |
| Doctor | Answer requests, treat own patients, read shared records | Sign Up with documents, then approval by the Admin |
| Admin | Verify doctors, manage accounts, watch the platform | Created by us; there is no admin sign-up |

| Role    | Email                   | Password      | Opens      |
| ------- | ----------------------- | ------------- | ---------- |
| Patient | `patient@medivault.com` | `Patient@123` | `/patient` |
| Patient | `patient2@medivault.com` | `Patient@123` | `/patient` |
| Doctor  | `doctor@medivault.com`  | `Doctor@123`  | `/doctor`  |
| Doctor  | `doctor2@medivault.com` | `Doctor@123`  | `/doctor`  |
| Admin   | `admin@medivault.com`   | `Admin@123`   | `/admin`   |


Everyone uses the same Login screen. The second patient and doctor exist to show that people only see their own data.
The email is case-insensitive. The accounts are defined in one place: [`src/config/mockAuth.ts`](src/config/mockAuth.ts).

The sample clinic has about 250 patients, 247 of them patients of the first doctor, with appointments placed around today's date.

## What every feature does

### Sign-in and sign-up

| Feature | What it does |
| --- | --- |
| Login | Checks email and password and opens the dashboard of that role. "Remember me" keeps the session. |
| Patient sign-up | Three steps with checks on every field. The account starts empty. |
| Doctor sign-up | Four steps, including CNIC, PMDC number and documents. The account waits for approval. |
| Approval status | A doctor can see if the application is waiting, sent back, rejected (with the reason) or approved. |
| Forgot password | Checks the email and says honestly that no email can be sent yet. |

### Patient (8 pages)

| Page | What it does |
| --- | --- |
| Overview | Next appointment, the coming week, number cards, health summary, recent records, quick actions. |
| My Medical Records | Upload PDF, JPG or PNG (up to 10 MB) with title, type and date. Search, filter, sort, preview, edit, download, delete. |
| Medical History | A timeline of records and visits, plus diagnoses, allergies and medications the patient enters. |
| Find Doctors | Search verified doctors by name or specialization, see their profile and free days, save favourites. |
| Appointments | Request a free time slot with a reason, follow the status, cancel. |
| Shared Records | Share chosen records with a doctor (view only, or view and download) until a date. Revoke any time. Answer or decline a doctor's request. |
| AI Medical Assistant | The chat screen. It answers that no AI service is connected; no medical answers are given. |
| Settings | Profile, emergency contact, password, light or dark theme, notifications, export and clear data. |

### Doctor (6 pages)

| Page | What it does |
| --- | --- |
| Overview | Today's schedule, next patient, new requests, activity and statistics. |
| Appointments | Accept, reject, reschedule, complete or cancel visits, mark a no-show, book a visit for an own patient. Weekly working hours, days off and vacation. |
| My Patients | Everyone whose appointment this doctor accepted, with visits and the doctor's own notes. |
| Patient Records | Only what a patient shared. The doctor can ask for a type of record and must give a reason. |
| AI Assistant | Prepared answers to common questions, and the Report Summarizer, which shows a *sample* summary of shared reports. |
| Settings | Professional profile and photo, password, theme, notifications, export. |

### Administrator (9 pages)

| Page | What it does |
| --- | --- |
| Overview | Numbers, growth chart, waiting applications, latest activity. |
| User Management | All patients and doctors: search, filter, edit contact details, suspend or reactivate one or many, export. |
| Doctor Management | Compare the documents with the application, use the checklist, then approve, reject with a reason or ask for documents again. |
| Patient Management | Patient accounts, without any medical data. |
| Appointments | Time, people and status of every appointment. The reason stays private. |
| System Activity | Audit log: who did what and when. Search, filter, export. |
| Notifications | New applications, new users and security events. |
| Reports & Analytics | Charts and four reports for a chosen period, as CSV or PDF (print). |
| Settings | Profile, password, theme, alerts, automatic sign-out. |

On every screen: light and dark theme, a phone layout with a bottom bar, search, notifications and keyboard use.

## Requirements status (30%)

The numbers are those of our 30% document. "Works" means that the feature can be used in the browser from start to end.
It does **not** mean that a server does it already.

| Requirements | Subject | Status |
| --- | --- | --- |
| FR-01 to FR-03 | Patient registration, login, logout | Works |
| FR-04 to FR-06 | Doctor registration, *Pending* state, login only after approval | Works |
| FR-07 | Separate admin login page | Changed: the admin uses the shared login |
| FR-08 | No admin sign-up | Works |
| FR-09 to FR-12 | Profiles, settings, a dashboard per role | Works |
| FR-13 to FR-17 | Upload, view, organise and check records, medical history | Works |
| FR-18, FR-19 | Find doctors, only verified ones are listed | Works |
| FR-20 to FR-24 | Request, accept, reject, cancel and complete appointments | Works |
| FR-25 to FR-28 | Share, revoke, doctor sees only what is shared | Works |
| FR-29 to FR-35 | Doctor verification, account management, monitoring, statistics | Works |
| FR-36 | Role-based access | Works in the browser; needs the server to be real protection |
| FR-37, FR-40, FR-41, FR-44 | AI screens, notices, only shared reports | Works |
| FR-38, FR-39, FR-42, FR-43 | Real AI answers and summaries | Next phase (needs an AI service) |

**39 of 44** functional requirements can be used in this front end, 4 need the AI service, and FR-07 was changed on purpose.

## Demo in five minutes

Use one browser, because the data lives there.

1. Sign in as the **patient**, open *Find Doctors*, and request an appointment with Dr. Ahmed Khan.
2. Sign in as the **doctor** (`doctor@medivault.com`) and accept it under *Appointments*.
3. Under *Patient Records*, choose the patient and ask for a type of record.
4. Sign in as the **patient** again, and share a record under *Shared Records > Requests*. The doctor can now open it. Revoke it, and it is gone.
5. Register a **new doctor** with sample files. Sign in as the **admin**, check the documents and approve. The new doctor can now sign in, and patients can find them.

## Known limits

- **No real protection yet.** All rules are checked in the browser. Anyone who opens the developer tools can read or change
  the data, so use sample data only: no real CNIC, reports or passwords.
- **One browser, one clinic.** Accounts and records do not reach another computer.
- **No email is sent,** so an address is not verified and a password cannot be reset.
- **No AI.** Assistant answers are prepared texts, and summaries are labelled samples. Files are not read.
- The PMDC number is checked by the administrator by hand, on the PMDC website.
- Accounts cannot be deleted yet. The Terms and the Privacy Policy are placeholder texts.
- A verified doctor can change their specialization without a new check. The server should ask for approval.
- There are no automated tests in the project yet.

## Next phase

As planned in our document, in a new repository:

1. **Back end:** Node.js and Express REST API, PostgreSQL with Prisma.
2. **Security:** bcrypt passwords, JWT sessions and role checks on the server, with the same rules as in `src/services/clinic/`.
3. **Files:** upload with Multer into protected storage.
4. **AI:** a Python FastAPI service with an LLM and retrieval (RAG) for the assistant and the report summarizer.

Where to connect it is described in [Connecting a backend](#connecting-a-backend).

---

The rest of this file is for developers.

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
                       AdminStore.tsx (admin view), *Persistence.ts (read and check saved data)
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
    sidebar, look, phone, modern, dark        the shared look of all dashboards; App.tsx sets their order
  types/               auth.ts, clinic.ts (shared data), patient.ts, doctor.ts, admin.ts
  utils/               storage, classNames, passwordStrength, validation/
```

## Keeping the two designs from clashing

- The dashboard's element-level rules (`*`, `body`, `button`, `a`, `:focus-visible`, reduced-motion) are scoped to `body.mv-patient` with `:where()` (zero specificity, so cascade weights are
  unchanged). Every dashboard layout adds that class while mounted and removes it on unmount. Its Dropdown portals into
  `<body>`, which is why the scope is the body rather than `.app`.
- The auth reset is scoped to `.auth` the same way.
- The auth versions of `.btn`, `.card` and `.logo` are called `.mv-btn`, `.mv-card` and `.mv-logo`.
- Light and dark: one saved choice (`medivault-theme`, `utils/theme.ts`) for the sign-in screens and all three
  dashboards. Change it with the button on the sign-in screens or in Settings. Every color is a CSS variable with a
  light and a dark value, in `styles/patient/global.css` (dashboards) and `styles/auth/tokens.css` (sign-in screens),
  so new styles should use those variables. The dark theme's own gradients, buttons and pictures are in
  `styles/dark.css` and `assets/dark/`. Printed reports are always light.

## Connecting a backend

Everything the sign-in screens need goes through the `AuthService` interface in `src/services/auth/authService.ts`.

1. Create a service that calls the backend and implements `AuthService`
   (`signIn`, `signOut`, `changePassword`, `registerPatient`, `registerDoctor`, `requestPasswordReset`,
   `getDoctorVerificationStatus`, `getDoctorCorrection`, `submitDoctorCorrection`, `getCurrentUser`, `getRememberedEmail`).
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
  (*Confirmed*) or reject it. A slot can be taken once, a patient can have one active appointment per doctor per day, and nobody can
  be in two places at the same time. A visit can be completed from its own day on, not before.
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

## Notes

- `npm run build` runs `tsc --noEmit` first, so type errors fail the build.
- Three auth icons (`lock`, `medical-cross`, `pill`) are provided but not referenced by any screen yet.
- The clinic data is in `localStorage` (`medivault-clinic`) and uploaded
  files in IndexedDB (`medivault-files`, see `src/utils/fileStore.ts`); settings and chat use
  `medivault-preferences` (one per patient), `medivault-credentials`, `medivault-theme`, `medivault-doctor-state`
  and `medivault-admin-state`. Older saved data
  (`medivault-state`) is moved over once. Logging out does not clear them.
