# AUCE Attendance Portal — Master Build Prompt
> Hand this entire document to your AI coding agent (Cursor, v0, Bolt, Replit Agent, etc.)
> Do not modify unless instructed. Every decision is final and grounded in the actual college structure.

---

## 1. PROJECT OVERVIEW

Build a full-stack web application called **AUCE Attendance Portal** for the Department of Computer Science and Systems Engineering, Andhra University College of Engineering (AUCE), Visakhapatnam.

The portal allows students to view their attendance, Class Representatives (CRs) to mark and manage attendance, and admins to manage users and view reports. The system must be production-ready, secure, and deployable on Vercel.

---

## 2. TECH STACK — NON-NEGOTIABLE

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router) |
| Styling | Tailwind CSS |
| Backend | Next.js API Routes (serverless) |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth (custom college ID login) |
| File Export | `xlsx` (npm) for Excel, `jspdf` + `jspdf-autotable` for PDF |
| Email | Resend (free tier) for notifications |
| Hosting | Vercel (free tier) |
| Push Notifications | Web Push API + `web-push` npm package |

---

## 3. DESIGN SYSTEM — NON-NEGOTIABLE

- **Theme:** Light monochrome — whites, grays, black only. No color accents except semantic red for below-75% alerts and green for confirmed/safe states.
- **Style:** Glassmorphism cards — `backdrop-filter: blur`, semi-transparent backgrounds, subtle borders.
- **Font:** Inter (Google Fonts)
- **Animations:** Framer Motion — page transitions (fadeSlide), card popIn, circle counter animation on load.
- **Responsive:** Mobile-first. Must work on mobile browsers (students use phones).
- **No dark mode** for MVP.
- **College branding:** "Andhra University College of Engineering" wordmark in header/login. Use text-based logo placeholder `AUCE` in a circle until logo asset is provided.

---

## 4. AUTHENTICATION

### Login Logic
- Single login page for all roles.
- Input: 12-digit numeric college ID (e.g. `324506403021`).
- No password. College ID is the sole authentication key.
- On submit, query Supabase `profiles` table for the ID. Read the `role` field.
- Route based on role:
  - `student` → Student Dashboard `/dashboard`
  - `cr` → CR Dashboard `/cr`
  - `faculty_admin` → Admin Panel `/admin` (read-only + export only)
  - `super_admin` → Admin Panel `/admin` (full access)
- Show role detection hint below input field as user types (once 12 digits entered).
- Logout button present on all authenticated pages. Clears Supabase session, returns to `/`.

### Security Rules
- All API routes must verify Supabase session server-side using `SUPABASE_SERVICE_ROLE_KEY`.
- Row Level Security (RLS) enabled on ALL Supabase tables.
- Students can only read their own attendance rows.
- CRs can only write attendance for their assigned section and batch.
- Faculty admin has zero write access via API — all mutation endpoints must return 403 for `faculty_admin` role.
- Super admin has full access.

---

## 5. DATABASE SCHEMA

Create the following tables in Supabase. Enable RLS on all tables.

### `profiles`
```sql
id uuid PRIMARY KEY references auth.users(id),
college_id varchar(12) UNIQUE NOT NULL,
name text NOT NULL,
email text,
role text NOT NULL CHECK (role IN ('student','cr','faculty_admin','super_admin')),
section text,
batch char(1),
created_at timestamptz DEFAULT now()
```

### `subjects`
```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
code text NOT NULL,
name text NOT NULL,
short_name text NOT NULL,
type text NOT NULL CHECK (type IN ('theory','lab')),
section text NOT NULL,
classes_per_week int NOT NULL,
created_at timestamptz DEFAULT now()
```

### `sessions`
```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
subject_id uuid REFERENCES subjects(id),
section text NOT NULL,
batch text,
date date NOT NULL,
slot text,
session_type text NOT NULL CHECK (session_type IN ('regular','extra','remedial')),
is_locked boolean DEFAULT false,
locked_by uuid REFERENCES profiles(id),
locked_at timestamptz,
created_at timestamptz DEFAULT now(),
created_by uuid REFERENCES profiles(id)
```

