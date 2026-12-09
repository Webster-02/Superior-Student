# U2U Market Admin — first step

This directory contains the first W8 foundation: a browser-based administrator sign-in screen and a Firestore-backed administrator allowlist check.

## What this step does

- Signs in an existing Firebase Authentication user with email/password.
- Requires the Firebase user's email to be verified.
- Force-refreshes the Firebase ID token before checking access.
- Reads only `admins/{uid}` for the currently signed-in UID.
- Shows the admin workspace shell only when that document exists.
- Does not provide public registration.
- Does not read student records, listings, reports, support tickets or audit logs.
- Does not perform moderation, suspension, config changes or any Firestore writes.

The authorization check matches the current Firestore Rules contract:

- `marketVerified()` requires the Firebase token's `email_verified == true`.
- `marketIsAdmin()` checks that `admins/{request.auth.uid}` exists.
- `admins/{uid}` permits a user to get only their own admin document; client list/create/update/delete are denied.

## One-time Firebase setup

1. Open the existing Firebase project **pachattarpercent**.
2. Go to **Project settings → General → Your apps** and register a Web app, for example **Superior Student Admin Web**. Do not create a new Firebase project.
3. Copy that Web app's Firebase SDK configuration.
4. The Web app client configuration supplied for this project is already loaded by `index.html` from `firebase-config.public.js`. These are Firebase client identifiers, not Admin SDK credentials; Firebase documents that they are public by design. Do not add any service-account JSON or private key to this folder.
5. In **Authentication → Sign-in method**, confirm Email/Password is enabled. This screen uses an existing Firebase Authentication account; it does not create users.
6. In **Authentication → Users**, open the intended administrator account and confirm its email is verified. Copy its Firebase UID.
7. In **Firestore Database → Data**, create a document at `admins/{UID}`, using the exact UID as the document ID. A simple field such as `createdAt` (timestamp) and `role` (`admin`) is enough for the initial allowlist record. Create it through the trusted Firebase Console, not this web app; Firestore Rules deny client-side admin-document writes.

Do not grant administrator access by email address alone. The Rules authorize the UID document.

## Run locally

From the repository root:

```bash
python -m http.server 4173 --directory admin-web
```

Open `http://localhost:4173`. Use an existing verified Firebase Authentication account whose UID has an `admins/{uid}` document.

The browser needs internet access to load the pinned Firebase Web SDK modules. The registered Web app configuration is loaded automatically. If Firebase Authentication returns `auth/unauthorized-domain`, add `localhost` under Authentication → Settings → Authorized domains, then retry the local preview.

## Reports & moderation — read and moderation increments

The Reports page:

- Loads documents from the top-level `reports` collection after the existing verified-email and `admins/{uid}` checks pass.
- Orders reports by `createdAt` descending and loads 50 documents per page. **Load older reports** fetches the next page.
- Applies status filtering locally across reports already loaded, so the list does not require a new composite index.
- Displays the report document ID, target type and ID, reporter UID, reason, status, and creation time. It does not fetch reporter email addresses or open target records.

The moderation decision increment adds a limited, audited status workflow:

- `open` reports can move to `under_review`.
- `under_review` reports can move to `action_taken` or `dismissed`.
- `action_taken` and `dismissed` are terminal in this UI. No reopen control is provided.
- Every decision requires a 5–600 character admin note.
- A Firestore transaction re-reads the report, verifies its status has not changed since the admin opened the decision dialog, then updates the report's `status`, `lastAuditLogId`, and `lastAdminNoticeId` fields and creates both the `adminLogs` record and reporter activity notice together.
- The audit record follows the deployed Rules contract: `action: set_report_status`, `targetType: report`, `targetId: <report document ID>`, plus `adminId`, `reason`, `note`, and `createdAt`.
- The transaction creates the reporter notice at `users/{reporterId}/notices/{noticeId}` with `type: activity`, `relatedType: report`, `relatedId: <report document ID>`, `read: false`, `canAppeal: false`, `appealed: false`, and `createdAt`. The admin's entered message is included in the notice body and is therefore visible to the reporting student as well as saved in the audit log. The dialog tells admins this before submission; internal-only notes must not be entered there.
- If Rules reject either write, the transaction fails as a whole; the UI does not report a partial success.
- The page does not modify task, offer, student-profile or Market configuration documents.

No Firestore Rules, indexes, Android source, or production data are changed by this increment. The deployed project's existing Rules must include the verified-admin report status update and adminLogs create permissions for decisions to succeed.

## Listings — audited moderation and pin management

The Listings workspace reads the top-level `tasks` and `offers` collections only after verified-email and `admins/{uid}` checks pass.

