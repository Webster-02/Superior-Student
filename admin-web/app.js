import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  startAfter
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

const firebaseConfig = window.SUPERIOR_FIREBASE_CONFIG ?? {};
const requiredConfigKeys = ["apiKey", "authDomain", "projectId", "appId", "messagingSenderId"];
const hasFirebaseConfig = requiredConfigKeys.every((key) =>
  typeof firebaseConfig[key] === "string" && firebaseConfig[key].trim().length > 0
);

const loginView = document.querySelector("#login-view");
const deniedView = document.querySelector("#denied-view");
const dashboardView = document.querySelector("#dashboard-view");
const overviewContent = document.querySelector("#overview-content");
const reportsPanel = document.querySelector("#reports-panel");
const setupNotice = document.querySelector("#setup-notice");
const loginForm = document.querySelector("#login-form");
const loginButton = document.querySelector("#login-button");
const authMessage = document.querySelector("#auth-message");
const deniedMessage = document.querySelector("#denied-message");
const adminEmail = document.querySelector("#admin-email");
const adminUid = document.querySelector("#admin-uid");
const overviewNav = document.querySelector("#overview-nav");
const reportsNav = document.querySelector("#reports-nav");
const sideNav = document.querySelector(".side-nav");
const openReportsModule = document.querySelector("#open-reports-module");
const backToOverview = document.querySelector("#back-to-overview");
const reportStatusFilter = document.querySelector("#report-status-filter");
const refreshReportsButton = document.querySelector("#refresh-reports");
const loadOlderReportsButton = document.querySelector("#load-older-reports");
const reportsCount = document.querySelector("#reports-count");
const reportsMessage = document.querySelector("#reports-message");
const reportsList = document.querySelector("#reports-list");

const REPORT_PAGE_SIZE = 50;
const REPORT_REASONS = {
  graded_work: "Graded work",
  scam: "Scam",
  spam: "Spam",
  abusive: "Abusive content",
  erp_login: "ERP login issue",
  other: "Other"
};

let auth = null;
let db = null;
let authObserverStarted = false;
let checkingUid = null;
let adminAuthorized = false;
let reportsLoaded = false;
let reportsLoading = false;
let reportsLoadRequest = 0;
let reportsCursor = null;
let reportsHaveMore = false;
let reportsCache = [];

function showView(view) {
  loginView.hidden = view !== "login";
  deniedView.hidden = view !== "denied";
  dashboardView.hidden = view !== "dashboard";
}

function showDashboardSection(section) {
  const showReports = section === "reports";
  overviewContent.hidden = showReports;
  reportsPanel.hidden = !showReports;
  overviewNav.classList.toggle("active", !showReports);
  reportsNav.classList.toggle("active", showReports);

  if (showReports && !reportsLoaded && !reportsLoading) {
    void loadReports(true);
  }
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
  if (error?.code === "permission-denied") {
    return "Firestore denied this request. Confirm the signed-in account is verified and allowlisted as an administrator.";
  }

  switch (error?.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "The email or password is incorrect.";
    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";
    case "auth/network-request-failed":
    case "unavailable":
      return "Network connection failed. Check your internet and retry.";
    case "auth/operation-not-allowed":
      return "Email/password sign-in is not enabled for this Firebase project.";
    default:
      return "Sign-in or administrator verification failed. Check the Firebase setup and try again.";
  }
}

async function verifyAdminAccess(user) {
  adminAuthorized = false;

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

  adminAuthorized = true;
  reportsLoaded = false;
  reportsCache = [];
  reportsCursor = null;
  reportsHaveMore = false;
  adminEmail.textContent = user.email || "Verified administrator";
  adminUid.textContent = `UID: ${user.uid}`;
  showView("dashboard");
  showDashboardSection("overview");
}

function startAuthObserver() {
  if (authObserverStarted) return;
  authObserverStarted = true;

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      checkingUid = null;
      adminAuthorized = false;
      reportsLoaded = false;
      reportsCache = [];
      reportsCursor = null;
      reportsHaveMore = false;
      reportsList.replaceChildren();
      reportsCount.textContent = "Not loaded yet";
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
      adminAuthorized = false;
      showView("denied");
      deniedMessage.textContent = firebaseErrorMessage(error);
    } finally {
      setLoginBusy(false);
    }
  });
}

function setReportsMessage(message, kind = "info") {
  reportsMessage.textContent = message;
  reportsMessage.dataset.kind = kind;
  reportsMessage.hidden = !message;
}