### `attendance`
```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
session_id uuid REFERENCES sessions(id),
student_id uuid REFERENCES profiles(id),
status text NOT NULL CHECK (status IN ('present','absent')),
marked_by uuid REFERENCES profiles(id),
marked_at timestamptz DEFAULT now()
```

### `attendance_edits`
```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
attendance_id uuid REFERENCES attendance(id),
previous_status text NOT NULL,
new_status text NOT NULL,
reason text NOT NULL,
edited_by uuid REFERENCES profiles(id),
edited_at timestamptz DEFAULT now()
```

### `notifications`
```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
student_id uuid REFERENCES profiles(id),
type text NOT NULL,
message text NOT NULL,
is_read boolean DEFAULT false,
created_at timestamptz DEFAULT now()
```

### `push_subscriptions`
```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
student_id uuid REFERENCES profiles(id),
subscription jsonb NOT NULL,
created_at timestamptz DEFAULT now()
```

---

## 6. SUBJECTS PER SECTION

All 10 sections (CSE-1 through CSE-10) share the same subject codes and names. Faculty names differ per section but are NOT stored in the system for MVP.

### Theory Subjects (2 classes/week each)
| Code | Full Name | Short Name |
|---|---|---|
| CS2201 | Microprocessors | MP |
| CS2202 | Design and Analysis of Algorithms | DAA |
| CS2203 | Database Management Systems | DBMS |
| CS2204 | Formal Languages and Automata Theory | FLAT |
| CS2205 | Managerial Economics | ME |

### Lab Subjects (1 session/week each)
| Code | Full Name | Short Name |
|---|---|---|
| CS2206 | Algorithms Lab through C++ | ALC Lab |
| CS2207 | Database Management Systems Lab | DBMS Lab |
| CS2208 | Web Technologies Lab | WT Lab |

**STRICTLY EXCLUDED — do not create subjects, sessions, or attendance records for these:**
- PEHV (CS2209)
- NCC/NSS (CS2210)

**Lab batch rule:** Labs are attended by one batch (40 students) at a time. `sessions.batch` = 'A' or 'B' for all lab sessions. Theory sessions have `batch = null` (all 80 students attend).

---

## 7. ATTENDANCE CALCULATION

```
Subject Attendance % = (sessions attended / sessions held for that subject) × 100
Overall Attendance % = (total sessions attended across ALL subjects) / (total sessions held across ALL subjects) × 100
```

Rules:
- "Sessions held" = only sessions that have `is_locked = true`.
- A session created but never locked does NOT count toward the denominator.
- Extra and remedial sessions added by CR count equally.
- Labs and theory are weighted equally (no special weighting).
- 75% is the mandatory threshold.

Per-subject calculations to display:
- **Classes needed to reach 75%:** `Math.ceil((0.75 * total_held - attended) / (1 - 0.75))` — show 0 if already ≥75%.
- **Classes can miss safely:** `Math.floor((attended - 0.75 * total_held) / 0.75)` — show 0 if already <75%.

All percentages must be computed dynamically from live database records. Never store or cache a percentage value.

---

## 8. PAGES AND FEATURES

### 8.1 Login Page (`/`)
- Full-page background: white base with very subtle gray grid texture and soft radial gradient.
- Centered glassmorphism card with `backdrop-filter: blur(16px)`, white/5 background, thin border.
- `AUCE` text in a circle at top.
- Title: "Andhra University" | Subtitle: "College of Engineering · Attendance Portal"
- Single input: 12-digit college ID (numeric only, `inputmode="numeric"`, maxlength=12, monospace font).
- Role hint text (muted, small) appears below input once exactly 12 digits are entered.
- "Sign In" button — filled black, white text.
- Framer Motion: card fades and scales in on mount (`initial: opacity 0, scale 0.95` → `animate: opacity 1, scale 1`).
- On login error (ID not found in DB): card shake animation, error message "ID not recognised. Please check and try again."

### 8.2 Student Dashboard (`/dashboard`)

