import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  doc,
  getDoc,
  getFirestore
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = window.SUPERIOR_FIREBASE_CONFIG ?? {};
const requiredConfigKeys = ["apiKey", "authDomain", "projectId", "appId", "messagingSenderId"];
const hasFirebaseConfig = requiredConfigKeys.every((key) =>
  typeof firebaseConfig[key] === "string" && firebaseConfig[key].trim().length > 0
);

const loginView = document.querySelector("#login-view");
const deniedView = document.querySelector("#denied-view");
const dashboardView = document.querySelector("#dashboard-view");
const setupNotice = document.querySelector("#setup-notice");
const loginForm = document.querySelector("#login-form");
const loginButton = document.querySelector("#login-button");
const authMessage = document.querySelector("#auth-message");
const deniedMessage = document.querySelector("#denied-message");
const adminEmail = document.querySelector("#admin-email");
const adminUid = document.querySelector("#admin-uid");

let auth = null;
let db = null;
let authObserverStarted = false;
let checkingUid = null;

function showView(view) {
  loginView.hidden = view !== "login";
  deniedView.hidden = view !== "denied";
  dashboardView.hidden = view !== "dashboard";
}

function setAuthMessage(message, kind = "error") {
  authMessage.textContent = message;
  authMessage.style.color = kind === "success" ? "#4d7d45" : "#9b493d";
}

function setLoginBusy(busy) {
  loginButton.disabled = busy || !hasFirebaseConfig;
  loginButton.querySelector("span:first-child").textContent = busy ? "Signing in…" : "Sign in securely";
}

function firebaseErrorMessage(error) {
  switch (error?.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "The email or password is incorrect.";
    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";
    case "auth/network-request-failed":
      return "Network connection failed. Check your internet and retry.";
    case "auth/operation-not-allowed":
      return "Email/password sign-in is not enabled for this Firebase project.";
    case "permission-denied":
      return "Firestore denied the administrator check. Confirm the account is verified and its admins/{uid} document exists.";
    default:
      return "Sign-in or administrator verification failed. Check the Firebase setup and try again.";
  }
}

async function verifyAdminAccess(user) {
  if (!user.emailVerified) {
    showView("denied");
    deniedMessage.textContent = "This account's email is not verified. Verify it in Firebase Authentication, then sign in again.";
    return;
  }

  await user.getIdToken(true);
  const adminSnapshot = await getDoc(doc(db, "admins", user.uid));
  if (!adminSnapshot.exists()) {
    showView("denied");
    deniedMessage.textContent = "This Firebase UID is not allowlisted in admins/{uid}. Ask the project owner to add the admin document in Firebase Console.";
    return;
  }

  adminEmail.textContent = user.email || "Verified administrator";
  adminUid.textContent = `UID: ${user.uid}`;
  showView("dashboard");
}

function startAuthObserver() {
  if (authObserverStarted) return;
  authObserverStarted = true;

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      checkingUid = null;
      showView("login");
      setLoginBusy(false);
      return;
    }

    if (checkingUid === user.uid) return;
    checkingUid = user.uid;
    showView("login");
    setLoginBusy(true);
    setAuthMessage("Checking your verified account and administrator access…", "success");

    try {
      await verifyAdminAccess(user);
      if (dashboardView.hidden && deniedView.hidden) showView("login");
    } catch (error) {
      console.error("Admin access check failed:", error);
      showView("denied");
      deniedMessage.textContent = firebaseErrorMessage(error);
    } finally {
      setLoginBusy(false);
    }
  });
}

if (!hasFirebaseConfig) {
  setupNotice.hidden = false;
  setAuthMessage("Firebase Web app configuration is not set up yet.");
  setLoginBusy(false);
} else {
  try {
    const app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    startAuthObserver();
  } catch (error) {
    console.error("Firebase initialization failed:", error);
    setAuthMessage("Firebase could not start. Check admin-web/firebase-config.js.");
    setLoginBusy(false);
  }
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!hasFirebaseConfig || !auth) {
    setAuthMessage("Complete Firebase Web app configuration before signing in.");
    return;
  }

  const email = document.querySelector("#email").value.trim();
  const password = document.querySelector("#password").value;
  setLoginBusy(true);
  setAuthMessage("");

  try {
    await signInWithEmailAndPassword(auth, email, password);
    setAuthMessage("Credentials accepted. Verifying administrator access…", "success");
  } catch (error) {
    setAuthMessage(firebaseErrorMessage(error));
    setLoginBusy(false);
  }
});

async function signOutAdmin() {
  if (!auth) return;
  try {
    await signOut(auth);
    document.querySelector("#password").value = "";
    setAuthMessage("");
  } catch (error) {
    setAuthMessage(firebaseErrorMessage(error));
  }
}

document.querySelector("#denied-signout").addEventListener("click", signOutAdmin);
document.querySelector("#sidebar-signout").addEventListener("click", signOutAdmin);
