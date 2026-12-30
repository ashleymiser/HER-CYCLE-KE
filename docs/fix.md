# HerCycle Kenya: Fix List

> Everything we change is explained in [MyChanges.md](./MyChanges.md). This file tracks what is still to be resolved.

> **Guiding principle:** HerCycle is a **screening tool, not a diagnostic tool**. Code, field names, copy, and PDF wording should reflect that. Nothing should claim or imply that a user has been diagnosed with anything.

Status key: `[ ]` open, `[x]` done. Priority: **P0** blocks launch, **P1** should fix soon, **P2** cleanup.

---

## From the initial review

### 1. README out of date with the code (P1)
- [ ] Update "Status" to reflect what exists now: auth (`/auth/login`, `/auth/register`), `/patient/me`, `/assessments`, `/reports/doctor-summary`, `/gynecologists`
- [ ] Remove "signup is local only" and "backend not built" wording
- [ ] Document the backend (repo link or contract), since it is not in this repo
- [ ] Document env vars: `VITE_API_URL` (default `http://localhost:5000/api`)
- [ ] Fix the app-flow section: `/login` is missing, and `/home`, `/assessment`, `/results` are now protected
- [ ] Clarify the Supabase mention in `Results.jsx` comments: is it actually used?

### 2. Assessment payload mismatch in `Results.jsx` (P0)
Changes made are documented in [MyChanges.md, Change 1](./MyChanges.md#change-1-assessment-payload-mapping-fix-item-2).
Real answer keys are `cycleLength`, `periodsLast12`, `gone3mo`, `acne`, `excessHair`, `scalpThin`, `priorHormone`, `weightChange`, `skinPatches`, `familyHistory`, `toldPCO`, `onMedication`. The submit code reads keys that don't exist (`cycleRegularity`, `hasAcne`, `hirsutism`, `alopecia`, `metabolic`, `familyPcos`).
- [x] Decide the source of truth: backend reads `rawQuestionnaireData` only, or the frontend sends correct derived fields *(frontend now sends both; raw data stays authoritative)*
- [x] Fix `hasAcne`: currently `Boolean(answers.acne)` is `true` for `'none'` (non-empty string) *(now true only for mild/moderate/severe)*
- [x] Map `cycleRegularity` and `cycleLengthDays` from real fields, or drop them *(regularity mapped; days sent as `null` because the form only collects a bucket)*
- [x] Map `hasHirsutism` from `excessHair === 'yes'`
- [x] Map `hasAlopecia` from `scalpThin === 'yes'`
- [x] Map `hasFamilyHistoryPcos` from `familyHistory === 'yes'`
- [x] Map `hasMetabolicDisorder` from real fields (`weightChange`, `skinPatches`, `priorHormone`), once the meaning is agreed *(provisional: `weightChange` or `skinPatches` = yes; needs confirming)*
- [x] Also send the computed `tier`, `c1`, `c2`, `c3` so the server doesn't have to re-derive them differently *(sent as `riskTier`, `criteria`, `flagCount`, `onMedication`; backend must accept them)*
- [x] Confirm the backend's PDF uses the same scoring logic as `scoring.js` *(same tier on all 11,520 combinations tested; the logic is duplicated, and both copies share item 13/14 flaws)*
- [x] Confirm the backend accepts the new fields *(not rejected, but silently ignored and not stored)*
- [ ] Rename `hasMetabolicDisorder` to a screening-appropriate name (e.g. `hasMetabolicSigns`). The current name reads like a diagnosis. No longer blocked: the column is `has_metabolic_disorder` in `schema.sql`
- [ ] **NOTE:** `hasAcne` counts *mild* acne, but the C2 criterion in `scoring.js` only counts *moderate or severe*. This matches the previous scoring behaviour. It is a clinical judgement, so raise it in the item 7 review

### 3. Authentication is name + phone only (P0)
Anyone who knows a girl's name and number can log in and read her health data. Users are minors.

**Decision (Dec 2026): PIN, not SMS OTP.**

- [x] Phone + PIN login (proposed: 6 digits); reject obvious PINs such as `123456`
- [x] Store only a salted slow hash (argon2 or bcrypt), never the PIN
- [x] Lock or delay per account after repeated failures (see item 18)

**Interim handling (decided Dec 2026): starting with test data.**

- [x] Existing accounts without a PIN: show an error toast asking the user to contact us; do not let them set a PIN from the app
- [x] Forgotten PIN: same route (contact us, we send instructions)
- [ ] Add the contact detail shown in the toast (**needed**), in English and Kiswahili
- [ ] **TODO (later):** self-service recovery for real users, covering existing accounts and forgotten PINs, with identity verification so name + phone alone is not enough
- [ ] **TODO (before real users):** write the steps we follow to verify someone who contacts us, including guardian involvement for minors
- [ ] Note: the saved-profiles list currently gives one-tap login to earlier users of a shared device
- [x] Choose a scheme: SMS OTP or PIN/password *(PIN)*
- [ ] Rate-limit login attempts server-side
- [ ] Remove the `autoComplete="new-password"` hacks on non-password fields in `Login.jsx`
- [ ] Review the `hercycle_saved_profiles` suggestion list: it stores names and phone numbers in `localStorage`, which is a privacy risk on shared or family devices
- [ ] Add logout button/flow visible in the app (confirm it exists in the UI)
- [ ] Decide on parental-consent handling for under-18 users (legal and ethical review)

### 4. Token storage in `localStorage` (P1)
- Note: saved answers are already cleared on logout by `AssessmentContext`; `hercycle_saved_profiles` is not cleared
- [ ] Evaluate httpOnly, Secure, SameSite cookies instead of `localStorage` for the token
- [ ] If staying with `localStorage`: add a Content-Security-Policy header in `vercel.json`, set short token expiry, and add refresh logic
- [ ] Stop caching the full user and `latestAssessment` (health data) in `localStorage` longer than needed
- [ ] Clear `hercycle-assessment-answers` and all `hercycle_*` keys on logout (currently only user, token and last_assessment are cleared)

### 5. Fragile logic (P1)
Changes made are documented in [MyChanges.md, Change 2](./MyChanges.md#change-2-fragile-logic-fixes-item-5).
- [x] `AuthContext`: logout on 401/403 is detected by searching the **error message text**. Make `api.js` throw an error carrying `status`, and check that instead *(`api.js` now throws `ApiError` with `status`; `AuthContext` checks `err.status`; any 401 on an authenticated call logs out centrally)*
- [x] `Results.jsx`: submission effect depends on `[answers]` and is guarded by a ref, so re-visits and StrictMode behave oddly. Submit on explicit "finish" in `Assessment.jsx`, or key by assessment id *(done by fingerprinting the answers: submits once per distinct complete answer set, and skips if this device or the server already has them)*
- [x] Failed submission is only `console.warn`ed, so the user never knows it didn't save. Add a visible retry or "not saved" state *(saving / saved / failed + Try again, in English and Kiswahili)*
- [x] `ProtectedRoute` trusts the mere presence of a token string. Validate against `getMe()` before rendering protected pages, or at least handle expiry gracefully *(waits for session restore, then relies on `isAuthenticated`; expired tokens are logged out and redirected. Cached users still render optimistically while `getMe()` verifies in the background)*
- [x] `alert()` used for PDF errors. Replace with an inline error component *(inline error in `SummarySheet`; the dead `handleDownloadPdf`/`onDownload` path in `Results.jsx` was removed)*
- [x] `ProtectedRoute` returns `null` while loading (blank flash). Show a spinner
- [ ] **TODO:** Kiswahili strings added in items 5 and 12 (`results.sync.*`, `results.pdfError`, `authErrors.*`, `signup.validationError`) (`results.sync.*`, `results.pdfError`) need review by a native speaker (see item 8)
- [ ] **NOTE:** `AssessmentContext` still triggers an `oxlint` `set-state-in-effect` warning (pre-existing). Not touched here

### 6. Leftovers and cleanup (P2)
- [ ] Remove `jspdf` from `package.json` if the PDF stays server-generated (it is unused)
- [ ] `api.getGynecologists()` is defined but never called: wire up the doctor directory or remove it
- [ ] Delete the stray `git` file in the repo root (contents: `master to main`)
- [ ] Remove `src/assets/vite.svg` and the unused `public/icons.svg` if not referenced
- [ ] Remove the leading space/indent at the top of `AuthContext.jsx`
- [ ] Check `AssessmentContext`: `resetAnswers` and `clearSavedDraft` are identical, so merge them
- [ ] Mixed code style (semicolons in `api.js` and `AuthContext`, none elsewhere): pick one and add a formatter

### 7. Clinical review of scoring (P0 before any real-world use)
- [ ] Get a clinician or clinical advisor to review `scoring.js` (the file's own comment calls for this)
- [ ] Confirm the adolescent adjustments (menarche under 1 year, 1–3 years, over 3 years) against current adolescent PCOS guidance
- [ ] Confirm that cycle-length cutoffs (`<21`, `36-45`, `>45`) and the period-count rules are clinically sound
- [ ] Review the medication caveat wording
- [ ] Review the tier wording in `en.json` and `sw.json` so "Higher likelihood" language is appropriate for teens
- [ ] Audit all copy, field names, and PDF text for diagnostic language; keep it screening-only ("signs", "likelihood", "worth seeing a clinician")
- [ ] Review the mild-acne handling noted under item 2
- [ ] Replace the "Prototype for internal validation only" disclaimer with approved final wording before public launch
- [ ] Add unit tests for `scoreAssessment` covering each menarche bracket and each criterion

---

## Additional items spotted while reading

### 8. i18n (P1)
- [ ] Add a script or CI check that `en.json` and `sw.json` have identical key structure (the README says this is a manual rule)
- [ ] Missing keys silently render as raw paths (e.g. `landing.footer`): log a dev warning in `t()`
- [ ] `Assessment.jsx` detects missing help text with `help.startsWith('assessment.')`, which is brittle. Have `t()` return `null` or accept a fallback argument
- [ ] Have a native Kiswahili speaker review the translations, especially the medical wording
- [ ] Several hard-coded English fallbacks exist. Login/Signup validation and auth errors are now in i18n; still to audit: the `Please wait...` fallback in `Login.jsx`, the English-only `SummarySheet` labels, and `aria-label`s

### 9. Input validation (P1)
- [ ] Validate phone number format (Kenyan formats: `07xx`, `01xx`, `+254`) and normalise before sending
- [ ] Trim and length-limit the name field
- [ ] Handle duplicate registration (409) with a clear message and a link to log in *(message done in item 12; the link to log in is still to add)*

### 10. Product gaps from the README (P2)
- [ ] Cross-device resume of in-progress assessments (needs a draft-save endpoint; currently only completed assessments sync)
- [ ] Doctor directory with `wa.me` WhatsApp links
- [ ] Partner pharmacy discount referrals
- [ ] Dedicated error page (404 currently redirects silently to `/`)
- [ ] Styling and colour polish pass

### 11. Quality and ops (P2)
- [ ] No tests at all: add Vitest and React Testing Library for scoring, the assessment flow, and auth guards
- [ ] Add a CI workflow running `npm run lint` and `npm run build`
- [ ] `vite.config.js` `manualChunks` matches `'react'` by substring, so `react-router-dom` and `lucide-react` can land in `vendor-react`. Verify with a bundle analysis
- [ ] Add an `.env.example` file
- [ ] Accessibility check: keyboard focus on option buttons, colour contrast, screen reader labels on the `CycleRing`
- [ ] Add analytics/error monitoring that does not capture health answers

### 12. New findings from the item 5 work
Changes made are documented in [MyChanges.md, Change 3](./MyChanges.md#change-3-item-12-follow-ups).
- [x] **Results page shows a reassuring tier for empty answers** (P0, screening-tool safety). *(done: `/results` now redirects to `/assessment` unless all 4 sections are answered)* Opening `/results` directly with no or partial answers displays "No strong signs right now", because the scorer treats blanks as "no". Redirect to `/assessment`, or show a "complete the assessment first" state, instead of any tier
- [x] `Login.jsx` catches *every* error (including network failures and 5xx) and shows "Invalid credentials". Use `err.status` / `err.isNetworkError` to show an accurate message *(done via `authErrorKey`; an existing session is only dropped when credentials are rejected)*
- [x] `Login.jsx` and `Signup.jsx` show `err.message` straight from the API layer, so network errors appear in English only. Route these messages through i18n (item 8) *(done: new `authErrors.*` strings in English and Kiswahili)*

- [x] Confirm backend HTTP statuses *(401 bad credentials, 409 duplicate, 429 rate limit, 400 invalid input)*
- [ ] **NOTE:** other 4xx responses on register show a generic translated message, so the server's own English validation text is no longer shown. Revisit once the backend's error format is known

---

## From the full audit (frontend and backend)

### 13. Scoring does not follow adolescent guidance (P0)
The 2023 international guideline requires **both** irregular cycles and hyperandrogenism for adolescents, and advises against ultrasound within 8 years of menarche.
Source: <https://orca.cardiff.ac.uk/175777/1/s12916-025-03901-w.pdf>
- [ ] Stop counting ultrasound (`toldPCO`) as a criterion; today a user can be "Higher likelihood" with no androgen signs
- [ ] Decide on an "at risk" result when only one of the two features is present
- [ ] Revise the "Rotterdam" wording in the app, PDF and both languages
- [ ] Clinician sign-off (see item 7)

### 14. Irregular cycles under-detected 1-3 years after menarche (P0)
Guideline: under 21 or over 45 days is irregular.
- [ ] Count "1-3" / "4-7" periods a year and "varies" appropriately (clinician to confirm the mapping)
- [ ] Add an answer for someone who has not started her periods

### 15. Doctor PDF can be out of date (P0)
`SummarySheet` fetches the PDF on page load, before the new answers are saved, and reuses that copy.
- [x] Generate or fetch only after a confirmed save; drop the cached copy when answers change
- [x] Block or clearly warn on download when saving failed *(sheet is hidden until saved)*

### 16. Answers can cross accounts (P0)
If A is logged in and B logs in with no earlier assessment, A's answers stay and are saved to B's account.
- [x] Clear answers whenever the user id changes

### 17. Server accepts empty or junk assessments (P0)
`{}` is saved, and its PDF would read "Low likelihood".
- [x] Validate every answer against the allowed values; reject incomplete sets
- [x] Compute derived fields and scores on the server, not from client booleans

### 18. Weak login protection on the server (P0)
- [x] Shared (not in-memory) rate limiting plus a per-account limit; the current per-IP limit will not hold across Vercel instances
- [ ] Decide how to handle signup revealing whether a number is registered (409)

### 19. `Home` wipes `latestAssessment` from the session (P1)
- [x] Keep it when refreshing the user, and update it after each save; stale values can show "saved" wrongly

### 20. "Previous Screening" card never appears (P1)
- [x] `Home` reads `evaluation_results` and `completed_at`; the backend sends neither

### 21. PDF content (P1)
- [x] Include the medication caveat
- [x] Print readable, translated questions and answers instead of raw keys

### 22. Database setup on Vercel (P1)
- [x] `api/index.js` never creates the tables: add a migration step

### 23. Database TLS verification is off (P1)
- [x] Remove `rejectUnauthorized: false`; supply the provider's CA if needed

### 24. API responses (P1)
- [x] `Cache-Control: no-store` on health data and PDFs
- [x] Malformed JSON should return 400, without the parser's message; do not echo internal errors

### 25. POST requests are retried (P1)
- [x] Retry only safe requests, or add idempotency keys (risk: duplicate assessments, false "account exists")

### 26. Privacy and data rights (P0 before launch)
- [ ] Privacy notice, consent record (including guardian consent) and account deletion
- [ ] Check duties under Kenya's Data Protection Act for minors' health data

### 27. Vulnerable dependencies (P1)
`npm audit`: 5 in the frontend (1 critical, 3 high, 1 moderate); 0 in the backend.
- [ ] Update Vite and React Router; remove `jspdf` (item 6), which should also drop `dompurify`

### 28. Copy, naming and cleanup (P2)
- [ ] Landing page advertises pharmacy discounts and guardian features that do not exist
- [ ] Source the 9.8% figure (the adolescent guideline paper gives about 8%)
- [ ] `Home` shows "PCOS"; the rest says PMOS
- [ ] Broken font `preconnect` in `index.html`; `<html lang>` does not follow the chosen language
- [ ] Hard-coded strings in `Home`, `SummarySheet` and `LanguageSelect` (extends item 8)
- [ ] Backend: empty README, no lockfile
- [ ] Root `fix.md` deletion is uncommitted
- [ ] 5 lint warnings

---

## Next.js conversion
- [x] Frontend on Next.js (App Router, TypeScript; `strict` still off)
- [x] Express routes become route handlers
- [ ] Turn on TypeScript `strict`
- [x] Token in an httpOnly, Secure, SameSite cookie (resolves item 4)
- [ ] Apply the fixes above during the move

---

## Database: Turso

**Decision (Dec 2026):** use Turso (SQLite-based, `@libsql/client`). If we need to switch to Neon or Supabase, we update the code then.

### Points to weigh
- **Ownership:** Supabase announced on 2 October 2026 that it is acquiring Turso; Turso says existing databases, APIs and workflows continue as before. <https://turso.tech/blog/turso-is-joining-supabase>
- **Data location:** regions include Mumbai and Ireland. Health data stored outside Kenya needs checking under the Data Protection Act before real users (see item 26).
- **Alternatives:** Neon or Supabase are Postgres, so the earlier Postgres code (commit 3) is the starting point for a switch.
- **Cost of switching:** schema, queries, driver and environment variables change, and any real data has to be migrated. Database code is mainly in `src/server/`, `db/` and `scripts/`, with some SQL in the API routes.

### To do
- [x] Move the schema and queries to Turso (commit 4), tested against a local SQLite file
- [ ] Create the Turso database (libSQL engine) and set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` in Vercel
- [ ] Run `npm run db:migrate` against it and test the deployed app
- [ ] Choose the region and record it here
- [ ] Set up backups that suit real users (check the plan's restore window)

Items 22 and 23 were fixed for Postgres; with Turso, migration is still `npm run db:migrate`, and the Postgres TLS setting no longer applies.

---

## To review together

### 29. Performance and reliability check (P1)
- [ ] Sit down and confirm everything works optimally, end to end
- [ ] Slow sign-up: 4.2 s and 7.2 s in local testing
- [ ] Turso connection timed out after 10 s, and sign-up returned a 500
- [ ] Team meeting to decide the database region; staying on `aws-us-east-2` (Ohio) until then (affects item 26)
- [x] Repeated `POST /api/auth/logout` calls

### 30. Sessions cannot be revoked (P1)
- [x] Logout only clears the cookie; a copied cookie stays valid for up to 30 days *(logout now cancels all of that account's sessions)*

---

## Accessibility and error pages

### 31. Accessibility and error pages (P2)
- [x] Error, not-found and global error pages
- [x] Page language follows the chosen language; landmarks, headings and error announcements
- [x] Colour contrast and visible keyboard focus; axe-core scan of each page passes
- [ ] Test by hand with a screen reader and keyboard only

---

## Suggested order of work
1. Items 2, 5 and 12: done
2. Start the clinical review now (items 7, 13, 14), since it depends on other people
3. Next.js conversion with PIN auth and server validation (items 3, 4, 16-18, 22-25)
4. Result, PDF and session bugs (items 15, 19-21)
5. Privacy (item 26) and dependencies (item 27) before launch
6. Items 1, 6, 8-11 and 28
