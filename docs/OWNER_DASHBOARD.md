# Owner Dashboard — Stage 2 (v1.5.0)

How to sign in, manage roles, change the website, and edit pages — all
from the dashboard, without editing source code. This document is the
Stage 2 walkthrough the owner asked for. It covers only Stage 2; the
full manual is `ADMIN_MANUAL.md`.

## Admin URL

- Dashboard: `/admin` (for example `http://localhost:3000/admin`)
- Sign-in: `/admin/login`
- First-installation setup: `/admin/setup`
- Website settings: `/admin/settings`
- Pages: `/admin/pages`
- Users & roles: `/admin/users` (Owner only)

## First sign-in — creating the first Owner account

There are **no default credentials**. The first account is created by
first-installation setup, and only once:

1. Start the app (`npm run dev`, then open `http://localhost:3000`).
2. Open `/admin/setup`.
3. Enter an email and a strong password (minimum 12 characters) and
   submit. This creates the ONE Owner account. The setup page refuses to
   run again once any user exists — if it says setup is already done,
   the Owner already exists; use `/admin/login`.
4. You are signed straight in and taken to `/admin`.
5. Sign in later at `/admin/login` with the same email and password.
   If the Owner enrolled TOTP MFA, enter the 6-digit code from the
   authenticator app as well (the TOTP field on the sign-in form).
6. If you are locked out after 5 failed sign-ins, wait 15 minutes and
   try again with the correct password. There is no self-service unlock;
   an Owner must clear the lock in the database.

Sign-in is Auth.js (next-auth v5) with a Credentials provider. Passwords
are verified with bcryptjs against the existing password hashes, so
accounts created before Stage 2 keep working with the same password.
Sessions last 12 hours. The app needs `AUTH_SECRET` in `.env`
(generate with `openssl rand -hex 32`); sign-in will not work without it.

## Roles

| Role | What it can do |
| --- | --- |
| **Owner** | Everything: settings, users and roles, pages, courses, files, backups, published-version restore. |
| **Editor** | Create, edit, preview and publish content (pages, courses, judgments, procedures, templates). Cannot change settings or roles, and cannot restore a published version. |
| **Legal Editor** | Narrower content editing (lessons, drafting, judgments) — same as before Stage 2. |
| **Instructor** | Course content work, as before Stage 2. |
| **Learner** | Reads published content only. **A Learner cannot open the dashboard at all** — signing in as a Learner and visiting `/admin` redirects to the public home page, and every admin API route rejects a Learner server-side (not just by hiding buttons). |

Only the Owner can assign roles, in `/admin/users` (or
`POST /api/users/[id]/role`). The Owner cannot change their own role,
and cannot demote the last Owner. Old role names still work in stored
data: SUPER_ADMIN = Owner, CONTENT_ADMIN = Editor, STUDENT = Learner.

## Walkthrough — changing the homepage

1. Sign in as the Owner and open `/admin/settings`.
2. In **Website settings**, change **Homepage title** and **Homepage
   text** (and, if you like, Site name, Logo URL, Primary colour and
   Accent colour — colours must be `#RRGGBB` hex values).
3. Click **Save website settings**. The values are saved to the database.
4. Open the public home page (`/`) and **refresh**. The new homepage
   title and text are shown, because the public site reads the settings
   from the database on every request — the change is not client-only
   state, so a refresh keeps it.
5. To change what the home page shows in detail, edit the Home page
   itself in `/admin/pages` (draft first, then Publish).

Navigation is edited in `/admin/menus`; the public header uses the
saved navigation on every load.

## Pages — draft, preview, publish, restore

- **Create/edit:** `/admin/pages` — Owners and Editors create pages
  from the templates and edit blocks in the page builder. Saving edits
  the **draft only**; the live page is untouched until Publish.
- **Preview a draft before publishing:** in the page builder, the draft
  is what you see and edit; the public site only ever shows the Live
  snapshot. Use the student/course preview where offered, and check the
  page's Live / Unpublished-edits badges before publishing.
- **Publish:** the builder's Publish button, or
  `PATCH /api/pages/[id]` with `{ "publish": true }`.
- **Restore an earlier published version (Owner only):** in
  `/admin/pages`, under **Earlier versions**, each revision has a
  **Restore as published** button (Owner only). It snapshots the
  current live version first — so the restore is itself undoable —
  then promotes that revision straight to the live published snapshot.
  The older draft restore (`POST /api/revisions/[id]/restore`) still
  restores to draft, not live.

## What Stage 2 changed, in one paragraph

Sign-in moved from hand-rolled session tokens to the maintained Auth.js
library (next-auth v5, JWT sessions); the legacy `Session` table is kept
in the database but no longer written to. Roles were renamed to Owner /
Editor / Learner (old values migrated in place by
`prisma/migrations/20261126000000_stage_2/`). Website settings (name,
logo, colours, homepage title/text) are now database fields editable in
Settings and applied to the public site on load. Everything else —
courses, judgments, procedures, drafting, files, menus, revisions,
trash, import/export, backups, scheduled publishing — is unchanged.
