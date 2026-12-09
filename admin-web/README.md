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

## Not included yet

- No Firebase Hosting configuration has been added.
- The Web app SDK configuration is present in `firebase-config.public.js`; this file contains no service-account credentials.
- Nothing has been deployed to Firebase.
- The dashboard cards are a navigation shell only. Data queries and administrator mutations will be implemented and tested as separate W8 steps.
- Firestore Rules, indexes, Android login/session code, chat, Nearby, and production data were not changed by this admin-web foundation.
