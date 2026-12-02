# Tiptap — installation record

## Version and licence

- **Tiptap 3.30.3**
- **Licence:** MIT — Copyright (c) 2025 Tiptap GmbH

## Source

The owner's uploaded copy of the Tiptap monorepo:

- File: `workspace/user/files/tiptap-main.zip` (4,920,782 bytes)
- Commit: `8761052823e614c62a789b5fd40321c816e95b7e`

The zip was used only as a reference copy to confirm the version, licence and
package names. It is the owner's file and has not been altered.

## How it was installed

Tiptap was installed as ordinary npm dependencies in the Academy's
`package.json` — the official install set:

- `@tiptap/react` `^3.30.3`
- `@tiptap/pm` `^3.30.3`
- `@tiptap/starter-kit` `^3.30.3`

The Academy uses React 19 and Next.js 15, which Tiptap 3.x supports.
No monorepo source was vendored into the project; the npm packages are the
supported way to consume Tiptap.

## What is still pending

`npm install` has **not** been run successfully. npm does not work in this
environment (registry `ECONNRESET`), so:

- no `package-lock.json` was created or updated here;
- no `node_modules` was installed here;
- nothing was faked — no lockfile entries or installed files were invented.

The owner must run `npm install` on their own machine (where npm works) to
install the packages and generate the lockfile before Tiptap can be used.

## What was deliberately NOT done

- **No monorepo files were copied into the Academy source.** The zip holds
  3,302 files of demos, docs, tests and changesets that do not belong in
  this project.
- **No editor UI, component, or page was changed.** No file other than
  `package.json` (dependency entries) and this record was touched.
- **Tiptap is not yet wired into any editor.** No rich-text editor has been
  built or replaced. Wiring Tiptap into an editor is a separate decision
  for the owner.

## Branch status

The local source now differs from the pushed GitHub branch
`stage-2-audit-fixes` (commit `6ed0e9af`) because of the `package.json`
dependency entries and this file. Nothing has been pushed; a future push
needs the owner's approval.
