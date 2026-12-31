# MyChanges

A running record of everything altered in HerCycle Kenya: what changed, why, and which files were touched. Open work lives in [fix.md](./fix.md).

Changes 1 to 3 were made before the Next.js move, so their file names (`.js`, `.jsx`) are the old ones.

> **Guiding principle:** HerCycle is a **screening tool, not a diagnostic tool**. All changes should keep it that way.

---

## Change 1: Assessment payload mapping fix (fix.md item 2)

**Problem:** `Results.jsx` built the `POST /assessments` body from answer keys that don't exist in the form (`cycleRegularity`, `hasAcne`, `hirsutism`, `alopecia`, `metabolic`, `familyPcos`). Most values fell back to defaults. `hasAcne` was also `true` for "no acne", because `Boolean('none')` is `true`.

**Files changed**

| File | Change |
|---|---|
| `src/utils/scoring.js` | Extracted the cycle-irregularity rule into an exported helper `isCycleIrregular(a)`, reused inside `scoreAssessment`. Added `buildAssessmentPayload(answers, score)`. |
| `src/pages/Results.jsx` | Replaced the inline payload block with `api.submitAssessment(buildAssessmentPayload(answers))` and updated the import. |

`scoreAssessment`'s behaviour is unchanged.

### Field map

| Payload field | Source (real answer keys) |
|---|---|
| `cycleRegularity` | `'irregular'` if `isCycleIrregular(answers)` (cycle length `<21`, `36-45`, `>45`, `varies`; or periods in last 12 months `4-7`, `1-3`, `none`; or `gone3mo === 'yes'`), otherwise `'regular'`. This is the raw rule, not the menarche-adjusted C1 criterion |
| `cycleLengthDays` | `null`. The form collects a bucket, not a number of days; the bucket is in `rawQuestionnaireData.cycleLength` |
| `hasAcne` | `acne` is `mild`, `moderate`, or `severe` |
| `hasHirsutism` | `excessHair === 'yes'` |
| `hasAlopecia` | `scalpThin === 'yes'` |
| `hasMetabolicDisorder` | `weightChange === 'yes'` or `skinPatches === 'yes'` (provisional, see notes) |
| `hasFamilyHistoryPcos` | `familyHistory === 'yes'` |
| `riskTier` | New. `'low'`, `'moderate'`, or `'high'` from `scoreAssessment` |
| `criteria` | New. `{ c1, c2, c3 }` booleans from `scoreAssessment` |
| `flagCount` | New. Number of criteria flagged (0 to 3) |
| `onMedication` | New. `true` if `onMedication === 'yes'` |
| `rawQuestionnaireData` | Unchanged. The full answers object. This is what is restored on login |

### Verification
- Ran `buildAssessmentPayload` on two sample answer sets (no signs, and several signs). Output matched the map above.
- Not yet run against the backend or in the full app (no backend info available yet).

### Notes and TODOs
- **TODO (blocked, no backend info yet):** confirm the backend accepts the new fields and doesn't reject unknown ones. **Resolved:** the server now computes derived fields itself and ignores the client's copies (Change 6).
- **TODO (blocked, no backend info yet):** confirm the server-side PDF uses the same scoring logic, so the on-screen tier and the PDF tier can't disagree. **Resolved:** screen and PDF use the same `utils/scoring.ts` (Change 6).
- **TODO (blocked, no backend info yet):** `hasMetabolicDisorder` is a screening-sign flag, not a diagnosis. The name reads like a diagnosis, so rename it (e.g. `hasMetabolicSigns`) once the backend schema is known. **Update:** no longer blocked (the column is in `db/schema.sql`), but the rename is still open.
- **NOTE:** `hasAcne` counts mild acne, but the C2 criterion only counts moderate or severe acne. This matches the old scoring behaviour. It is a clinical call to raise in the clinical review (fix.md item 7).


---

## Change 2: Fragile logic fixes (fix.md item 5)

**Problems:** logout relied on matching text in error messages; `Results.jsx` re-submitted the assessment on every visit and hid failures in the console; `ProtectedRoute` showed a blank screen while loading; PDF errors used `alert()`.

**Files changed**

