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
  runTransaction,
  serverTimestamp,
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
const decisionDialog = document.querySelector("#decision-dialog");
const decisionForm = document.querySelector("#decision-form");
const decisionTitle = document.querySelector("#decision-title");
const decisionSummary = document.querySelector("#decision-summary");
const decisionNote = document.querySelector("#decision-note");
const decisionMessage = document.querySelector("#decision-message");
const confirmDecisionButton = document.querySelector("#confirm-decision");
const cancelDecisionButton = document.querySelector("#cancel-decision");

const REPORT_PAGE_SIZE = 50;
const REPORT_TRANSITIONS = {
  open: [{ status: "under_review", label: "Start review" }],
  under_review: [
    { status: "action_taken", label: "Mark action taken" },
    { status: "dismissed", label: "Dismiss report" }
  ]
};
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
let pendingDecision = null;
let decisionSubmitting = false;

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

function getAvailableReportDecisions(report) {
  return REPORT_TRANSITIONS[report.status] || [];
}

function openDecisionDialog(reportId, nextStatus) {
  if (!adminAuthorized || !decisionDialog || typeof decisionDialog.showModal !== "function") {
    setReportsMessage("The moderation dialog is unavailable in this browser. Refresh and try again.", "error");
    return;
  }

  const report = reportsCache.find((item) => item.id === reportId);
  const transition = report && getAvailableReportDecisions(report).find((item) => item.status === nextStatus);
  if (!report || !transition) {
    setReportsMessage("This report has already moved to another status. Refresh reports before deciding.", "error");
    return;
  }

  pendingDecision = {
    reportId,
    expectedStatus: report.status,
    nextStatus
  };

  decisionTitle.textContent = transition.label;
  decisionSummary.textContent =
    `Change ${humanizeReportValue(report.targetType)} report ${report.id} from ${humanizeReportValue(report.status)} to ${humanizeReportValue(nextStatus)}? Your message will be shown to the reporting student and saved in the administrator audit log.`;
  decisionNote.value = "";
  decisionMessage.textContent = "";
  decisionMessage.dataset.kind = "info";
  confirmDecisionButton.disabled = false;
  cancelDecisionButton.disabled = false;
  confirmDecisionButton.textContent = "Confirm decision";
  decisionDialog.showModal();
  decisionNote.focus();
}

function createReportDecisionActions(report) {
  const actions = document.createElement("div");
  actions.className = "report-actions";

  const decisions = getAvailableReportDecisions(report);
  if (decisions.length === 0) {
    const closed = document.createElement("span");
    closed.className = "report-final-note";
    closed.textContent = "No further status changes available";
    actions.append(closed);
    return actions;
  }

  decisions.forEach((decision) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = decision.status === "dismissed"
      ? "report-action-button report-action-muted"
      : "report-action-button";
    button.textContent = decision.label;
    button.dataset.reportId = report.id;
    button.dataset.decisionStatus = decision.status;
    actions.append(button);
  });

  return actions;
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

  card.append(header, details, createReportDecisionActions(report));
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

function setDecisionMessage(message, kind = "error") {
  decisionMessage.textContent = message;
  decisionMessage.dataset.kind = kind;
}

