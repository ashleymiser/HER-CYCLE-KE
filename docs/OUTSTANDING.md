---
title: "HerCycle Kenya: Outstanding Work for Approval"
author: "Prepared by Augustine Kinyanzui"
date: "28 December 2026"
---

# Summary

HerCycle Kenya is a PCOS/PMOS **screening** web app for teenage girls. It is not ready for real users. The two main blockers are weak login (name and phone number only) and scoring that does not match adolescent guidance. We are asking for approval of the plan below before continuing.

# Done so far

- Moved the frontend to Next.js and TypeScript, and brought the backend into the same project.
- Moved the database to Turso.
- Fixed answers crossing between accounts, an out-of-date doctor PDF, duplicate submissions and missing server-side validation.

The API was tested locally. The app has not yet been tested on Vercel or against a Turso cloud database.

# Outstanding work

## Priority 1: blockers before real users

| Item | Why it matters | Owner |
|:--------------|:------------------------------|:---------|
| PIN login | Anyone who knows a girl’s name and number can read her results | Development |
| Secure session cookie | The login token and health data are kept in browser storage | Development |
| Scoring review | A girl can be told “higher likelihood” without androgen signs, and irregular cycles 1–3 years after first period can be missed | Clinician |
| Privacy | No privacy notice, guardian consent or account deletion; Data Protection Act duties not yet checked | Team lead, legal |

## Priority 2: before launch

- Deploy with Turso, test the live app and set up backups (Development).
- Kiswahili review by a native speaker, especially medical wording (Reviewer needed).
- Remove landing page claims about features that do not exist, and source or correct the 9.8% figure (Development).
- Check phone and name on the forms, finish translations, and use PMOS consistently (Development).
- Stop sign-up from revealing which phone numbers are registered (Development, needs a decision).

## Priority 3: quality

- Automated tests and checks on each change, stricter TypeScript, lint warnings and README.
- Accessibility and a proper error page.

## Later: product features

- Doctor directory, pharmacy referrals, resuming on another device and visual polish.

# Decisions needing approval

| # | Proposal | Approve? | Comments |
|:--|:-----------------------------------|:-------|:-----------|
| 1 | Login with phone number and a 6-digit PIN, not SMS codes | | |
| 2 | For now, users with old accounts or forgotten PINs contact us; self-service recovery comes later | | |
| 3 | Remove the saved-profiles shortcut on the login screen | | |
| 4 | Keep the login session in a secure cookie | | |
| 5 | Use Turso, switching to Neon or Supabase only if needed (health data would be stored outside Kenya) | | |
| 6 | Engage a clinician to approve the scoring before real use | | |

# Still needed from the team

- The contact detail to show users who need help (a placeholder is used until then).
- The name of a clinician and of a Kiswahili reviewer.
- A written process for verifying someone who contacts us about an account.

# Reference

International adolescent PCOS guideline paper: <https://orca.cardiff.ac.uk/175777/1/s12916-025-03901-w.pdf>

# Sign-off

| Name | Role | Decision | Date |
|:----------------|:-----------|:-----------|:---------|
| | | | |
| | | | |
| | | | |