function formatReportDate(value) {
  let date = null;
  if (value && typeof value.toDate === "function") {
    date = value.toDate();
  } else if (value instanceof Date) {
    date = value;
  } else if (typeof value === "string" || typeof value === "number") {
    date = new Date(value);
  }

  if (!date || Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

function humanizeReportValue(value) {
  if (typeof value !== "string" || !value.trim()) return "Not provided";
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function createReportField(label, value, extraClass = "") {
  const field = document.createElement("div");
  field.className = `report-field ${extraClass}`.trim();

  const fieldLabel = document.createElement("span");
  fieldLabel.className = "report-field-label";
  fieldLabel.textContent = label;

  const fieldValue = document.createElement("strong");
  fieldValue.className = "report-field-value";
  fieldValue.textContent = value;

  field.append(fieldLabel, fieldValue);
  return field;
}

function createReportCard(report) {
  const card = document.createElement("article");
  card.className = "report-card";

  const header = document.createElement("div");
  header.className = "report-card-header";

  const headingGroup = document.createElement("div");
  headingGroup.className = "report-card-heading";

  const title = document.createElement("h3");
  title.textContent = `${humanizeReportValue(report.targetType)} report`;

  const reportId = document.createElement("p");
  reportId.className = "report-document-id";
  reportId.textContent = report.id || "Report ID unavailable";
  headingGroup.append(title, reportId);

  const status = document.createElement("span");
  const statusValue = typeof report.status === "string" ? report.status : "unknown";
  status.className = `report-status status-${statusValue.replace(/[^a-z_]/g, "")}`;
  status.textContent = humanizeReportValue(statusValue);
  header.append(headingGroup, status);

  const details = document.createElement("div");
  details.className = "report-fields";
  details.append(
    createReportField("Target ID", typeof report.targetId === "string" ? report.targetId : "Not provided"),
    createReportField("Reporter UID", typeof report.reporterId === "string" ? report.reporterId : "Not provided"),
    createReportField("Reason", REPORT_REASONS[report.reason] || humanizeReportValue(report.reason)),
    createReportField("Submitted", formatReportDate(report.createdAt))
  );

  card.append(header, details);
  return card;
}

function renderReports() {
  const selectedStatus = reportStatusFilter.value;
  const visibleReports = selectedStatus === "all"
    ? reportsCache
    : reportsCache.filter((report) => report.status === selectedStatus);

  reportsList.replaceChildren();
  visibleReports.forEach((report) => reportsList.append(createReportCard(report)));

  reportsCount.textContent = `Showing ${visibleReports.length} of ${reportsCache.length} loaded reports`;
  loadOlderReportsButton.hidden = !reportsHaveMore;

  if (reportsCache.length === 0 && reportsLoaded) {
    setReportsMessage("No Market reports were found.", "empty");
  } else if (reportsCache.length > 0 && visibleReports.length === 0) {
    setReportsMessage("No loaded reports match this status. Load older reports or choose another status.", "empty");
  } else if (visibleReports.length > 0) {
    setReportsMessage("", "info");
  }
}

async function loadReports(reset = false) {
  if (!adminAuthorized || !auth?.currentUser || !db || reportsLoading) return;
  if (!reset && !reportsCursor) return;

  reportsLoading = true;
  const requestId = ++reportsLoadRequest;
  refreshReportsButton.disabled = true;
  loadOlderReportsButton.disabled = true;
  refreshReportsButton.querySelector("span:first-child").textContent = "Loading…";
  setReportsMessage(reset ? "Loading the latest Market reports…" : "Loading older reports…", "info");

  if (reset) {
    reportsCache = [];
    reportsCursor = null;
    reportsHaveMore = false;
    reportsLoaded = false;
    renderReports();
  }

  try {
    const constraints = [orderBy("createdAt", "desc"), limit(REPORT_PAGE_SIZE)];
    if (!reset && reportsCursor) constraints.push(startAfter(reportsCursor));

    const reportQuery = query(collection(db, "reports"), ...constraints);
    const snapshot = await getDocs(reportQuery);

    if (requestId !== reportsLoadRequest || !adminAuthorized) return;

    const page = snapshot.docs.map((document) => ({
      id: document.id,
      ...document.data()
    }));

    reportsCache = reset ? page : reportsCache.concat(page);
    reportsCursor = snapshot.docs.length > 0 ? snapshot.docs[snapshot.docs.length - 1] : reportsCursor;
    reportsHaveMore = snapshot.docs.length === REPORT_PAGE_SIZE;
    reportsLoaded = true;
    renderReports();

    if (reportsCache.length > 0) {
      setReportsMessage(`Loaded ${reportsCache.length} reports. Newest reports appear first.`, "success");
    } else {
      setReportsMessage("No Market reports were found.", "empty");
    }
  } catch (error) {
    console.error("Reports read failed:", error);
    const message = error?.code === "permission-denied"
      ? "Access denied by Firestore Rules. Confirm this account is a verified administrator and that the deployed Rules allow admin report reads."
      : "Reports could not be loaded. Check the network and try Refresh reports again.";
    setReportsMessage(message, "error");
  } finally {
    if (requestId === reportsLoadRequest) {
      reportsLoading = false;
      refreshReportsButton.disabled = false;
      loadOlderReportsButton.disabled = false;
      refreshReportsButton.querySelector("span:first-child").textContent = "Refresh reports";
      loadOlderReportsButton.textContent = "Load older reports";
    }
  }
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
    setAuthMessage("Firebase could not start. Check admin-web/firebase-config.public.js.");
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

sideNav.addEventListener("click", (event) => {
  const navButton = event.target.closest("button[data-section]");
  if (!navButton || !sideNav.contains(navButton)) return;

  showDashboardSection(navButton.dataset.section);
});

openReportsModule.addEventListener("click", () => showDashboardSection("reports"));
backToOverview.addEventListener("click", () => showDashboardSection("overview"));
reportStatusFilter.addEventListener("change", renderReports);
refreshReportsButton.addEventListener("click", () => void loadReports(true));
loadOlderReportsButton.addEventListener("click", () => void loadReports(false));

document.querySelector("#denied-signout").addEventListener("click", signOutAdmin);
document.querySelector("#sidebar-signout").addEventListener("click", signOutAdmin);
