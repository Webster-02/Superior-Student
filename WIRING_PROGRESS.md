# U2U Market Wiring Progress

**Working branch:** `codex/marketplace-live-data-audit`

**Starting commit:** `c6b7d13578e82bbcb0724aaca1969d3fcccd35ca` (from `feature/market-ui-reference`)

**Current part:** W3–W7 live wiring and Requests/Offers feeds are implemented and device-verified. W9 posting-time expiry reconciliation is device-verified; scheduled cleanup for inactive owners remains open. W8 Admin Web sign-in/authorization foundation is now in progress.

**Rules:** No main merge, no deployment, no changes to `firestore.rules`, `firestore.indexes.json` or tests without explicit approval.

## Part status

| Part | Scope | Status | Evidence / note |
|---|---|---|---|
| W0 | Audit only; create wiring report | **COMPLETE** | `WIRING_REPORT.md`; no feature code modified |
| W1 | Identity, verified-email gate, profile bootstrap, suspension state/until | **COMPLETE — verified** | Run [#111](https://github.com/Webster-02/Superior-Student/actions/runs/40026265620) on commit `693390b6` passed unit tests, APK build, APK verification and upload. Screen 25 loads actual status/expiry and the owner-scoped restriction notice. Artifact `superior-student-debug-apk`, ID `12532932046`. |
| W2 | Live Requests/Offers feeds, ranking/cache, filtering, paging, pull refresh, states | **COMPLETE — CI verified** | Both feeds use `MarketRepository` wrappers over index-compatible query builders, cursor paging, pull-to-refresh, loading/empty/error states, configured report thresholds, expiry/status/moderation/blocked-user filters, ranking/matching and max 3 pins. Bounded persistent cache holds up to 50 real listings plus the signed-in user's Market profile and seller aggregate stats; saved cards remain visible with an offline message. Fresh all-category caches use indexed `updatedAt > lastSync` delta queries with paging and a 30-second overlap; checkpoints are captured before network round trips. Reference sort choices are preserved; local deadline/budget/rating/price sorts do not invent server indexes. Final source verification [run #142](https://github.com/Webster-02/Superior-Student/actions/runs/40031623298) passed tests, APK build, APK verification and upload; artifact ID `12535691277`. |
| W3 | Tasks lifecycle, My Tasks, proposals, accept, complete/rate, Applied | **IMPLEMENTED — CI verified** | Create/edit/cancel/expire/accept/withdraw/complete/rate and proposal/list/chat routes use live repository data. My Tasks reconciles expired open tasks. Run [#611](https://github.com/Webster-02/Superior-Student/actions/runs/40044769582) passed unit tests and APK build. |
| W4 | Offers lifecycle and My Offers | **IMPLEMENTED — CI verified** | Create/edit/pause/renew/remove/expire, live offer detail, seller rating, report and Market offer chat are wired. Delivery terms are not stored in the current schema, so detail directs users to chat. Run #611 passed. |
| W5 | Market text-only chat | **IMPLEMENTED — CI verified** | Participant-scoped conversation reads, realtime text messages, send, read markers and task completion action use Market repositories and existing Rules. Run #611 passed. |
| W6 | Report, block, rating/trust-and-safety | **IMPLEMENTED — CI verified** | Account-owned report history, report submission, optional block, blocked-user management and completed-task ratings use live data. Run #611 passed. |
| W7 | Notices, support, appeals, settings | **IMPLEMENTED — CI verified** | Live notices/read state, eligible-notice appeals, support ticket create/history/replies, saved preferences and blocked counts are connected. Run #611 passed. |
| W8 | Admin panel source, admin setup, real admin queries and mutations | **IN PROGRESS — sign-in/authorization foundation** | Separate `feature/u2u-market-admin-web` branch adds a local-only Admin Web sign-in shell. Verified-email and `admins/{uid}` self-get allowlist checks are implemented. No Hosting config, admin data queries, mutations, or deployment yet. |
| W9 | Expiry/counter cleanup, offline and consistency | **PARTIALLY COMPLETE — device verified** | My Tasks/My Offers reconcile expired owner listings; new task/offer posting now performs owner-scoped expiry preflight, atomic counter release, and re-read verification. Emulator suite run #59: 72 passed, 0 failed; user confirmed APK #634 checks are perfect. Scheduled background cleanup for inactive owners and broader counter-drift repair remain open. |
| W10 | Zero fixture/direct write audit, QA checklist, tests/build | **CI + current Market runtime QA verified by user** | APK #634 built successfully; the user installed it and confirmed the latest task/offer posting and expiry/counter checks are working. Requests/Offers cross-account visibility was separately verified on device. Static validation still has the pre-existing pinned Market addendum SHA-256 mismatch; Emulator tests passed. |

## Per-screen checkpoint

“Demo” means the screen is currently fixture/preview-only or source is absent. “Partly real” means a real data path exists but important actions/behaviour remain unwired. The detailed source and Rules contract for each row is in `WIRING_REPORT.md`.

| Screen | Current status | Next part |
|---|---|---|
| 01 Market entry | Student Connect Market tile opens the live Requests feed directly; no separate Market entry counters are shown | Verified |
| 02 Requests | Live cross-account feed; user device-verified | COMPLETE |
| 03 Offers | Live cross-account feed; user device-verified | COMPLETE |
| 04 Menu/badges | Live unread notice count | W7 |
| 05 Helper task detail | Live feed record, seller aggregate rating, proposal/report actions | W3/W6 |
| 06 Poster task detail | Live owned task, proposals and lifecycle actions | W3 |
| 07 Post-task title/category | Local multi-step form draft; persisted with the task at publish | W3 |
| 08 Post-task details | Local multi-step form draft; persisted with the task at publish | W3 |
| 09 Publish task | Live profile bootstrap and repository-backed task create | W3 |
| 10 Posting rules acknowledgement | Local confirmation in the publish flow; not a separate account record | W3 |
| 11 Send proposal | Live task check and repository create | W3 |
| 12 Proposals list | Live proposals and shortlist/decline/accept/chat actions | W3 |
| 13 Accept sheet | Acceptance is live in Proposals | W3 |
| 14 Task/Market chat | Live participant-scoped text chat | W5 |
| 15 My Tasks | Live posted/applied records, withdraw/rate/chat and expiry reconciliation | W3/W9 — device verified |
| 16 Rate task | Live completed-task rating | W6 |
| 17 Offer detail | Live details, seller aggregates, report and offer chat | W4/W6 |
| 18 Post/Edit offer | Live repository create/edit | W4 |
| 19 My Offers | Live owner offers and lifecycle/expiry actions | W4/W9 — device verified |
| 20 Report sheet | Live report and optional block | W6 |
| 21 States/offline/expiry | Feeds show live loading/error/cache states; isolated gallery is reference-only | W2/W9 |
| 22 Notices | Live owner-scoped inbox and unread state | W7 |
| 23 Notice detail | Live notice content/date and eligible appeal route | W7 |
| 24 Appeal | Live submission linked to eligible notice | W7 |
| 25 Suspended account | Live status/end date and matching decision notice; Rules/appeal routes | W7 |
| 26 Help & safety | Live routes to Rules, FAQ, reports and support; static safety guidance | W7 |
| 27 FAQs | Real static content; review copy | W7 |
| 28 Rules/safety | Static guidance content; the app opens the real Rules screen and uses the current published Firestore Rules | W7 |
| 29 Contact support | Live ticket create/history/replies | W7 |
| 30 My reports | Live reporter-scoped report history | W6 |
| 31 Market settings | Live profile skills/alerts and blocked count | W7 |
| 32 Blocked users | Live block list and unblock action | W6/W7 |
| Admin Login | No source/hosted app | W8 |
| Admin Dashboard | No source | W8 |
| Admin Reports | No source; repository operation exists | W8 |
| Admin Listings | No source; repository operations exist | W8 |
| Admin Users | No source; repository operations exist | W8 |
| Admin User detail | No source | W8 |
| Admin Support & appeals | No source; repository operations exist | W8 |
| Admin Rules & settings | No source; config mutation exists | W8 |
| Admin Audit log | No source/query builder | W8 |

## Verification checkpoint

- **Base revision:** `c6b7d13578e82bbcb0724aaca1969d3fcccd35ca`.
- **W1 verified:** [run #111](https://github.com/Webster-02/Superior-Student/actions/runs/40026265620) passed unit tests, APK build, APK verification and upload for commit `693390b6`; artifact ID `12532932046`.
- **W2 feed/paging verified:** [run #124](https://github.com/Webster-02/Superior-Student/actions/runs/40028547655) passed unit tests, APK build, verification and upload after refresh/paging race guards; artifact ID `12533264170`.
- **Configured visibility verified:** [runs #125](https://github.com/Webster-02/Superior-Student/actions/runs/40028681099) and [#126](https://github.com/Webster-02/Superior-Student/actions/runs/40028718552) passed after the `reportsToHide` checks were wired into Requests and Offers.
- **Persistent cache verified:** [runs #129](https://github.com/Webster-02/Superior-Student/actions/runs/40029663535) and [#130](https://github.com/Webster-02/Superior-Student/actions/runs/40029674196) passed unit tests, APK build, APK verification and upload.
- **Incremental sync and race-safe checkpoint verified:** [runs #136](https://github.com/Webster-02/Superior-Student/actions/runs/40030471393), [#137](https://github.com/Webster-02/Superior-Student/actions/runs/40030742342), [#138](https://github.com/Webster-02/Superior-Student/actions/runs/40030751428), and [#139](https://github.com/Webster-02/Superior-Student/actions/runs/40031163243) passed. Run #139 uploaded artifact ID `12534482791` (41,176,899 bytes).
- **Repository feed-read wrappers verified:** [run #140](https://github.com/Webster-02/Superior-Student/actions/runs/40031341835) passed; artifact ID `12534783307` (41,176,809 bytes).
- **Reference sort behavior verified:** [runs #141](https://github.com/Webster-02/Superior-Student/actions/runs/40031513998) and [#142](https://github.com/Webster-02/Superior-Student/actions/runs/40031623298) passed. Latest artifact `superior-student-debug-apk`, ID `12535691277`, size 41,177,059 bytes.
- **Rules/indexes/tests:** `firestore.rules`, `firestore.indexes.json` and `tests/` remain untouched. No merge or deployment occurred.

- Source-priority exception: the addendum/Rules allow sign-in-only self-service writes for `skillTags`, `settings` and `blockedUids`; listing/content, profile bootstrap, chat/message, reports/ratings/support/appeals require verified email. These rule-aligned exceptions were not tightened beyond the published contract.
- Safe profile bootstrap uses empty skills/blocks, active status, null suspension/window markers, zero counters/warnings, and default alerts with task-match alerts off (opt-in). Screen 25 loads the real matching suspension/ban notice through the owner-scoped notices query and displays its title/body without implicitly marking it read.
- After every completed wiring part, update this table and `WIRING_REPORT.md` in that part's commit. If interrupted, start from this file and `git log`; do not redo W0.


## W9 expiry-counter regression coverage — 29 November 2026

- Added four Firestore Emulator regression cases in `tests/firestore.rules.test.mjs` for task counter drift, offer counter drift, repeated task expiry, and an offer status update without its paired profile-counter mutation.
- Firestore Emulator suite on PR workflow run [#41](https://github.com/Webster-02/Superior-Student/actions/runs/46315734795) completed **69 passed, 0 failed**. This includes the four new cases.
- The overall workflow remains **failed** because `tests/static-validate.mjs` reports that the Market rules addendum SHA-256 does not match its pinned reference (expected `ff60be0137604b27f93fe8f12ee3e5f0dcbcf7a38e250b3351bdea2a1da4c899`, actual `2e966ac99b919478b4c5a285df1216e2491a5d507683e01b8fcfbe0a02fd0ca6`). The addendum's Git blob is identical on the PR base branch `feature/market-wiring`; this mismatch predates this test-only increment and was not changed here.
- No changes were made to `firestore.rules`, `firestore.indexes.json`, Firebase production data, Hosting, or the Android app. No merge or deployment occurred.
- **W9 remains in progress**: owner-open cleanup is still client-driven; no scheduled cleanup for inactive owners is available under the current client-only Firebase plan. Device-level runtime QA also remains pending.


## Fresh Android APK build — 29 November 2026

- Requested a clean GitHub Actions debug APK build from the current branch head after the W9 regression-test and documentation updates.
- Build workflow: `.github/workflows/build-apk.yml`; the workflow is configured to run for pushes to `codex/**` branches and upload `superior-student-debug-apk`.
- This checkpoint does not change Android source, sign-in/session logic, chat, Firestore Rules, Firestore indexes, Firebase production data, or deployment state.
- Record the resulting Actions run and artifact here after verification.


## Fresh APK rebuild request — 8 December 2026

- The previous Build Android APK run #617 completed successfully, but its 7-day artifact retention window has elapsed.
- A documentation-only commit was pushed to this branch to trigger a fresh build from the same Android source revision.
- No Android source, login/session logic, chat, Firestore Rules, Firestore indexes, Firebase production data, or deployment state was changed.


## Market public-feed configuration recovery — 8 December 2026

- The app reads the single `config/market` document before rendering public Requests and Offers.
- Repository Firestore Rules already allow signed-in users to `get` only `config/market`; list is denied and create/update are reserved for verified admins. The Emulator suite includes this access test.
- The screenshots show the UI's successful-read-but-null-config branch, not the permission-denied error branch. Production document contents and deployed Rules cannot be inspected from the connected GitHub repository alone.
- Added a feed-only fallback config for absent/invalid `config/market`: inactive announcement, no client-side blocked-word list, default ranking weights 60/30/10, and Rules-fixed limits (3 open tasks, 10 proposals/day, 15 proposals/task, 5 active offers, hide at 3 reports).
- Requests and Offers now use this feed-only fallback so a missing configuration document does not prevent reading public listings. Firestore query Rules still govern visibility and permissions. The fallback does not allow writes or replace server-side validation.
- Permission/network failures are not masked by the fallback.
- Added JVM tests for missing-config fallback and failure propagation.
- No production Firestore Rules or data were changed.


## W9/W10 device verification checkpoint — 8 December 2026

- User confirmed the latest Android APK **Build #634** works correctly after testing task posting, offer posting, expiry status and owner counter behaviour.
- Build #634: https://github.com/Webster-02/Superior-Student/actions/runs/48175546259 — successful APK build and upload.
- Firestore Emulator run #59: https://github.com/Webster-02/Superior-Student/actions/runs/48175558797 — **72 passed, 0 failed**. The overall workflow is marked failed because the existing static validator still reports the pinned Market rules addendum SHA-256 mismatch (36 checks passed, 1 checksum check failed); the Emulator suite itself passed.
- No production Firestore Rules, indexes, live Firebase data, Android login/session logic, chat or Nearby logic were changed for this checkpoint.
- W9 still does not include a scheduled/background sweep for inactive owners. The current cleanup is triggered by owner screens and posting preflight; do not describe this as automatic scheduled cleanup.

## W8 Admin Web access foundation — 8 December 2026

- Started separately on branch `feature/u2u-market-admin-web`, based on the verified Market wiring branch.
- Added `admin-web/` with a responsive sign-in page, Firebase Email/Password login, email-verification requirement, forced ID-token refresh and a self-get check of `admins/{uid}`. The user registered the existing Firebase Web app and supplied its SDK client configuration; the values are now loaded from `admin-web/firebase-config.public.js`.
- The current Rules contract authorizes `admins/{uid}` only when the signed-in UID matches the document ID; list/create/update/delete remain denied. The web app does not create or grant admin access.
- Added a dashboard shell listing the planned W8 modules. These modules are clearly marked as not connected yet; this first step performs no student-data reads and no Firestore writes.
- Firebase Web app config is local-only (`admin-web/firebase-config.js`, git-ignored); an example template and setup guide are included. The project owner must register a Web app in the existing Firebase project and create the trusted `admins/{uid}` document in Firebase Console.
- No Firebase Hosting configuration or deployment was added. Local preview only until the access gate is configured and tested.
## W8 Reports & moderation — read-only first increment — 9 December 2026

- Added a working Reports navigation item and Reports & moderation page to the Admin Web dashboard.
- The page uses the existing Firebase Web SDK session only after user.emailVerified, refreshed ID token, and the existing admins/{uid} allowlist document check have succeeded.
- The page reads the top-level reports collection, newest first, in pages of 50 using createdAt ordering and document-cursor pagination. Status filtering is client-side over the reports already loaded, avoiding a new compound-index requirement for this first increment.
- The displayed fields follow the existing report document contract: document ID, targetType, targetId, reporterId, reason, status, and createdAt. The UI does not fetch target documents or reporter email addresses.
- The source Rules allow verified admins to list reports. Student report reads remain reporter-scoped. Report document updates are separately constrained by Rules to the status field and approved status values, but this increment deliberately provides no status-changing action.
- Extended Admin Web CI static checks for the Reports page structure, report collection read, cursor pagination, and absence of Firestore write APIs in admin-web/app.js.
- No Firestore Rules, Firestore indexes, student Android code, production data, or existing login logic were changed. No moderation action or audit log write was introduced.
- Updated admin-web/README.md with the new read-only scope and the GitHub Pages deployment URL. The existing Pages workflow will publish changes from the Admin Web branch.
- **Device/browser validation still required:** sign in as the verified admin, open Reports, confirm records load, switch status filters, refresh, and load older reports. A genuine empty collection should display the empty state; a permission-denied response must be investigated against the live Rules before any security changes are considered.
## W8 Reports moderation decisions — second increment — 9 December 2026

- Added a guarded moderation decision workflow for existing Market reports.
- Allowed UI transitions are deliberately narrow: open → under_review; under_review → action_taken or dismissed. Terminal statuses have no further action button in this UI.
- Every decision requires a 5–600 character administrator note and an explicit confirmation dialog.
- The client refreshes the signed-in administrator ID token, then runs one Firestore transaction. The transaction re-reads the report and compares its current status with the status shown to the administrator, rejecting stale decisions.
- The transaction updates only the report status field and creates one immutable adminLogs record with adminId, action, targetType, targetId, reason, note, and server timestamp. The report document ID is included in the note because its deterministic ID can exceed adminLogs.targetId's 150-character limit.
- If either the report update or audit record is rejected by Firestore Rules, the transaction fails as a whole. The UI reports failure and does not change its cached status.
- The implementation follows the existing source Rules contract: verified admins may update only report.status to an approved value; verified admins may create adminLogs documents with the fixed schema; audit logs cannot be updated or deleted.
- No Firestore Rules, Firestore indexes, production data, Android code, login/session behavior, chat, Nearby, support records, tasks, offers, or student profiles were changed.
- Static CI checks now verify the decision dialog, approved transition map, transaction, server timestamp, report status-only update, and adminLogs creation. Browser/device verification of a real decision against the deployed Firebase Rules remains required before treating live moderation as confirmed.
## Production Rules mismatch diagnosis and moderation alignment — 9 December 2026

- Inspected the actual Firestore Rules export uploaded by the project owner (full 2,831-line export), rather than relying only on the branch snapshot.
- The uploaded production Rules use marketReportStatusUpdateValid(reportId, before, after). This validator requires exactly the changed fields status, lastAuditLogId, and lastAdminNoticeId, and calls marketReportStatusAuditValid(reportId, after).
- The audit helper requires a newly created adminLogs document whose action is set_report_status, targetType is report, targetId is the report document ID, adminId is the current admin, and createdAt equals request.time.
- The helper also requires a newly created activity notice at users/{reporterId}/notices/{noticeId}, with relatedType report, relatedId equal to the report document ID, and createdAt equal to request.time. The generic notice Rules also require title, body, read:false, canAppeal, and appealed:false.
- Root cause of the user's Permission Denied: the first Admin Web transaction changed only report.status and created an audit document with action report_status_changed / targetType task|offer|user; it omitted lastAuditLogId, lastAdminNoticeId, and the reporter activity notice, and its audit fields did not match the production validator.
- Updated Admin Web transaction to create the report update, expected audit record (set_report_status / report / reportId), and reporter activity notice atomically. It re-reads and checks the current report status first. The reporter-facing notice does not expose the private admin note.
- Updated static CI checks and README documentation for the deployed production contract. The report moderation UI still does not update target task/offer/profile records.
- The uploaded Firestore index screenshot shows enabled adminLogs composite indexes for action + createdAt and targetId + createdAt. These are not needed to perform the transaction's direct document writes; no index change is requested for this fix.
- No Firestore Rules or indexes were changed or deployed, and no production data was modified. Next verification is Admin Web CI/deployment, followed by a real existing-report test. The source branch emulator's older status-only Rules are not identical to the uploaded production export, so passing its tests alone does not prove the live Rules test.
## Show admin's moderation message in the reporter Notice — 9 December 2026

- The owner tested report moderation successfully and confirmed the reporter Notice showed the status and created time but omitted the admin's typed message.
- Root cause: the Admin Web transaction wrote the admin note only to `adminLogs.note`; the reporter-facing `users/{reporterId}/notices/{noticeId}.body` contained only a generic status sentence.
- Updated the reporter Notice body to include both the new status and `Message from administrator: <entered note>`. The report's creation timestamp remains `createdAt: serverTimestamp()`, which the student's Notice screen already displays.
- Updated the moderation dialog to label the field `Message for student` and warn admins that it appears in the student's Notice screen as well as the audit log. Internal-only information must not be entered there.
- Admin note max length remains 600 characters; the production notice Rules allow `body` up to 1,000 characters, so the status sentence plus note fit within the existing limit.
- No Android code, Firestore Rules, indexes, login, existing chat/Nearby logic, or production data changed.
- Added CI checks for the reporter-visible message and updated documentation. Pending final static-check and GitHub Pages deployment confirmation.
- Final verification: Admin Web static checks passed after correcting the shell quoting check. GitHub Pages deployment of the reporter-visible message version succeeded (deployment run 48269412404). The deployed `app.js` body now contains the administrator-entered note.
- The existing Notice screenshot was generated before this update; Firestore does not retroactively rewrite that previously created notice. The next moderation action creates a new notice containing the admin message.
## W8 Listings module — read-only tasks and offers — 9 December 2026

- Added a working Listings navigation item and Tasks & Offers overview card on the Admin Web dashboard.
- The module uses the existing verified-email and `admins/{uid}` access gate, then reads the top-level `tasks` and `offers` collections with `orderBy(createdAt, desc)` and `limit(50)`, using document-cursor pagination.
- Status and moderation filters are client-side over the loaded page; the module does not add compound filters or require a new composite index.
- Listing cards show title, document ID, owner display name, category, budget/price, listing status, moderation state, pin state, report count, created date, expiry date, and description.
- The Rules export provided by the owner was inspected: task and offer `get/list` allow verified/signed-in admins through the `marketIsAdmin()` branch. The new queries are not constrained to public moderation/status values, so administrators can review hidden/under-review/removed records as well.
- No student profiles, student email addresses, proposal subcollections, Market conversations, reporter data, or unrelated user records are queried.
- This increment is read-only: no task or offer updates, no moderation or pin actions, no counter changes, no audit-log writes, and no Firestore Rules or indexes changed.
- Added responsive layout, status/moderation filters, task/offer tabs, refresh, pagination, and static CI checks.
- Automated Admin Web checks and GitHub Pages deployment are pending final workflow confirmation. Live Firebase data loading still requires the owner to test the Listings page with the verified admin account.
- Final Listings verification: Admin Web static CI passed after switching the pagination marker test to fixed-string matching (run 48271991909). GitHub Pages deployment of the Listings workspace passed (run 48271376977).
- Ready for owner browser testing: sign in, open Listings, check Tasks and Offers tabs, status/moderation filters, Refresh and Load older listings. A `permission-denied` response or missing composite-index prompt should be captured; do not change Rules or indexes in response without a production-vs-source comparison.
## W8 Students module — read-only marketplace accounts — 9 December 2026

- Added a working Students navigation item and Student accounts overview card.
- The production Rules export was inspected: `marketProfiles` permits admin collection listing via `allow list: if marketIsAdmin()`. The same Rules show that `profiles` does not permit collection listing, so the Admin Web module deliberately does not query `profiles` or `studentIds`.
- After the existing verified-email and admins/{uid} checks, the page reads `marketProfiles` ordered by `updatedAt` descending, 50 records per page, using document-cursor pagination.
- Local filters include account status (active/suspended/banned), warning count (all/with/none), and account UID search.
- Cards display only UID, account status, warning count, suspension expiry, open-task count, active-offer count, account creation date and last-updated date.
- No student names, email addresses, public academic IDs, profile data, skill tags, blocked UID lists, notification preferences, proposals, conversations or support data are read.
- This increment is read-only: no warnings, suspensions, bans, restores, counters, listing changes, audit writes, Rules updates or index updates.
- Added responsive styling and CI checks for the Students view, `marketProfiles` query, sort order, pagination, filters and exclusion of identity-profile collection queries.
- Automated checks and Pages deployment pending final verification; the owner must then test the new Students screen with the verified admin login.
- Final Students verification: Admin Web static CI passed (run 48274787825) and the GitHub Pages build/deploy completed successfully (run 48274773908). The latest PR validation for the documentation-only follow-up is also running; the same Admin Web source revision has already passed static CI.
- Ready for owner browser testing: sign in, open Students, verify the account list, test status and warning filters, UID search, refresh, and Load older accounts. This verifies live data access; automated checks do not substitute for the account's live Firestore result.
## W8 Support & Appeals module — read-only inbox — 9 December 2026

- Added a working Support & appeals navigation item and dashboard module card.
- The uploaded production Firestore Rules were inspected. Support tickets and appeals share the top-level `support` collection; an appeal is a support document with `type == 'appeal'`. There is no separate top-level appeals collection in the inspected Rules block.
- The production `support` Rules permit verified users to get/list records where `userId` matches their UID or `marketIsAdmin()` is true. The new admin query is gated by the existing verified-email and `admins/{uid}` allowlist check.
- The page loads the 50 most recently updated support records first, ordered by `updatedAt` descending, using document-cursor pagination.
- Tabs separate All requests, Support tickets (type != appeal), and Appeals (type == appeal). A local status filter covers `open`, `replied`, and `resolved`.
- Cards show ticket ID, subject, request type, user UID, status, original body, optional related notice reference, created/updated dates, and existing replies (from/text/at). User identity profiles and emails are not fetched.
- The first increment is read-only: no support replies, ticket resolutions, appeal approvals/rejections, notice updates, audit log writes or profile counter changes.
- Added responsive styling, documentation and Admin Web CI contract checks. No Firestore Rules, indexes, Android source or production data changed.
- Final Admin Web CI and GitHub Pages deployment pending workflow confirmation; browser test with the verified admin account remains required.
- Final Support & Appeals verification: Admin Web static CI passed (run 48282767149) and GitHub Pages build/deploy passed (run 48282767018).
- Ready for owner browser testing: sign in, open Support & appeals, test All requests / Support tickets / Appeals tabs, status filter, conversation expansion, Refresh and Load older requests. A live permission-denied response must be investigated against the uploaded production Rules before any rule change.
## W8 Support & Appeals — detailed view and audited actions — 9 December 2026

- Extended the read-only inbox cards with an Open ticket / Review appeal action and a full detail dialog showing the original student message, UID, related notice, timestamps and all existing replies.
- Normal support tickets support Send reply and Resolve ticket actions. Replies append `{from: 'admin', text, at}`; resolution appends a final admin reply when the 20-reply limit permits. If the conversation is full, resolution still sends its final Notice message without adding a 21st reply.
- Appeal records (support documents with `type == 'appeal'`) have Approve appeal and Reject appeal actions. Both resolve the appeal record, record the distinct decision in adminLogs, and create the required `appeal_result` Notice with the exact title expected by production Rules.
- Normal support replies and resolutions use one transaction for support document update, immutable adminLogs record and `support_reply` student Notice. Resolution also updates `marketProfiles.openSupportTickets` and the `lastMutation` support/resolve marker in the same transaction.
- Appeal decisions use one transaction for support document status/pointers, immutable adminLogs record, required `appeal_result` Notice and the same support counter decrement.
- Audit action values match the uploaded production Rules: `reply_support_ticket`, `resolve_support_ticket`, `approve_appeal`, and `reject_appeal`; `targetType` is `support`, and `targetId` is the support ticket document ID.
- The transaction re-reads the current support document and checks status and owner UID before writes; stale actions are rejected. Firestore atomicity prevents a partial update if any required write is rejected.
- Messages entered in reply/resolve/appeal dialogs are student-visible in the Notice (and replies are also visible in the conversation); the UI clearly warns that these are public-to-student messages.
- No Firestore Rules/indexes, Android source, student identity profile data, support records, or production data were changed outside admin action execution. No Rules deploy occurred.
- Added Admin Web CI checks for detailed view, action controls, all four audit actions, Notice types, profile support-counter decrement and transaction writes. CI/deployment and live action test are pending final verification.
- Final audited Support action verification: Admin Web static CI passed (run 48284972773) and GitHub Pages build/deploy succeeded (run 48284972835).
- The deployed UI is ready for live testing with the verified admin account. Test a normal ticket reply first, confirm the reply appears in the student's conversation and a `support_reply` Notice is created; then test resolving another open ticket and verify the openSupportTickets counter decrements once. For appeals, verify both the `appeal_result` Notice and the `approve_appeal` or `reject_appeal` adminLog. Do not re-run a decision on a resolved ticket.
- Static CI confirms the app JavaScript and the transaction field/action contract. A real production transaction has not been run by the assistant; success still depends on the live support ticket and marketProfiles documents satisfying the uploaded Rules and counter invariants.
## Support action Permission Denied: self-owned admin test ticket — 9 December 2026

- Inspected the user's screenshot and matched the displayed Student UID `nJ8Gc9dDTrUqGfhOzyqFacFxSUx2` to the previously registered Admin allowlist UID.
- The uploaded production Firestore Rules use a ternary in `match /support/{ticketId}`: when `request.auth.uid == resource.data.userId`, the owner/student update validator is selected first; only a different UID proceeds to `marketIsAdmin() && marketSupportAdminUpdateValid(...)`.
- The owner branch intentionally keeps status unchanged and permits only the student reply shape (`from == 'user'`, plus replies/updatedAt). It therefore rejects the admin transaction on a ticket owned by the currently signed-in admin account. This is expected security behaviour, not a missing adminLogs/Notice/index issue.
- Added an Admin Web guard: own-UID support records remain viewable, but reply/resolve/appeal action panels are hidden with a clear explanation. The action method also checks `initialTicket.userId === admin.uid` before any Firestore transaction, preventing an accidental denied write.
- The correct production admin action test is a genuine support/appeal record created by a different student's UID. No Rules change should be made to allow an admin to moderate their own record.

## Student-side support inbox confirmed — 9 December 2026

- The Android Market `MarketSupportActivity` already includes a `Your support requests` list populated by `MarketRepository.loadMySupportTickets()`.
- The student can tap a ticket to open a transcript with the original message, every reply with timestamps and sender labels (`You` / `U2U support`), and can send a student reply while the ticket is not resolved using `replyToOwnSupportTicket()`.
- This is an inbox/thread embedded in the Contact Support screen, not a separate standalone activity. It loads when the screen opens and reloads after the student replies; it is not a realtime listener. Reopen Contact Support to fetch a newer admin response.
- No duplicate student inbox was created and no Android source was changed in this Admin Web increment.
- Android source reviewed at commit `f9aa773f95e28fce9a73cdf63c2448f0c1d22e93`: `MarketSupportActivity.kt` and `MarketRepository.kt`.
- Final own-admin ticket guard verification: Admin Web static CI passed (run 48286553429); GitHub Pages deployment succeeded (run 48286553399).
- The guard is now live: a ticket whose userId matches the signed-in admin UID remains viewable but has its admin mutation panels hidden. The action handler independently rejects that case before opening a transaction.
- Test the admin workflow using a support ticket created from a different student account. On the student device, open Market → Contact support → Your support requests, then tap the ticket to read the transcript. The student inbox fetches on screen open; leave and reopen Contact support to fetch a new admin reply.
## W8 Market Settings module — audited configuration — 9 December 2026

- Added a working Market settings navigation item and dashboard card.
- The page reads the current `config/market` document only after the existing verified-email and `admins/{uid}` authorization check.
- Editable fields match the published production Rules and app `MarketConfig` model: announcement (`text`, `active`, nullable `until` timestamp), `blockedWords` (maximum 300 strings) and `rankWeights` (`newness`, `rating`, `match`, non-negative numeric values totaling exactly 100).
- Ranking controls currently use whole-number percentage inputs from 0–100 and require the three values to sum to exactly 100.
- The five Marketplace limits are displayed read-only because the uploaded production Rules hard-code them: openTasks=3, proposalsPerDay=10, proposalsPerTask=15, activeOffers=5, reportsToHide=3. No UI control can change these values.
- Every save re-reads `config/market` in a transaction, checks the `lastAuditLogId` pointer for stale edits, updates the exact allowed top-level fields plus a new audit pointer, and creates an `adminLogs` record with action `update_market_config`, targetType `config`, targetId `market`, reason, note and server timestamp.
- The full current `limits` map is copied into the saved config to preserve unknown nested fields. No default config is auto-created if the document is missing/invalid.
- Config update and audit record are in one transaction; any Rules rejection prevents partial success.
- No Firestore Rules, Firestore indexes, Android source, student data, login/session logic, chat, Nearby, listing records or support records were changed by this UI implementation. A save will intentionally change only the live config/market settings and create one adminLogs record.
- Added responsive styles, documentation and static CI checks for schema reads, allowed fields, fixed limits, audit transaction and stale-edit detection. Final static CI and Pages deployment pending verification.
- Final Market Settings verification: Admin Web static CI passed (run 48288438108; also confirmed on code/docs run 48288406985), and GitHub Pages build/deploy succeeded (run 48288393033).
- The deployed form has not been used to write production configuration by this implementation. The next live check is to sign in as the verified admin, open Market settings, and confirm the existing announcement, blocked words, ranking weights and locked limits load from config/market. Do not save a test change unless it is an intentional live configuration change.
- The config/market document must exist and match the expected schema; missing/invalid data intentionally blocks saving rather than applying fallback defaults. Actual live read/save success remains to be confirmed by the owner.
## W8 Audit Log module — read-only administrator history — 9 December 2026

- Added a working Audit log sidebar item and Audit history overview card.
- The uploaded production Rules export and branch Rules both confirm `adminLogs` allows `get,list` only when the user is verified and passes `marketIsAdmin()`. Update and delete are denied.
- The page reads the top-level `adminLogs` collection ordered by `createdAt` descending, 50 documents per page, with document-cursor pagination.
- Cards show audit document ID, administrator UID, action, target type, target ID, reason, note and creation timestamp.
- Added local search across loaded records and local Action / Target type filters. Filters do not add Firestore query constraints or require new composite indexes.
- Audit notes are rendered as literal text; there is no HTML interpretation. Records are expandable to review the admin note.
- The module is read-only: it has no create/update/delete methods and does not modify the target records described by each audit entry.
- No Firestore Rules, indexes, Android code, login/session, chat, Nearby, Market data, or existing audit records were changed.
- Added Admin Web CI checks for the audit panel, controls, `adminLogs` collection query, descending createdAt order, cursor pagination, and the admin-only Rules permission. Final static CI and Pages deployment pending verification.
- Final Audit Log verification: Admin Web static CI passed (run 48291581991; code revision also passed run 48291566671) and GitHub Pages build/deploy succeeded (run 48291566686).
- Ready for owner browser testing: sign in, open Audit log, verify newest records, search by admin UID/action/target/reason/note, filter by action and target type, expand administrator notes, refresh, and load older records. The module is read-only and does not mutate audit or target documents.
## W8 Listings moderation and pin management — 9 December 2026

- Extended the existing Tasks/Offers Listings page from read-only preview to an audited moderation workflow. Search and quick filters now include reported, under_review, hidden, pinned and removed, with listing status/moderation filters. Pages are 25 records and retain cursor pagination.
- Each card now has Manage listing. The detail dialog shows owner, owner UID, listing status, moderation, pin state and report count, and requires a 5–600 character student-visible action message.
- Supported actions are Hide (`moderation=hidden`), Restore/Approve (`moderation=ok`), soft Delete (`moderation=removed`), Pin and Unpin. The Firestore listing document is never hard-deleted.
- Soft Delete clears the listing's pinned flag in the same transaction to free its pin slot. Removed records have a 30-day restore window in the Admin UI. Soft removal is offered for offers only while status is active; the uploaded production Rules do not provide a restore transition for paused/expired offers, so the UI does not expose a soft delete that could strand them.
- Every action re-reads the listing and verifies its owner, status, moderation and pinned state are unchanged; stale admin screens are rejected.
- Each action updates only the allowed moderation/pinned fields, updatedAt and audit/notice pointers. The same transaction creates an immutable adminLogs record using `moderate_task` or `moderate_offer` with targetType task/offer and the listing ID, plus the owner Notice with matching relatedType/relatedId. Hide/soft-delete use a `removal` Notice with canAppeal=true; restore/pin/unpin use `activity`. The typed note is visible in the Notice and retained in the audit log.
- When an open task or active offer is deactivated/restored, the same transaction updates the owner's `marketProfiles.openTasks` / `activeOffers` counter with the matching `lastMutation` (`moderate_deactivate` / `moderate_restore`). The implementation handles the published suspension-hide special case where a suspended/banned profile has already released its counter slot.
- Counter planning is transaction-local so retries cannot carry a stale counter decision across Firestore transaction callback attempts.
- Pin count is checked across both tasks and offers before Pin; a fourth pin is blocked by the Admin UI as required by the project spec. The uploaded production Rules do not enforce a pin cap, so this is a client-side limit and concurrent admin sessions can theoretically race. No Rules change was made.
- No Firestore Rules, indexes, Android source, login/session, chat, Nearby, student identity data or existing listing records were changed during implementation. Live listing writes happen only after an admin explicitly chooses an action and confirms it in the dialog.
- Updated README, responsive styling and Admin Web static CI assertions. Final CI and Pages deployment pending verification.
- Final Listings moderation verification: Admin Web static CI passed on the deployed revision (run 48297753481). GitHub Pages build and deploy both passed on the same revision (run 48297753309).
- Ready for owner browser testing: use an unpinned public listing to test Pin then Unpin (unless the combined 3-pin UI limit is already full). For status moderation, choose a genuine listing whose current status displays an available Hide/Restore/soft Delete action. Enter a 5–600 character owner-visible note. Confirm the corresponding Notice and `moderate_task` / `moderate_offer` adminLogs record; confirm the owner counter changes only where expected.
- No listing action has been executed against production data by the assistant. The live transaction and student Notice are pending the owner-admin test. PR #4 remains draft and unmerged.