**Top bar:**
- Left: "Hello..! [Student Name]" (20px, weight 500) with section name below in muted 12px.
- Right: section badge pill + Logout button.

**Alert Banner (conditional):**
- Appears below top bar only if overall attendance < 75%.
- Red-tinted glassmorphism strip with warning dot icon.
- Message: "Your overall attendance is X% — below the required 75%. You risk detention."
- Framer Motion: slides down from top on mount.

**Main layout (two-column on desktop, stacked on mobile):**

Left column — Circular Progress:
- SVG circle, animated stroke on mount (0 → actual % over 1 second).
- Center: percentage (28px, weight 500), "overall"/"subject name" label (11px muted), "attended/total" count.
- Label below circle: "overall attendance" or "[Subject] attendance".
- When subject selected: detail card animates in below label (Framer Motion popIn).
  - Detail card shows: % (red if <75%, black if ≥75%), attended/total, classes needed for 75%, classes can miss safely.
  - "Back to overall" button resets circle and hides detail card with fade-out.

Right column — Subject List:
- "THEORY" section header → 5 theory subjects.
- "LABS" section header → 3 lab subjects.
- Each item: short name (weight 500), code (muted 10px), hover shows tooltip (CSS positioned, not fixed) showing "ShortName · XX% · attended/total".
- Click: circle animates to subject %, detail card appears. Active item gets stronger border.

### 8.3 CR Dashboard (`/cr`)

**Top bar:** Same structure as student. Badge shows "CR" instead of section.

**Mark Attendance section:**
- 2-column grid of subject cards.
- Theory cards: subject name, code, "80 students".
- Lab cards: subject name, code, "Batch A · 40 students" or "Batch B · 40 students" based on CR's batch.
- Click → navigate to `/cr/attendance/[sessionId]`. If no session exists for today, create one automatically on click, then navigate.
- If today's session for a theory subject is already locked: card shows "Locked" badge with locking CR's name. Card is not clickable.

**Manage section:**
- "Export Report" card → navigate to `/cr/export`.
- "Add / Remove Class" card → opens inline modal.

**Add/Remove Class Modal:**
- Add class: select subject dropdown, date picker (default today), session type (regular/extra/remedial) → Confirm → creates session record → immediately navigates to attendance-taking for that session.
- Remove class: shows list of unlocked future/recent sessions → select → confirm with reason → deletes session record.
- Modal uses glassmorphism overlay. Framer Motion fade-in.

**Quick actions row:** "+ Add extra class today" and "− Remove cancelled class" text buttons at bottom.

### 8.4 Attendance Taking Page (`/cr/attendance/[sessionId]`)

**Header:**
- Back button → CR Dashboard.
- Subject name + code, section, date (formatted: "Fri, 20 Mar 2026"), student count.
- Lock status badge: green "Unlocked" or gray "Locked by [name]".

**Roll call table:**
- Columns: Roll No (monospace, muted) | Name | P / A toggle.
- P/A toggle: two adjacent buttons. P = green fill when selected, A = red fill when selected. Default = neither selected (neutral gray).
- Students sorted by roll number ascending.
- Theory sessions: all 80 students from that section.
- Lab sessions: only 40 students from the CR's batch.
- "Mark All Present" button above table — fills all P buttons.

**Submit:**
- "Submit Attendance" primary button at bottom.
- Validation before submit: if any student has neither P nor A selected, show inline error count ("3 students not marked").
- On submit: atomic Supabase RPC call to lock session and insert all attendance rows simultaneously.
- Race condition handling: if another CR submits the same theory session first, return a conflict error → show "Already submitted by [CR name]. View attendance?" with read-only view option.
- On success: green confirmation banner. "Back to Dashboard" button.

**Edit post-lock:**
- "Edit Attendance" button visible on locked sessions (CR only).
- Opens modal: lists current attendance, each student's status is editable.
- Reason field (required, min 10 chars) at bottom of modal — one reason covers the entire edit batch.
- On confirm: update `attendance` records, insert into `attendance_edits`, re-lock session.

### 8.5 CR Export Page (`/cr/export`)