- Loads 25 newest records per page, using `orderBy(createdAt, desc)` and document-cursor pagination.
- Tabs separate Tasks and Offers. Search scans loaded listing ID, title, category, description and owner display name. Filters include listing status, moderation status, and quick views for Reported, Under review, Hidden, Pinned and Removed.
- Cards show title, document ID, owner display name, category, budget or price, status, moderation state, pin state, report count, creation date, expiry date, and description.
- **Manage listing** opens the moderation dialog. Actions available depend on the record's current status:
  - **Hide listing**: sets `moderation: hidden`.
  - **Restore / Approve & publish**: sets `moderation: ok` when the existing Rules permit that transition.
  - **Delete listing (soft)**: sets `moderation: removed` and clears its pin so it no longer occupies one of the three pinned slots. No Firestore document is hard-deleted. A removed record can be restored through the Admin UI for 30 days from its removal timestamp. For offers, soft removal is offered only while status is `active`, because the published Rules do not provide an admin restore path for paused/expired offers.
  - **Pin / Unpin**: sets `pinned` true/false.
- Every action requires a 5–600 character student-visible message and uses one Firestore transaction. It re-reads the listing and checks that owner, status, moderation and pin state have not changed since the dialog opened.
- Every transaction updates the listing's moderation/pin fields plus `lastAuditLogId` and `lastAdminNoticeId`, creates the matching `adminLogs` entry (`moderate_task` or `moderate_offer`), and creates an owner Notice (`removal` for hide/soft-remove; `activity` for restore/pin/unpin).
- When hide/remove deactivates an open task or active offer, the owner's `marketProfiles.openTasks` or `activeOffers` counter is decremented in that same transaction with the appropriate `lastMutation`. Restore increments the counter only when the existing per-student slot limit allows it. Already-released/suspended cases follow the published Rules.
- The message is included in the student-visible Notice body and the administrator audit note. Internal-only content must not be entered in the message field.
- **Pin limit:** the UI counts all pinned Tasks and Offers together and blocks a fourth pin with a fresh preflight check immediately before the action. The currently published Firestore Rules do not enforce this cap, so this is an Admin UI guard rather than a server-side Rules guarantee. A concurrent action in another admin session could race because no server-side pin counter is part of the published Rules.
- The page does not read student identity profiles or email addresses, proposals, conversations, private chats or reporter data. It never accesses the existing U2U chat/Nearby engine.
- Filters and search apply locally to records already loaded; no extra composite index is introduced by this Listings page query.

The uploaded production Rules were inspected for the task/offer admin update validators, audit/Notice linkage and owner counter transitions. No Firestore Rules or index changes are part of this increment.
## Students — read-only marketplace account overview

The Students workspace:

- Reads the top-level `marketProfiles` collection only after the existing verified-email and `admins/{uid}` checks pass. The uploaded production Rules allow admins to list this collection through `marketIsAdmin()`.
- Loads the 50 most recently updated account records first, ordered by `updatedAt` descending, and uses document-cursor pagination for older accounts.
- Applies account-status, warning-count and UID search filters locally to records already loaded.
- Displays only the marketplace account UID, status (`active`, `suspended`, or `banned`), warning count, suspension expiry, open-task count, active-offer count, account creation date and last-updated date.
- Does not query `profiles`, `studentIds`, or other student identity collections. It does not fetch student names, email addresses, public academic IDs, profile details, settings, blocked UID lists, support records, proposals or conversations.
- Does not create warnings, suspend or ban accounts, restore accounts, change counters, or write audit records. This first Students increment is strictly read-only.
- Uses `updatedAt` ordering and client-side filters only; no new composite index is required by this query.

## Support & Appeals — detailed view and audited actions

The Support & Appeals workspace:

- Reads the top-level `support` collection after the existing verified-email and `admins/{uid}` allowlist checks pass. The uploaded production Rules allow verified admins to get/list support records through `marketIsAdmin()`.
- Normal support tickets and appeals share this collection. Appeals are documents whose `type` is `appeal`.
- Loads the 50 most recently updated records first, ordered by `updatedAt` descending, with document-cursor pagination.
- Provides All requests, Support tickets and Appeals tabs plus a local status filter (`open`, `replied`, `resolved`).
- Cards provide an **Open ticket** / **Review appeal** action. The detail view shows the full student message, UID, related notice, timestamps and complete reply history.
- Normal support tickets can be replied to or resolved. Replies append an `admin` message to the conversation and send a student Notice. Resolution also decrements the student's `marketProfiles.openSupportTickets` counter.
- Appeals can be approved or rejected. Both decisions resolve the appeal and send the corresponding `Appeal approved` / `Appeal rejected` Notice.
- Each action uses one Firestore transaction that re-reads the support record and checks its status has not changed. It updates the support record, creates the matching immutable `adminLogs` entry and student Notice; resolve/appeal decisions also update the marketplace support counter in the same transaction.
- Audit actions follow the published Rules contract: `reply_support_ticket`, `resolve_support_ticket`, `approve_appeal`, and `reject_appeal`, with `targetType: support` and the support document ID as `targetId`.
- Messages entered for replies, resolutions and appeal decisions are student-visible and also stored in the audit log. The UI warns admins before sending.
- The 20-reply Firestore limit is enforced in the UI; if a ticket already has 20 replies, the admin can still resolve it with a final Notice message.
- Does not query student identity profiles, email addresses, academic IDs, private settings or other unrelated collections.
- Uses an `updatedAt` ordering and page limit for the inbox; no new composite index is introduced by this query.