| File | Change |
|---|---|
| `src/services/api.js` | New `ApiError` class (`status`, `isNetworkError`). All calls go through one `request()` helper. New `setUnauthorizedHandler()`: any 401 on an authenticated call triggers it. Login and register are excluded, since a 401 there means wrong credentials. Behaviour unchanged otherwise (same endpoints, same 5xx retry/backoff) |
| `src/context/AuthContext.jsx` | Registers `logout` as the unauthorized handler. Background `getMe()` logs out on `err.status` 401/403 instead of matching message text. `logout` also clears `hercycle_synced_assessment` |
| `src/App.jsx` | `ProtectedRoute` shows a spinner while the session loads, then relies on `isAuthenticated` (it no longer lets through a bare token with no user) |
| `src/pages/Results.jsx` | Assessment is saved once per distinct set of complete answers. Skips if incomplete, or if this device or the server's latest assessment already holds the same answers (so revisits and StrictMode don't create duplicates). Shows saving / saved / failed with a **Try again** button. Removed the unused `handleDownloadPdf` |
| `src/components/SummarySheet.jsx` | `alert()` replaced by an inline error message. Removed the unused `onDownload` prop |
| `src/i18n/en.json`, `src/i18n/sw.json` | Added `results.sync.{saving,saved,failed,retry}` and `results.pdfError` |

### How the save-once check works
`answersSignature(answers)` fingerprints the 13 answer keys. A save is skipped when:
- the answers are incomplete, or
- `localStorage['hercycle_synced_assessment']` holds the same `userId` and signature, or
- `user.latestAssessment.raw_questionnaire_data` (from the server) has the same signature.

Editing any answer changes the signature, so a new save happens. A failed save leaves the retry available and does not mark anything as synced.

### Verification
- `api.js` tested with a stubbed `fetch`: 401 on `getMe` calls the unauthorized handler once; 401 on `login` does not; 400 does not; a 500 is retried then succeeds; a network failure becomes `ApiError` with `isNetworkError: true`.
- `npm ci`, `oxlint` (no new warnings) and `npm run build` all pass.
- **Not yet tested in a browser** against a real backend.

### Notes and TODOs
- **TODO:** native-speaker review of the new Kiswahili strings (fix.md item 8).
- **NOTE:** error messages from the API layer are still English-only (e.g. the network error text). Login/Signup show them directly (fix.md item 12).
- **NOTE:** a cached user still renders protected pages immediately while `getMe()` verifies in the background. If the token is expired, the user is logged out and redirected moments later.
- New findings from this work were added as item 12 in fix.md. The most important: `/results` shows "No strong signs right now" when opened with empty answers, which conflicts with the screening-tool principle.


---

## Change 3: Item 12 follow-ups

**Problems:** `/results` showed "No strong signs right now" for empty answers; Login reported every failure as "Invalid credentials"; Login/Signup showed English-only API messages. Also, `signup.validationError` did not exist, so a missing-field error on Signup would have displayed the raw key.

**Files changed**

| File | Change |
|---|---|
| `src/pages/Results.jsx` | If the questionnaire is not complete (all 4 sections answered), redirects to `/assessment` before showing any tier or saving anything |
| `src/utils/authErrors.js` | New. `authErrorKey(err, context)` maps an `ApiError` to an i18n key by status / `isNetworkError` |
| `src/pages/Login.jsx` | Uses `authErrorKey` and `t()` for validation and errors. Only calls `logout()` when credentials were rejected, not on network/server failures. Missing token in a success response is treated as invalid credentials without throwing |
| `src/pages/Signup.jsx` | Uses `authErrorKey` and `t()` for validation and errors |
| `src/i18n/en.json`, `src/i18n/sw.json` | Added `authErrors.{network,server,tooMany,invalidCredentials,accountExists,generic}` and `signup.validationError` |

### Status mapping used by `authErrorKey`

| Condition | Key |
|---|---|
| Network failure | `authErrors.network` |
| 429 | `authErrors.tooMany` |
| 5xx | `authErrors.server` |
| Login, any other failure | `authErrors.invalidCredentials` |
| Register, 409 | `authErrors.accountExists` |
| Register, any other failure | `authErrors.generic` |

### Verification
Run with a temporary Vitest + Testing Library setup (installed with `--no-save`, not added to the project):
- `authErrorKey` returns the expected key for each row above.
- `/results` with empty answers redirects to `/assessment`, shows no tier, and does not call `submitAssessment`.
- `/results` with one answer missing also redirects.
- `/results` with all answers shows the tier, calls `submitAssessment` exactly once, and shows the "saved" message.
- `oxlint` shows no warnings in the touched files, and `npm run build` passes.
- **Not yet checked in a browser** against a real backend.

### Notes and TODOs
- **TODO:** native-speaker review of the new Kiswahili strings.
- **TODO (blocked, no backend info yet):** confirm the statuses the backend returns for bad credentials, duplicate registration and rate limiting. The mapping above assumes 4xx for credentials, 409 for duplicates and 429 for rate limits. **Resolved:** 400 invalid input, 401 bad credentials, 403 PIN not set, 409 duplicate, 429 rate limit.
- **NOTE:** other 4xx errors on register now show a generic translated message instead of the server's own (English) text.
- **NOTE:** the temporary tests were not kept. Adding permanent tests is fix.md item 11.

---