**Filters:**
- Scope: Full Semester | January | February | March (toggle chips, single select).
- Subject: All Subjects | MP | DAA | DBMS | FLAT | ME | ALC Lab | DBMS Lab | WT Lab (toggle chips, single select).
- Report type: Standard | With Audit Reasons (toggle chips, single select).

**Preview table:**
- Columns: Roll No | Name | Attended | % (or per-subject columns if specific subject selected).
- Rows below 75% highlighted with light red background and red % text + ⚠ symbol.
- Shows first 10 rows in preview, with "X more rows" note.

**Export buttons:**
- "Export as PDF" and "Export as Excel" side-by-side.
- Both trigger API routes that generate the file server-side and return it as a download.

### 8.6 Admin Panel (`/admin`)

**Faculty Admin sees:** Stats row, Section Reports, Export. No upload or CR assignment.
**Super Admin sees:** Everything.

**Stats row:** 4 metric cards — Active Sections, Total Students, CRs Assigned, Subjects Tracked.

**Upload Student Roster (Super Admin only):**
- Drag-and-drop zone accepting `.csv` and `.xlsx`.
- Expected columns: `student_id`, `name`, `email`, `section`, `batch`.
- On drop: parse client-side with `xlsx` npm, show preview of first 5 rows + total count + validation errors (missing fields, invalid section, duplicate IDs flagged in red).
- Confirm button → POST to `/api/students/upload` → upsert into `profiles` (existing IDs update, new IDs insert, role = 'student').
- Result: "X students added, Y students updated, Z errors skipped."

**CR Assignment (Super Admin only):**
- Section dropdown (CSE-1 to CSE-10).
- Student list for selected section.
- Each row: name, college ID, role badge.
- "Assign as CR" → Batch selector modal → confirm → update `profiles.role = 'cr'` and `profiles.batch`.
- "Remove CR" button to revert to student.
- Max 2 CRs per section enforced by API — return error if attempting third assignment.

**Section Reports (both roles):**
- Grid of section cards: section name, average overall %, count below 75% (red if >0).
- Click card → modal/drawer with full student table: roll no, name, per-subject %, overall %, status badge (safe/at-risk).
- Rows below 75% highlighted red.

**Admin Export:**
- Same as CR export but with additional "Section" filter chip row.
- Super admin can export any/all sections. Faculty admin can export any section (read-only is export-permitted).

---

## 9. EXPORT IMPLEMENTATION

### Excel (server-side, `/api/export/excel`)
- Use `xlsx` npm package.
- Sheet 1 "Attendance": Roll No | Name | [per-subject columns] | Overall %
- Rows with overall % < 75: apply cell fill `{ fgColor: { rgb: 'FFE5E5' } }` to entire row.
- If "With Audit Reasons" selected: Sheet 2 "Edit Log": Date | Subject | Student Name | Previous | New | Reason | Edited By.
- File name: `AUCE_[Section]_Attendance_[DateRange].xlsx`

### PDF (server-side, `/api/export/pdf`)
- Use `jspdf` + `jspdf-autotable`.
- Page header: "AUCE — Attendance Report" | Section | Date range | "Generated: [date]"
- Table: same columns. Rows below 75%: red text color for % column + "⚠" prefix.
- Page footer: "Andhra University College of Engineering · Attendance Portal"
- File name: `AUCE_[Section]_Attendance_[DateRange].pdf`

---

## 10. NOTIFICATIONS

### Trigger
After every session lock, recalculate overall attendance for each student in the session.
If any student's overall % drops below 75% (or was already below and drops further):

1. Insert into `notifications` table.
2. If student has a push subscription in `push_subscriptions`: send Web Push notification.
3. Send email via Resend API to `profiles.email` (the email from the uploaded CSV).

### Email Template
```
Subject: Attendance Alert — AUCE Portal

Hi [Name],

Your overall attendance has dropped to [X]%.
The minimum required attendance is 75%.

You need to attend [N] more classes to reach the safe zone.

Log in to view subject-wise details:
https://auce-attendance.vercel.app

— AUCE Attendance Portal
Andhra University College of Engineering
```