async function submitReportDecision(event) {
  event.preventDefault();
  if (decisionSubmitting || !pendingDecision) return;

  const admin = auth?.currentUser;
  if (!adminAuthorized || !admin || !admin.emailVerified || !db) {
    setDecisionMessage("Administrator verification is no longer active. Sign in again before deciding.", "error");
    return;
  }

  const note = decisionNote.value.trim();
  if (note.length < 5 || note.length > 600) {
    setDecisionMessage("Enter an audit note between 5 and 600 characters.", "error");
    decisionNote.focus();
    return;
  }

  const decision = { ...pendingDecision };
  decisionSubmitting = true;
  decisionNote.disabled = true;
  cancelDecisionButton.disabled = true;
  confirmDecisionButton.disabled = true;
  confirmDecisionButton.textContent = "Saving decision…";
  setDecisionMessage("Saving the status change and audit record together…", "info");

  try {
    await admin.getIdToken(true);

    const reportRef = doc(db, "reports", decision.reportId);
    const auditRef = doc(collection(db, "adminLogs"));

    await runTransaction(db, async (transaction) => {
      const reportSnapshot = await transaction.get(reportRef);
      if (!reportSnapshot.exists()) {
        throw new Error("REPORT_NOT_FOUND");
      }

      const currentReport = reportSnapshot.data();
      if (currentReport.status !== decision.expectedStatus) {
        throw new Error("REPORT_STATUS_CHANGED");
      }

      const allowedTransition = (REPORT_TRANSITIONS[currentReport.status] || [])
        .some((item) => item.status === decision.nextStatus);
      if (!allowedTransition) {
        throw new Error("REPORT_TRANSITION_NOT_ALLOWED");
      }

      if (
        typeof currentReport.reporterId !== "string" ||
        currentReport.reporterId.length === 0 ||
        decision.reportId.length > 150
      ) {
        throw new Error("REPORT_TARGET_INVALID");
      }

      // The published Firestore Rules require the report status, audit record,
      // and reporter activity notice to be created together in one transaction.
      const noticeRef = doc(collection(db, "users", currentReport.reporterId, "notices"));

      transaction.update(reportRef, {
        status: decision.nextStatus,
        lastAuditLogId: auditRef.id,
        lastAdminNoticeId: noticeRef.id
      });
      transaction.set(auditRef, {
        adminId: admin.uid,
        action: "set_report_status",
        targetType: "report",
        targetId: decision.reportId,
        reason: `${currentReport.status} -> ${decision.nextStatus}`,
        note: `Report ID: ${decision.reportId}\nAdmin note: ${note}`,
        createdAt: serverTimestamp()
      });
      transaction.set(noticeRef, {
        type: "activity",
        title: "Your report status was updated",
        body: `An administrator changed your report status to ${humanizeReportValue(decision.nextStatus)}.\n\nMessage from administrator: ${note}`,
        relatedType: "report",
        relatedId: decision.reportId,
        read: false,
        createdAt: serverTimestamp(),
        canAppeal: false,
        appealed: false
      });
    });

    const cachedReport = reportsCache.find((item) => item.id === decision.reportId);
    if (cachedReport) cachedReport.status = decision.nextStatus;
    renderReports();
    decisionDialog.close();
    setReportsMessage("Decision saved, audit record created, and message sent to the reporting student.", "success");
  } catch (error) {
    console.error("Report moderation decision failed:", error);
    let message = "The decision could not be saved. No partial change was committed. Refresh reports and try again.";
    if (error?.code === "permission-denied") {
      message = "Firestore Rules rejected the report status, audit record, or reporter notice. No partial change was committed. Refresh reports; the published Rules require all three documents in the same transaction.";
    } else if (error?.message === "REPORT_NOT_FOUND") {
      message = "This report no longer exists. Refresh the report list.";
    } else if (error?.message === "REPORT_STATUS_CHANGED") {
      message = "Another administrator changed this report first. Refresh the report list before deciding.";
    } else if (error?.message === "REPORT_TRANSITION_NOT_ALLOWED") {
      message = "This status transition is not available. Refresh reports and review the current status.";
    } else if (error?.message === "REPORT_TARGET_INVALID") {
      message = "The report target details are invalid, so the decision was not recorded.";
    }
    setDecisionMessage(message, "error");
  } finally {
    decisionSubmitting = false;
    decisionNote.disabled = false;
    cancelDecisionButton.disabled = false;
    confirmDecisionButton.disabled = false;
    confirmDecisionButton.textContent = "Confirm decision";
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
reportsList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-report-id][data-decision-status]");
  if (!button || !reportsList.contains(button)) return;
  openDecisionDialog(button.dataset.reportId, button.dataset.decisionStatus);
});
decisionForm.addEventListener("submit", submitReportDecision);
cancelDecisionButton.addEventListener("click", () => decisionDialog.close());
decisionDialog.addEventListener("close", () => {
  pendingDecision = null;
  decisionForm.reset();
  decisionNote.disabled = false;
  cancelDecisionButton.disabled = false;
  confirmDecisionButton.disabled = false;
  confirmDecisionButton.textContent = "Confirm decision";
  decisionMessage.textContent = "";
});
refreshReportsButton.addEventListener("click", () => void loadReports(true));
loadOlderReportsButton.addEventListener("click", () => void loadReports(false));

document.querySelector("#denied-signout").addEventListener("click", signOutAdmin);
document.querySelector("#sidebar-signout").addEventListener("click", signOutAdmin);