## Change 4: Next.js and TypeScript (frontend)
Vite + React Router replaced by the Next.js App Router. Pages moved to `src/views/`, routes are in `src/app/`, route guards in `components/Guard.tsx`. `VITE_API_URL` is now `NEXT_PUBLIC_API_URL`. The app renders in the browser because it depends on `localStorage`. Unused `jspdf` removed.

## Change 5: Session and result bugs (items 15, 16, 19, 20, 25)
Answers reset when the user changes; the latest assessment is kept and updated after saving; the PDF sheet appears only after a save; POSTs are not retried; the previous-screening card now shows.

## Change 6: Backend moved into Next.js (items 17, 18, 21-24)
The Express API is now route handlers in `src/app/api/`, with shared code in `src/server/`. Same request and response shapes. Answers are validated and derived on the server using `utils/scoring.ts`, so there is one copy of the scoring. Rate limits are stored in the database (per IP and per phone). TLS certificates are verified. Run `npm run db:migrate` to create tables. CORS is no longer needed.

## Change 7: Database moved from Postgres to Turso
Uses `@libsql/client`. Schema rewritten for SQLite. Set `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`; locally `file:local.db` needs no account. No data was migrated (test data only). `DATABASE_URL` and `DATABASE_CA` are no longer used.

## Change 8: PIN login and cookie sessions (items 3, 4)
Login is phone + 6-digit PIN, stored as a salted scrypt hash. Five attempts per phone per 15 minutes. The session is an httpOnly cookie; no token in browser storage. Saved-profile suggestions removed. Accounts without a PIN, and forgotten PINs, show a toast asking the user to contact us (`NEXT_PUBLIC_SUPPORT_CONTACT`, placeholder for now). Run `npm run db:migrate` to add `pin_hash`.

## Change 9: Session revocation (item 30)
Each account has a `session_version`, carried in the session cookie. Logout raises it, so every earlier cookie for that account stops working, on all devices. Run `npm run db:migrate`. Everyone is logged out once.

## Change 10: Accessibility and error pages (item 31)
Added `error.tsx`, `global-error.tsx` and a real not-found page. `<html lang>` follows the language. Darker rust colour (#9C4A2D) for contrast, visible focus outline, reduced-motion support, headings, landmarks and announced errors.

## Change 11: Repeated logout calls (item 29)
`AuthContext` now calls the logout API only when there is a session to end. `docs/issues.log` still lists this as "fix applied, to confirm".

## Change 12: README rewrite (item 1)
README now describes the Next.js app: setup, environment variables, scripts, layout, pages and API routes, accounts, translations and deployment.

## Change 13: Project review and fix list update (30 Dec 2026)
Documentation only; no code changed.

**Files changed:** `docs/fix.md`, `docs/MyChanges.md`

- Ticked finished or outdated items, each with a short note.
- Added the open problems from the issue log to item 29, lockout and number disclosure to item 18, and new items 32 (print fallback) and 33 (two devices).

**Verification**
- `npm ci` and `npm run build` pass; `npm run lint` shows 7 warnings and 0 errors; `npm audit` shows 0 vulnerabilities.
- `en.json` and `sw.json` each have 158 keys, with none missing.
- API on a local database file: registration and login work, including after a server restart; empty answers are rejected; the Kiswahili PDF is generated; a cookie copied before logout is refused afterwards; 5 wrong PINs lead to 429, also for the correct PIN.
- Manual screen reader and keyboard test (item 31): done by the team, all fine.
- The earlier failed login after a restart was a wrong PIN, not a bug.
- **Not covered:** browser testing as part of this review, Turso cloud and Vercel.

---

## Change 14: Copy and form cleanup (items 9, 28, 34)
- Signup and login check the phone number (and signup the name) before sending, with messages in both languages. Rules are shared with the server in `utils/phone.ts`. A taken number now offers a link to log in.
- Hard-coded text in `Home`, `SummarySheet`, `LanguageSelect` and `Toast` moved to `en.json` and `sw.json` (178 and 178 keys). New Kiswahili wording needs the reviewers' check.
- `/home` shows PMOS.
- Landing page claims kept, marked with `TODO` comments and tracked as item 34.

---

## Change 15: Automated tests and CI (items 11, 35)
Vitest 5 with 26 tests in `tests/`: scoring, phone, name and PIN rules, matching translation keys, and register, login, logout and lockout against a throwaway local database. `.github/workflows/ci.yml` runs lint, tests and build. Scoring tests record current behaviour, not clinically approved behaviour.

---

## Change 16: TypeScript strict and lint warnings (item 36)
`strict` is on, with shared types in `src/types.ts`. `useUnknownInCatchVariables` is off, and contexts and some props are still `any`. All lint warnings cleared: unused variables removed, a missing effect dependency added, one deliberate effect update annotated, and the fast-refresh rule switched off for `src/context` and `src/app`.