### Push Notification
- Title: "Attendance Alert — AUCE"
- Body: "Your attendance is now [X]%. Attend [N] more classes to stay safe."
- On first student login: show browser permission prompt (after login animation, 2 second delay).
- Store subscription object in `push_subscriptions` table on grant.

---

## 11. FILE STRUCTURE

```
/app
  /page.tsx                      (Login)
  /dashboard/page.tsx            (Student Dashboard)
  /cr/page.tsx                   (CR Dashboard)
  /cr/attendance/[id]/page.tsx   (Attendance Taking)
  /cr/export/page.tsx            (CR Export)
  /admin/page.tsx                (Admin Panel)
  /api
    /auth/login/route.ts
    /attendance/mark/route.ts
    /attendance/edit/route.ts
    /sessions/create/route.ts
    /sessions/delete/route.ts
    /students/upload/route.ts
    /students/assign-cr/route.ts
    /export/pdf/route.ts
    /export/excel/route.ts
    /notifications/push/route.ts
    /notifications/email/route.ts
/components
  /ui
    CircleProgress.tsx
    SubjectCard.tsx
    AttendanceToggle.tsx
    GlassCard.tsx
    AlertBanner.tsx
    ExportPanel.tsx
    UploadZone.tsx
    RoleGuard.tsx
/lib
  /supabase.ts
  /attendance.ts
  /export.ts
  /notifications.ts
/types
  /index.ts
```

---

## 12. ROLE GUARD

Every protected page must use a `RoleGuard` server component that:
- Reads Supabase session from server-side cookies.
- If no session → redirect to `/`.
- If role mismatch → redirect to correct page:
  - Student on `/cr` or `/admin` → redirect to `/dashboard`.
  - CR on `/admin` → redirect to `/cr`.
  - Faculty admin attempting any write API → 403 with message "Read-only access".

---

## 13. ENVIRONMENT VARIABLES

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RESEND_API_KEY=
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_EMAIL=mailto:admin@andhrauniversity.edu.in
```

---

## 14. SUPABASE SETUP SEQUENCE

Execute in this exact order:
1. Create Supabase project: `auce-attendance`.
2. Run all SQL from Section 5.
3. Enable RLS on all tables.
4. Create RLS policies:
   - `profiles`: authenticated users read own row only. `super_admin` reads all.
   - `attendance`: students read own rows. CRs insert/update for their section. Admin roles read all.
   - `sessions`: authenticated users read all. CRs insert for their section.
   - `attendance_edits`: CRs insert. Admin roles read all.
5. Create Supabase RPC function `lock_session_atomic(session_id, cr_id, attendance_records[])` that locks the session and inserts all attendance rows in a single transaction. Return error if session already locked.
6. Insert super admin record manually into `profiles` with `role = 'super_admin'`.
7. Generate VAPID keys: `npx web-push generate-vapid-keys` → copy to `.env.local`.
8. Seed test data from Section 17.

---

## 15. DEPLOYMENT CHECKLIST

1. `git init` + push to GitHub private repo.
2. Go to vercel.com → New Project → import the GitHub repo.
3. Add all env vars from Section 13 to Vercel project settings.
4. Deploy. Vercel auto-detects Next.js.
5. After deploy: go to Supabase → Auth → URL Configuration → add `https://auce-attendance.vercel.app` to allowed redirect URLs.
6. Test login with seed data (Section 17) before sharing with faculty.

---

## 16. HARD RULES FOR THE AGENT — READ BEFORE WRITING ANY CODE