## Student-side support inbox

A student-side support inbox already exists inside the Market **Contact support** screen; a second inbox/activity is not required for admin replies:

- The screen has a **Your support requests** section showing the signed-in student's own tickets and current status.
- Tapping a request opens its conversation transcript: original student message plus all existing replies, labelled as student or U2U support, with timestamps.
- The student can reply while the ticket is not resolved. The app uses `replyToOwnSupportTicket` and the owner-scoped `support` update rules.
- The support list is fetched when the screen opens (and after the student sends a reply), rather than maintained as a Firestore realtime listener. Reopen the Contact support screen to fetch the latest admin reply.
- Source: `MarketSupportActivity.kt` and `MarketRepository.loadMySupportTickets/replyToOwnSupportTicket` in the Android Market branch.

## Admin-owned support ticket guard

The published Rules select the ticket-owner update path first when `request.auth.uid == resource.data.userId`. That path requires a student-authored reply, keeps the status unchanged, and allows only `replies` and `updatedAt` to change. Therefore an admin cannot perform the admin reply/resolve/appeal transaction on a ticket created by the same UID that is signed in as the admin.

The Admin Web now detects tickets where `ticket.userId == auth.currentUser.uid`, leaves them viewable, and hides admin action controls with an explanation. The transaction function also rejects this case before sending any Firestore write. To test admin actions, use a genuine support ticket created by a different student account; do not change production Rules to allow an admin to moderate their own ticket.

## Market Settings — audited configuration

The Market Settings workspace reads the single `config/market` document after the existing verified-email and `admins/{uid}` allowlist check.

Editable settings:

- **Announcement:** text (maximum 500 characters), active flag and optional expiry timestamp.
- **Blocked words:** one entry per line; blank lines are ignored and duplicate entries are removed on save; maximum 300 entries.
- **Ranking weights:** Newness, Rating and Match as whole-number percentages from 0 to 100; the three values must add up to exactly 100.

Rules-fixed settings (read-only):

- Open tasks per student: `3`
- Proposals per day: `10`
- Proposals per task: `15`
- Active offers per student: `5`
- Reports before listing hide: `3`

The published Rules hard-code these five values. The UI does not offer an edit control for them, and each save preserves the full existing `limits` map including unknown nested fields.

Saving uses one Firestore transaction:

- Re-reads `config/market` and checks its `lastAuditLogId` pointer has not changed since the form loaded.
- Writes exactly the allowed config fields plus a new `lastAuditLogId`.
- Creates an `adminLogs` document with `action: update_market_config`, `targetType: config`, `targetId: market`, a reason, a summary note and a server timestamp.
- A Rules rejection of either write fails the whole transaction; no partial configuration save is reported.
- No automatic default config is created if `config/market` is missing or invalid. The page stops and reports the issue rather than overwriting live settings with fallback defaults.

No Firestore Rules, indexes, Android source or student records are changed by the Admin Web settings module. A successful save intentionally changes the live Market configuration.

## Audit Log — read-only administrator activity history

The Audit Log workspace reads the top-level `adminLogs` collection only after the existing verified-email and `admins/{uid}` allowlist checks pass. The uploaded production Firestore Rules explicitly allow verified admins to get/list these records and deny updates/deletes.

- Loads the newest 50 records first using `orderBy(createdAt, desc)` and document-cursor pagination.
- Displays audit document ID, administrator UID, action, target type, target ID, reason, note and creation timestamp.
- Provides local search across loaded records, plus dynamically populated Action and Target type filters.
- Filters are applied locally and do not add compound Firestore query constraints or require new composite indexes.
- Audit notes are displayed as text (not interpreted as HTML) and can be expanded per record.
- The module is strictly read-only. It cannot create, edit or delete audit records and does not alter any target record.
- No separate collection or additional Rules are needed. No new index is introduced by this query.

## Deployment

- GitHub Pages publishes the `admin-web/` directory using `.github/workflows/deploy-admin-web-pages.yml`.
- Admin Web URL: https://webster-02.github.io/Superior-Student/
- The static site uses the existing Firebase Authentication and Firestore project; no custom server or Admin SDK service-account credential is included in the browser.
- The Web app SDK configuration remains in `firebase-config.public.js`; it contains client app identifiers, not private service-account credentials.
- Reports, Listings, Students, Support & Appeals, Market Settings and the read-only Audit Log are connected.
- Firestore Rules, indexes, Android login/session code, chat, Nearby, and production data were not changed by this admin-web foundation.