1. Never use `any` TypeScript type. All data structures must be fully typed via `/types/index.ts`.
2. Never hardcode college IDs, student names, section names, or subject names in logic. Always read from database.
3. Never expose `SUPABASE_SERVICE_ROLE_KEY` to client-side code. Only use in API routes and server components.
4. All database writes go through `/api` routes. Never write directly from client components.
5. PEHV (CS2209) and NCC/NSS (CS2210) must not appear anywhere — not in UI, seed data, subject lists, or database.
6. Attendance percentages must always be computed dynamically from live `attendance` and `sessions` tables. Never store a cached percentage column.
7. Session locking must be atomic — use the `lock_session_atomic` RPC function to prevent race conditions.
8. CSV upload must validate before inserting. Use upsert (not truncate-and-reload). Report errors per row.
9. All file exports (PDF, Excel) must be generated server-side in API routes, not in the browser.
10. All pages must be fully functional at 375px viewport width (mobile-first).
11. Framer Motion must be used for: login card mount, page transitions, circle progress animation, alert banner slide-in, subject detail card pop-in.
12. The design is light monochrome. Do not introduce any color other than black, white, grays, red (danger/alert), and green (success/safe). No blues, no purples, no brand colors.

---

## 17. SEED DATA FOR DEVELOPMENT TESTING

Insert after schema and RLS setup. Remove before production handover.

```sql
-- Super admin
INSERT INTO profiles (college_id, name, email, role) VALUES ('999999999999', 'Super Admin', 'admin@auce.ac.in', 'super_admin');

-- Faculty admin
INSERT INTO profiles (college_id, name, email, role) VALUES ('888888888888', 'HOD Faculty', 'hod@andhrauniversity.edu.in', 'faculty_admin');

-- CSE-3 Batch A students (rolls 01-10)
INSERT INTO profiles (college_id, name, email, role, section, batch) VALUES
('324506403001', 'Aditya Reddy', 'aditya@gmail.com', 'student', 'CSE-3', 'A'),
('324506403002', 'Bhavana Rao', 'bhavana@gmail.com', 'student', 'CSE-3', 'A'),
('324506403003', 'Chetan Varma', 'chetan@gmail.com', 'student', 'CSE-3', 'A'),
('324506403004', 'Divya Lakshmi', 'divya@gmail.com', 'student', 'CSE-3', 'A'),
('324506403005', 'Eswar Prasad', 'eswar@gmail.com', 'student', 'CSE-3', 'A');

-- CSE-3 Batch B students (rolls 41-45)
INSERT INTO profiles (college_id, name, email, role, section, batch) VALUES
('324506403041', 'Farhan Sheikh', 'farhan@gmail.com', 'student', 'CSE-3', 'B'),
('324506403042', 'Geetha Nair', 'geetha@gmail.com', 'student', 'CSE-3', 'B');

-- CSE-3 CRs
INSERT INTO profiles (college_id, name, email, role, section, batch) VALUES
('324506403021', 'Priya Sharma', 'priya@gmail.com', 'cr', 'CSE-3', 'A'),
('324506403058', 'Karthik Nair', 'karthik@gmail.com', 'cr', 'CSE-3', 'B');
```

---

---

## 18. SECURITY REQUIREMENTS — MANDATORY

> Act as a senior security engineer performing a full security audit and hardening of this project. Review, refactor, and enforce all of the following security domains without exception. Be exhaustive. Leave no surface unexamined.

### Project-Specific Security Notes (Read Before Applying Rules Below)

- **No email verification on signup.** Accounts are pre-created by admin CSV upload. Students authenticate via college ID only. Do NOT add an email verification gate to the login flow.
- **No passwords exist in this system.** College ID is the sole authentication credential. Supabase Auth handles session management. The college ID must be treated as a credential — never logged, never returned in API responses beyond what is necessary.
- **No CAPTCHA on login.** Replace with rate limiting only — maximum 10 login attempts per IP per 15-minute window, then temporary lockout. No progressive challenges or CAPTCHA widgets.

---

### 18.1 Input Validation and Sanitisation

Identify every place where user input enters the system — forms, APIs, file uploads, URL parameters, headers, and query strings. For each entry point:

- Enforce strict type checking, length limits, and format validation
- Sanitise all input to prevent SQL injection, command injection, XSS/script injection, and path traversal
- Reject and log any input that fails validation — never silently accept or coerce bad data
- For file uploads (CSV/Excel): validate MIME type, extension, size, and content; store uploads outside the webroot; never execute uploaded files
- Apply an allowlist approach wherever possible — reject everything that isn't explicitly permitted
- College ID input must accept only 12 numeric digits — reject anything else at both client and server level

---

### 18.2 Authorisation and Access Control (IDOR Prevention)

Review every API endpoint and database query. For every resource read, write, update, or delete operation:

- Verify the authenticated user is the owner of the resource being accessed before processing the request
- Never trust client-supplied IDs alone — always cross-reference against the authenticated session
- Eliminate all Insecure Direct Object Reference (IDOR) vulnerabilities by enforcing server-side ownership checks
- Apply the principle of least privilege — users should only access what they explicitly own or have been granted access to
- Audit all role-gated routes: student, cr, faculty_admin, super_admin — ensure checks happen server-side, not just in the UI
- CRs must only be able to mark attendance for their own assigned section and batch — enforce this in the API, not just the frontend

---

### 18.3 Abuse Prevention and Rate Limiting

Harden the application against automated abuse and brute-force attacks:

- Implement rate limiting on all sensitive endpoints: login, CSV upload, attendance submission, export generation
- Login endpoint: maximum 10 attempts per IP per 15-minute window — return 429 with generic message after limit, no details exposed
- Enforce temporary lockout after repeated login failures
- Detect and block abnormal traffic patterns (high-frequency requests from a single IP)
- Return generic error messages on rate-limited or blocked requests — never expose limit thresholds or internal logic

---

### 18.4 Secrets and Credential Protection

Scan the entire codebase, configuration files, and repository history for exposed secrets:

- Ensure no API keys, database credentials, tokens, or private keys exist in frontend code, client bundles, or version control
- Move all secrets to secure environment variables — never hardcode them
- Ensure secrets are accessed only server-side and never returned in API responses or logs
- Add a `.gitignore` rule to prevent `.env.local` from being committed
- Add a pre-commit hook using `gitleaks` or equivalent to prevent future secret commits
- `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PRIVATE_KEY`, and `RESEND_API_KEY` must never appear in any `NEXT_PUBLIC_` variable or any client-side bundle

---

### 18.5 Secure Deployment and Monitoring

Configure the application for a hardened production environment:

- Enforce HTTPS across all routes — redirect all HTTP traffic
- Set secure HTTP headers: `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`
- Configure these headers in `next.config.js` under the `headers()` function
- Restrict direct database access to internal networks only — never expose Supabase database ports publicly
- Store all production secrets in Vercel Environment Variables dashboard only
- Implement structured logging for: authentication attempts (success and failure), API errors, rate limit triggers
- Ensure logs do not contain college IDs, emails, names, or any PII beyond what is operationally necessary
- Set up Vercel deployment protection so only authenticated deploys can go live

---

### 18.6 Secure Authentication

Perform a full audit and refactor of the authentication system:

- Enforce session expiry — Supabase sessions must time out after inactivity and be fully invalidated on logout
- Ensure no authentication secrets (JWT secrets, session keys) are exposed to the frontend or included in client-side code
- JWT/session tokens must be stored in `httpOnly`, `Secure` cookies — never in `localStorage` or `sessionStorage`
- Validate session on every protected API route server-side — never trust client-side session state alone
- On logout: fully invalidate the Supabase session server-side, clear all cookies
- Apply rate limiting to the login endpoint as specified in Section 18.3
- The college ID must never appear in URL parameters, browser history, or console logs

---

### 18.7 Delivery Expectations

For each domain above:

1. Identify all existing vulnerabilities and gaps in the implementation
2. Refactor insecure code with secure implementations
3. Document every change made and why
4. Flag anything that requires infrastructure-level changes outside the codebase

Treat this as a production-grade security review. Assume the application is public-facing and actively targeted by automated bots and malicious actors.

---

*End of Master Prompt — AUCE Attendance Portal v1.0*
*Institution: Dept. of CSSE, Andhra University College of Engineering, Visakhapatnam*
*Stack: Next.js 14 + Supabase + Tailwind CSS + Framer Motion + Vercel*
*Prepared: March 2026*
