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
  startAfter,
  Timestamp,
  where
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
const listingsPanel = document.querySelector("#listings-panel");
const studentsPanel = document.querySelector("#students-panel");
const supportPanel = document.querySelector("#support-panel");
const marketSettingsPanel = document.querySelector("#market-settings-panel");
const auditPanel = document.querySelector("#audit-panel");
const setupNotice = document.querySelector("#setup-notice");
const loginForm = document.querySelector("#login-form");
const loginButton = document.querySelector("#login-button");
const authMessage = document.querySelector("#auth-message");
const deniedMessage = document.querySelector("#denied-message");
const adminEmail = document.querySelector("#admin-email");
const adminUid = document.querySelector("#admin-uid");
const overviewNav = document.querySelector("#overview-nav");
const reportsNav = document.querySelector("#reports-nav");
const listingsNav = document.querySelector("#listings-nav");
const studentsNav = document.querySelector("#students-nav");
const supportNav = document.querySelector("#support-nav");
const marketSettingsNav = document.querySelector("#market-settings-nav");
const auditNav = document.querySelector("#audit-nav");
const sideNav = document.querySelector(".side-nav");
const openReportsModule = document.querySelector("#open-reports-module");
const openListingsModule = document.querySelector("#open-listings-module");
const openStudentsModule = document.querySelector("#open-students-module");
const openSupportModule = document.querySelector("#open-support-module");
const openMarketSettingsModule = document.querySelector("#open-market-settings-module");
const openAuditModule = document.querySelector("#open-audit-module");
const backToOverview = document.querySelector("#back-to-overview");
const listingsBackToOverview = document.querySelector("#listings-back-to-overview");
const studentsBackToOverview = document.querySelector("#students-back-to-overview");
const supportBackToOverview = document.querySelector("#support-back-to-overview");
const marketSettingsBackToOverview = document.querySelector("#market-settings-back-to-overview");
const auditBackToOverview = document.querySelector("#audit-back-to-overview");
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
const listingTabs = [...document.querySelectorAll("[data-listing-type]")];
const listingSearch = document.querySelector("#listing-search");
const listingQuickFilter = document.querySelector("#listing-quick-filter");
const listingStatusFilter = document.querySelector("#listing-status-filter");
const listingModerationFilter = document.querySelector("#listing-moderation-filter");
const refreshListingsButton = document.querySelector("#refresh-listings");
const loadOlderListingsButton = document.querySelector("#load-older-listings");
const listingsCount = document.querySelector("#listings-count");
const listingsMessage = document.querySelector("#listings-message");
const listingsList = document.querySelector("#listings-list");
const listingActionDialog = document.querySelector("#listing-action-dialog");
const closeListingActionButton = document.querySelector("#close-listing-action");
const listingActionTitle = document.querySelector("#listing-action-title");
const listingActionId = document.querySelector("#listing-action-id");
const listingActionMeta = document.querySelector("#listing-action-meta");
const listingActionPolicy = document.querySelector("#listing-action-policy");
const listingActionMessage = document.querySelector("#listing-action-message");
const listingActionButtons = document.querySelector("#listing-action-buttons");
const listingActionStatus = document.querySelector("#listing-action-status");
const studentSearch = document.querySelector("#student-search");
const studentStatusFilter = document.querySelector("#student-status-filter");
const studentWarningFilter = document.querySelector("#student-warning-filter");
const refreshStudentsButton = document.querySelector("#refresh-students");
const loadOlderStudentsButton = document.querySelector("#load-older-students");
const studentsCount = document.querySelector("#students-count");
const studentsMessage = document.querySelector("#students-message");
const studentsList = document.querySelector("#students-list");
const supportTabs = [...document.querySelectorAll("[data-support-type]")];
const supportStatusFilter = document.querySelector("#support-status-filter");
const refreshSupportButton = document.querySelector("#refresh-support");
const loadOlderSupportButton = document.querySelector("#load-older-support");
const supportCount = document.querySelector("#support-count");
const supportMessage = document.querySelector("#support-message");
const supportList = document.querySelector("#support-list");
const supportDetailDialog = document.querySelector("#support-detail-dialog");
const closeSupportDetailButton = document.querySelector("#close-support-detail");
const supportDetailTitle = document.querySelector("#support-detail-title");
const supportDetailId = document.querySelector("#support-detail-id");
const supportDetailMeta = document.querySelector("#support-detail-meta");
const supportOwnerWarning = document.querySelector("#support-owner-warning");
const supportDetailBody = document.querySelector("#support-detail-body");
const supportDetailReplies = document.querySelector("#support-detail-replies");
const supportTicketActions = document.querySelector("#support-ticket-actions");
const supportAdminReply = document.querySelector("#support-admin-reply");
const sendSupportReplyButton = document.querySelector("#send-support-reply");
const resolveSupportTicketButton = document.querySelector("#resolve-support-ticket");
const supportReplyHint = document.querySelector("#support-reply-hint");
const appealActions = document.querySelector("#appeal-actions");
const appealDecisionNote = document.querySelector("#appeal-decision-note");
const approveAppealButton = document.querySelector("#approve-appeal");
const rejectAppealButton = document.querySelector("#reject-appeal");
const supportActionMessage = document.querySelector("#support-action-message");
const marketSettingsForm = document.querySelector("#market-settings-form");
const settingsAnnouncementText = document.querySelector("#settings-announcement-text");
const settingsAnnouncementActive = document.querySelector("#settings-announcement-active");
const settingsAnnouncementUntil = document.querySelector("#settings-announcement-until");
const settingsBlockedWords = document.querySelector("#settings-blocked-words");
const settingsBlockedCount = document.querySelector("#settings-blocked-count");
const settingsWeightNewness = document.querySelector("#settings-weight-newness");
const settingsWeightRating = document.querySelector("#settings-weight-rating");
const settingsWeightMatch = document.querySelector("#settings-weight-match");
const settingsWeightTotal = document.querySelector("#settings-weight-total");
const settingsLimitsGrid = document.querySelector("#settings-limits-grid");
const marketSettingsMessage = document.querySelector("#market-settings-message");
const refreshMarketSettingsButton = document.querySelector("#refresh-market-settings");
const saveMarketSettingsButton = document.querySelector("#save-market-settings");
const auditSearch = document.querySelector("#audit-search");
const auditActionFilter = document.querySelector("#audit-action-filter");
const auditTargetFilter = document.querySelector("#audit-target-filter");
const refreshAuditButton = document.querySelector("#refresh-audit");
const loadOlderAuditButton = document.querySelector("#load-older-audit");
const auditCount = document.querySelector("#audit-count");
const auditMessage = document.querySelector("#audit-message");
const auditList = document.querySelector("#audit-list");

const REPORT_PAGE_SIZE = 50;
const LISTING_PAGE_SIZE = 25;
const STUDENT_PAGE_SIZE = 50;
const SUPPORT_PAGE_SIZE = 50;
const AUDIT_PAGE_SIZE = 50;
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
let activeListingType = "tasks";
let listingsLoading = false;
let listingsLoadRequest = 0;
let activeListingActionTarget = null;
let listingActionBusy = false;
let listingPinnedCount = null;
const listingsCache = { tasks: [], offers: [] };
const listingsCursors = { tasks: null, offers: null };
const listingsLoaded = { tasks: false, offers: false };
const listingsHaveMore = { tasks: false, offers: false };
let studentsLoading = false;
let studentsLoadRequest = 0;
let studentsCache = [];
let studentsCursor = null;
let studentsLoaded = false;
let studentsHaveMore = false;
let activeSupportType = "all";
let supportLoading = false;
let supportLoadRequest = 0;
let supportCache = [];
let supportCursor = null;
let supportLoaded = false;
let supportHaveMore = false;
let marketSettingsLoaded = false;
let marketSettingsLoading = false;
let marketSettingsSaving = false;
let marketSettingsLoadRequest = 0;
let marketSettingsBaseAuditLogId = null;
let marketSettingsOriginal = null;
let auditLoading = false;
let auditLoadRequest = 0;
let auditCache = [];
let auditCursor = null;
let auditLoaded = false;
let auditHaveMore = false;
let activeSupportTicketId = null;
let supportActionBusy = false;
let pendingDecision = null;
let decisionSubmitting = false;

function showView(view) {
  loginView.hidden = view !== "login";
  deniedView.hidden = view !== "denied";
  dashboardView.hidden = view !== "dashboard";
}

function showDashboardSection(section) {
  const showReports = section === "reports";
  const showListings = section === "listings";
  const showStudents = section === "students";
  const showSupport = section === "support";
  const showMarketSettings = section === "market-settings";
  const showAudit = section === "audit";
  overviewContent.hidden = showReports || showListings || showStudents || showSupport || showMarketSettings || showAudit;
  reportsPanel.hidden = !showReports;
  listingsPanel.hidden = !showListings;
  studentsPanel.hidden = !showStudents;
  supportPanel.hidden = !showSupport;
  marketSettingsPanel.hidden = !showMarketSettings;
  auditPanel.hidden = !showAudit;
  overviewNav.classList.toggle("active", !showReports && !showListings && !showStudents && !showSupport && !showMarketSettings && !showAudit);
  reportsNav.classList.toggle("active", showReports);
  listingsNav.classList.toggle("active", showListings);
  studentsNav.classList.toggle("active", showStudents);
  supportNav.classList.toggle("active", showSupport);
  marketSettingsNav.classList.toggle("active", showMarketSettings);
  auditNav.classList.toggle("active", showAudit);

  if (showReports && !reportsLoaded && !reportsLoading) {
    void loadReports(true);
  }
  if (showListings && !listingsLoaded[activeListingType] && !listingsLoading) {
    void loadListings(true);
  }
  if (showStudents && !studentsLoaded && !studentsLoading) {
    void loadStudents(true);
  }
  if (showSupport && !supportLoaded && !supportLoading) {
    void loadSupport(true);
  }
  if (showMarketSettings && !marketSettingsLoaded && !marketSettingsLoading) {
    void loadMarketSettings();
  }
  if (showAudit && !auditLoaded && !auditLoading) {
    void loadAudit(true);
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
  resetListingsState();
  resetStudentsState();
  resetSupportState();
  resetMarketSettingsState();
  resetAuditState();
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
      resetListingsState();
      listingsList.replaceChildren();
      listingsCount.textContent = "Not loaded yet";
      resetStudentsState();
      studentsList.replaceChildren();
      studentsCount.textContent = "Not loaded yet";
      resetSupportState();
      supportList.replaceChildren();
      supportCount.textContent = "Not loaded yet";
      resetMarketSettingsState();
      marketSettingsMessage.textContent = "Sign in as an administrator to load Market settings.";
      saveMarketSettingsButton.disabled = true;
      resetAuditState();
      auditList.replaceChildren();
      auditCount.textContent = "Not loaded yet";
      auditSearch.value = "";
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

function setListingsMessage(message, kind = "info") {
  listingsMessage.textContent = message;
  listingsMessage.dataset.kind = kind;
  listingsMessage.hidden = !message;
}

function setStudentsMessage(message, kind = "info") {
  studentsMessage.textContent = message;
  studentsMessage.dataset.kind = kind;
  studentsMessage.hidden = !message;
}

function setSupportMessage(message, kind = "info") {
  supportMessage.textContent = message;
  supportMessage.dataset.kind = kind;
  supportMessage.hidden = !message;
}

function setMarketSettingsMessage(message, kind = "info") {
  marketSettingsMessage.textContent = message;
  marketSettingsMessage.dataset.kind = kind;
  marketSettingsMessage.hidden = !message;
}

function setAuditMessage(message, kind = "info") {
  auditMessage.textContent = message;
  auditMessage.dataset.kind = kind;
  auditMessage.hidden = !message;
}

function resetAuditState() {
  auditLoading = false;
  auditLoadRequest += 1;
  auditCache = [];
  auditCursor = null;
  auditLoaded = false;
  auditHaveMore = false;
  auditSearch.value = "";
  auditActionFilter.replaceChildren(new Option("All actions", "all"));
  auditTargetFilter.replaceChildren(new Option("All targets", "all"));
  refreshAuditButton.disabled = false;
  loadOlderAuditButton.disabled = false;
}

function resetMarketSettingsState() {
  marketSettingsLoaded = false;
  marketSettingsLoading = false;
  marketSettingsSaving = false;
  marketSettingsBaseAuditLogId = null;
  marketSettingsOriginal = null;
  marketSettingsLoadRequest += 1;
  settingsAnnouncementText.value = "";
  settingsAnnouncementActive.checked = false;
  settingsAnnouncementUntil.value = "";
  settingsBlockedWords.value = "";
  settingsWeightNewness.value = "";
  settingsWeightRating.value = "";
  settingsWeightMatch.value = "";
  settingsBlockedCount.textContent = "0 / 300";
  settingsWeightTotal.textContent = "Total: 0%";
  saveMarketSettingsButton.disabled = true;
  refreshMarketSettingsButton.disabled = false;
}

function marketLimitsMatchRules(limits) {
  return Number.isInteger(limits?.openTasks) && limits.openTasks === 3 &&
    Number.isInteger(limits?.proposalsPerDay) && limits.proposalsPerDay === 10 &&
    Number.isInteger(limits?.proposalsPerTask) && limits.proposalsPerTask === 15 &&
    Number.isInteger(limits?.activeOffers) && limits.activeOffers === 5 &&
    Number.isInteger(limits?.reportsToHide) && limits.reportsToHide === 3;
}

function resetSupportState() {
  supportCache = [];
  supportCursor = null;
  supportLoaded = false;
  supportHaveMore = false;
}

function resetStudentsState() {
  studentsCache = [];
  studentsCursor = null;
  studentsLoaded = false;
  studentsHaveMore = false;
}

function resetListingsState() {
  listingsCache.tasks = [];
  listingsCache.offers = [];
  listingsCursors.tasks = null;
  listingsCursors.offers = null;
  listingsLoaded.tasks = false;
  listingsLoaded.offers = false;
  listingsHaveMore.tasks = false;
  listingsHaveMore.offers = false;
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

function updateListingStatusOptions() {
  const currentValue = listingStatusFilter.value;
  const options = activeListingType === "tasks"
    ? [
        ["all", "All statuses"],
        ["open", "Open"],
        ["assigned", "Assigned"],
        ["completed", "Completed"],
        ["cancelled", "Cancelled"],
        ["expired", "Expired"]
      ]
    : [
        ["all", "All statuses"],
        ["active", "Active"],
        ["paused", "Paused"],
        ["expired", "Expired"],
        ["removed", "Removed"]
      ];

  listingStatusFilter.replaceChildren();
  options.forEach(([value, label]) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = label;
    listingStatusFilter.append(option);
  });
  listingStatusFilter.value = options.some(([value]) => value === currentValue)
    ? currentValue
    : "all";
}

function formatListingAmount(listing, type) {
  if (type === "tasks") {
    if (listing.budgetType === "free") return "Free";
    if (listing.budgetType === "negotiable") return "Negotiable";
    return typeof listing.budgetAmount === "number"
      ? String(listing.budgetAmount)
      : humanizeReportValue(listing.budgetType);
  }

  if (listing.priceType === "free") return "Free";
  if (listing.priceType === "swap") return "Swap";
  return typeof listing.priceAmount === "number"
    ? String(listing.priceAmount)
    : humanizeReportValue(listing.priceType);
}

function createListingField(label, value) {
  const field = document.createElement("div");
  field.className = "listing-field";
  const caption = document.createElement("span");
  caption.className = "report-field-label";
  caption.textContent = label;
  const content = document.createElement("strong");
  content.className = "report-field-value";
  content.textContent = value;
  field.append(caption, content);
  return field;
}

function createListingCard(listing, type) {
  const card = document.createElement("article");
  card.className = "report-card listing-card";

  const header = document.createElement("div");
  header.className = "report-card-header";
  const heading = document.createElement("div");
  heading.className = "report-card-heading";

  const title = document.createElement("h3");
  title.textContent = typeof listing.title === "string" && listing.title.trim()
    ? listing.title
    : "Untitled listing";
  const id = document.createElement("p");
  id.className = "report-document-id";
  id.textContent = listing.id;
  heading.append(title, id);

  const status = document.createElement("span");
  const statusValue = typeof listing.status === "string" ? listing.status : "unknown";
  status.className = `report-status status-${statusValue.replace(/[^a-z_]/g, "")}`;
  status.textContent = humanizeReportValue(statusValue);
  header.append(heading, status);

  const chips = document.createElement("div");
  chips.className = "listing-chips";
  const moderation = document.createElement("span");
  const moderationValue = typeof listing.moderation === "string" ? listing.moderation : "unknown";
  moderation.className = `report-status status-${moderationValue.replace(/[^a-z_]/g, "")}`;
  moderation.textContent = `Moderation: ${humanizeReportValue(moderationValue)}`;
  chips.append(moderation);

  const pinned = document.createElement("span");
  pinned.className = "listing-flag";
  pinned.textContent = listing.pinned === true ? "Pinned" : "Not pinned";
  chips.append(pinned);

  const description = document.createElement("p");
  description.className = "listing-description";
  description.textContent = typeof listing.description === "string" && listing.description.trim()
    ? listing.description
    : "No description provided.";

  const ownerName = type === "tasks" ? listing.posterName : listing.sellerName;
  const fields = document.createElement("div");
  fields.className = "report-fields listing-fields";
  fields.append(
    createListingField("Owner", typeof ownerName === "string" ? ownerName : "Not provided"),
    createListingField("Category", typeof listing.category === "string" ? listing.category : "Not provided"),
    createListingField(type === "tasks" ? "Budget" : "Price", formatListingAmount(listing, type)),
    createListingField("Reports", typeof listing.reportCount === "number" ? String(listing.reportCount) : "0"),
    createListingField("Created", formatReportDate(listing.createdAt)),
    createListingField("Expires", formatReportDate(listing.expiresAt))
  );

  const actions = document.createElement("div");
  actions.className = "listing-card-actions";
  const manageButton = document.createElement("button");
  manageButton.type = "button";
  manageButton.className = "primary-button listing-manage-button";
  manageButton.dataset.listingType = type;
  manageButton.dataset.listingId = listing.id;
  manageButton.textContent = "Manage listing";
  actions.append(manageButton);

  card.append(header, chips, description, fields, actions);
  return card;
}

function renderListings() {
  const records = listingsCache[activeListingType];
  const selectedStatus = listingStatusFilter.value;
  const selectedModeration = listingModerationFilter.value;
  const selectedQuick = listingQuickFilter.value;
  const search = listingSearch.value.trim().toLowerCase();
  const visible = records.filter((listing) => {
    const owner = activeListingType === "tasks" ? listing.posterName : listing.sellerName;
    const searchText = [listing.id, listing.title, listing.category, listing.description, owner]
      .filter((value) => typeof value === "string")
      .join(" ").toLowerCase();
    return (!search || searchText.includes(search)) &&
      (selectedStatus === "all" || listing.status === selectedStatus) &&
      (selectedModeration === "all" || listing.moderation === selectedModeration) &&
      (selectedQuick === "all" ||
        (selectedQuick === "reported" && Number(listing.reportCount) > 0) ||
        (selectedQuick === "under_review" && listing.moderation === "under_review") ||
        (selectedQuick === "hidden" && listing.moderation === "hidden") ||
        (selectedQuick === "pinned" && listing.pinned === true) ||
        (selectedQuick === "removed" && listing.moderation === "removed"));
  });

  listingsList.replaceChildren();
  visible.forEach((listing) => listingsList.append(createListingCard(listing, activeListingType)));
  listingsCount.textContent = `Showing ${visible.length} of ${records.length} loaded ${activeListingType}`;
  loadOlderListingsButton.hidden = !listingsHaveMore[activeListingType];

  if (records.length === 0 && listingsLoaded[activeListingType]) {
    setListingsMessage(`No ${activeListingType} were found.`, "empty");
  } else if (records.length > 0 && visible.length === 0) {
    setListingsMessage("No loaded listings match these filters. Load older listings or choose another filter.", "empty");
  } else if (visible.length > 0) {
    setListingsMessage("", "info");
  }
}

async function loadListings(reset = false) {
  if (!adminAuthorized || !auth?.currentUser || !db || listingsLoading) return;
  const type = activeListingType;
  if (!reset && !listingsCursors[type]) return;

  listingsLoading = true;
  const requestId = ++listingsLoadRequest;
  refreshListingsButton.disabled = true;
  loadOlderListingsButton.disabled = true;
  refreshListingsButton.querySelector("span:first-child").textContent = "Loading…";
  setListingsMessage(reset ? `Loading latest ${type}…` : `Loading older ${type}…`, "info");

  if (reset) {
    listingsCache[type] = [];
    listingsCursors[type] = null;
    listingsHaveMore[type] = false;
    listingsLoaded[type] = false;
    renderListings();
  }

  try {
    const constraints = [orderBy("createdAt", "desc"), limit(LISTING_PAGE_SIZE)];
    if (!reset && listingsCursors[type]) constraints.push(startAfter(listingsCursors[type]));
    const listingQuery = query(collection(db, type), ...constraints);
    const snapshot = await getDocs(listingQuery);

    if (requestId !== listingsLoadRequest || !adminAuthorized || activeListingType !== type) return;

    const page = snapshot.docs.map((document) => ({
      id: document.id,
      ...document.data()
    }));

    listingsCache[type] = reset ? page : listingsCache[type].concat(page);
    if (snapshot.docs.length > 0) {
      listingsCursors[type] = snapshot.docs[snapshot.docs.length - 1];
    }
    listingsHaveMore[type] = snapshot.docs.length === LISTING_PAGE_SIZE;
    listingsLoaded[type] = true;
    renderListings();

    setListingsMessage(
      listingsCache[type].length > 0
        ? `Loaded ${listingsCache[type].length} ${type}. Newest listings appear first.`
        : `No ${type} were found.`,
      listingsCache[type].length > 0 ? "success" : "empty"
    );
  } catch (error) {
    console.error(`Admin ${type} query failed:`, error);
    const message = error?.code === "permission-denied"
      ? "Firestore Rules denied this listing query. Confirm the signed-in admin account is verified and allowlisted."
      : "Listings could not be loaded. Check the network and try Refresh listings again.";
    setListingsMessage(message, "error");
  } finally {
    if (requestId === listingsLoadRequest) {
      listingsLoading = false;
      refreshListingsButton.disabled = false;
      loadOlderListingsButton.disabled = false;
      refreshListingsButton.querySelector("span:first-child").textContent = "Refresh listings";
      if (listingsPanel && !listingsPanel.hidden && activeListingType !== type && !listingsLoaded[activeListingType]) {
        void loadListings(true);
      }
    }
  }
}

function listingOwnerUid(listing, type) {
  return type === "tasks" ? listing.posterId : listing.sellerId;
}

function listingOwnerName(listing, type) {
  return type === "tasks" ? listing.posterName : listing.sellerName;
}

function listingTimestampDate(value) {
  if (value && typeof value.toDate === "function") return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

function listingRemovedWithinRestoreWindow(listing) {
  const updated = listingTimestampDate(listing.updatedAt);
  return Boolean(updated && Date.now() - updated.getTime() <= 30 * 24 * 60 * 60 * 1000);
}

function canApplyListingAction(listing, type, action) {
  const moderation = listing.moderation;
  const status = listing.status;

  if (action === "pin") {
    return listing.pinned !== true && moderation === "ok" &&
      (type === "tasks" ? status === "open" : status === "active");
  }
  if (action === "unpin") return listing.pinned === true;

  if (action === "hide") {
    if (!["ok", "under_review"].includes(moderation)) return false;
    return type === "tasks" || status === "active";
  }

  if (action === "remove") {
    if (moderation === "removed") return false;
    if (type === "tasks") return true;
    return (status === "active" && ["ok", "under_review"].includes(moderation)) ||
      moderation === "hidden";
  }

  if (action === "restore") {
    if (moderation === "removed" && !listingRemovedWithinRestoreWindow(listing)) return false;
    if (moderation === "under_review") return true;
    if (!["hidden", "removed"].includes(moderation)) return false;
    return type === "tasks" || status === "active";
  }
  return false;
}

function getListingActionOptions(listing, type) {
  const actions = [];
  if (canApplyListingAction(listing, type, "hide")) {
    actions.push({ action: "hide", label: "Hide listing", tone: "warning" });
  }
  if (canApplyListingAction(listing, type, "restore")) {
    actions.push({
      action: "restore",
      label: listing.moderation === "under_review" ? "Approve & publish" : "Restore listing",
      tone: "primary"
    });
  }
  if (canApplyListingAction(listing, type, "remove")) {
    actions.push({ action: "remove", label: "Remove listing (soft)", tone: "danger" });
  }
  if (canApplyListingAction(listing, type, "pin")) {
    actions.push({ action: "pin", label: "Pin listing", tone: "secondary" });
  }
  if (canApplyListingAction(listing, type, "unpin")) {
    actions.push({ action: "unpin", label: "Unpin listing", tone: "secondary" });
  }
  return actions;
}

function setListingActionStatus(message, kind = "info") {
  listingActionStatus.textContent = message;
  listingActionStatus.dataset.kind = kind;
}

function appendListingActionField(label, value) {
  const field = document.createElement("div");
  field.className = "listing-field";
  const caption = document.createElement("span");
  caption.className = "report-field-label";
  caption.textContent = label;
  const content = document.createElement("strong");
  content.className = "report-field-value";
  content.textContent = value;
  field.append(caption, content);
  listingActionMeta.append(field);
}

function setListingActionBusy(busy) {
  listingActionBusy = busy;
  listingActionMessage.disabled = busy;
  closeListingActionButton.disabled = busy;
  listingActionButtons.querySelectorAll("button").forEach((button) => {
    button.disabled = busy || button.dataset.pinLimitBlocked === "true";
  });
}

function renderListingActionButtons(listing, type) {
  listingActionButtons.replaceChildren();
  const actions = getListingActionOptions(listing, type);

  if (actions.length === 0) {
    const empty = document.createElement("p");
    empty.className = "listing-action-empty";
    empty.textContent = "No moderation action is available for this listing's current state.";
    listingActionButtons.append(empty);
    return;
  }

  actions.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `listing-action-button listing-action-${item.tone}`;
    button.dataset.listingAction = item.action;
    button.textContent = item.label;
    if (item.action === "pin" && (listingPinnedCount === null || listingPinnedCount >= 3)) {
      button.disabled = true;
      button.dataset.pinLimitBlocked = "true";
      button.textContent = listingPinnedCount === null ? "Pin (limit check unavailable)" : "Pin limit reached (3)";
    }
    listingActionButtons.append(button);
  });
}

async function readPinnedListingCount() {
  const taskQuery = query(collection(db, "tasks"), where("pinned", "==", true), limit(4));
  const offerQuery = query(collection(db, "offers"), where("pinned", "==", true), limit(4));
  const [tasksSnapshot, offersSnapshot] = await Promise.all([
    getDocs(taskQuery),
    getDocs(offerQuery)
  ]);
  return tasksSnapshot.size + offersSnapshot.size;
}

function openListingActionDialog(listingId, type) {
  if (!adminAuthorized || listingActionDialog.open || typeof listingActionDialog.showModal !== "function") return;
  const listing = listingsCache[type]?.find((item) => item.id === listingId);
  if (!listing) {
    setListingsMessage("This listing is no longer in the loaded page. Refresh listings before managing it.", "error");
    return;
  }

  activeListingActionTarget = { id: listingId, type };
  listingPinnedCount = null;
  listingActionTitle.textContent = type === "tasks" ? "Manage task" : "Manage offer";
  listingActionId.textContent = listingId;
  listingActionMeta.replaceChildren();
  appendListingActionField("Owner", listingOwnerName(listing, type) || "Not provided");
  appendListingActionField("Owner UID", listingOwnerUid(listing, type) || "Not provided");
  appendListingActionField("Listing status", humanizeReportValue(listing.status));
  appendListingActionField("Moderation", humanizeReportValue(listing.moderation));
  appendListingActionField("Pinned", listing.pinned === true ? "Yes" : "No");
  appendListingActionField("Reports", String(Number(listing.reportCount) || 0));

  listingActionMessage.value = "";
  listingActionButtons.replaceChildren();
  listingActionPolicy.textContent = "Checking the combined task and offer pin count. Hide, remove and restore actions will be logged and a Notice will be sent to the owner.";
  setListingActionStatus("Checking pin limit…", "info");
  listingActionDialog.showModal();

  void readPinnedListingCount().then((count) => {
    if (!listingActionDialog.open ||
        activeListingActionTarget?.id !== listingId ||
        activeListingActionTarget?.type !== type) return;
    listingPinnedCount = count;
    listingActionPolicy.textContent = `Pinned listings: ${count >= 4 ? "3 or more" : count} / 3 across Tasks and Offers. The fourth pin is blocked by the Admin UI. Remove is a soft removal; it does not delete the Firestore document.`;
    renderListingActionButtons(listing, type);
    setListingActionStatus("Choose the action and enter a message for the listing owner.", "info");
  }).catch((error) => {
    console.error("Pinned listing count query failed:", error);
    if (!listingActionDialog.open ||
        activeListingActionTarget?.id !== listingId ||
        activeListingActionTarget?.type !== type) return;
    listingPinnedCount = null;
    listingActionPolicy.textContent = "Pinned count could not be checked. Pinning is disabled until the count can be verified. Other moderation actions remain available.";
    renderListingActionButtons(listing, type);
    setListingActionStatus("Could not verify the current pin count. Refresh or retry before pinning.", "error");
  });
}

function closeListingActionDialog() {
  if (listingActionBusy) return;
  listingActionDialog.close();
}

function listingCounterDelta(listing, type, action) {
  const activeModeration = ["ok", "under_review"].includes(listing.moderation);
  if (["hide", "remove"].includes(action) && activeModeration) {
    if (type === "tasks" && listing.status === "open") return -1;
    if (type === "offers" && listing.status === "active") return -1;
  }
  if (action === "restore" && ["hidden", "removed"].includes(listing.moderation)) {
    if (type === "tasks" && listing.status === "open") return 1;
    if (type === "offers" && listing.status === "active") return 1;
  }
  return 0;
}

async function performListingAction(action) {
  if (listingActionBusy || !activeListingActionTarget) return;
  const admin = auth?.currentUser;
  if (!adminAuthorized || !admin || !admin.emailVerified || !db) {
    setListingActionStatus("Administrator verification is no longer active. Sign in again.", "error");
    return;
  }

  const { id, type } = activeListingActionTarget;
  const listing = listingsCache[type]?.find((item) => item.id === id);
  if (!listing || !canApplyListingAction(listing, type, action)) {
    setListingActionStatus("This action is not allowed for the listing's current state. Refresh the list.", "error");
    return;
  }

  const note = listingActionMessage.value.trim();
  if (note.length < 5 || note.length > 600) {
    setListingActionStatus("Enter a message between 5 and 600 characters. This will be visible to the listing owner.", "error");
    listingActionMessage.focus();
    return;
  }

  const expected = {
    status: listing.status,
    moderation: listing.moderation,
    pinned: listing.pinned === true,
    ownerUid: listingOwnerUid(listing, type)
  };
  const ownerUid = listingOwnerUid(listing, type);
  if (typeof ownerUid !== "string" || ownerUid.trim().length === 0) {
    setListingActionStatus("The listing owner UID is missing. No action was attempted.", "error");
    return;
  }
  const targetType = type === "tasks" ? "task" : "offer";
  const plannedCounterDelta = listingCounterDelta(listing, type, action);
  const nextModeration = action === "hide" ? "hidden"
    : action === "remove" ? "removed"
      : action === "restore" ? "ok" : listing.moderation;
  const nextPinned = action === "pin" ? true
    : action === "unpin" || action === "remove" ? false
      : expected.pinned;

  const actionTitle = action === "hide" ? "Your listing was hidden"
    : action === "remove" ? "Your listing was removed"
      : action === "restore" ? "Your listing was restored"
        : action === "pin" ? "Your listing was pinned" : "Your listing was unpinned";
  const auditReason = action === "hide" ? "Admin hid listing"
    : action === "remove" ? "Admin removed listing"
      : action === "restore" ? "Admin restored listing"
        : action === "pin" ? "Admin pinned listing" : "Admin unpinned listing";
  const auditAction = type === "tasks" ? "moderate_task" : "moderate_offer";

  listingActionBusy = true;
  setListingActionBusy(true);
  setListingActionStatus("Saving listing, counter, audit record and student Notice atomically…", "info");

  try {
    await admin.getIdToken(true);

    const listingRef = doc(db, type, id);
    const auditRef = doc(collection(db, "adminLogs"));
    const noticeRef = doc(collection(db, "users", expected.ownerUid, "notices"));
    const profileRef = doc(db, "marketProfiles", expected.ownerUid);

    if (action === "pin") {
      const pinnedCountNow = await readPinnedListingCount();
      if (pinnedCountNow >= 3) throw new Error("PIN_LIMIT_REACHED");
    }

    await runTransaction(db, async (transaction) => {
      const listingSnapshot = await transaction.get(listingRef);
      if (!listingSnapshot.exists()) throw new Error("LISTING_NOT_FOUND");

      const current = listingSnapshot.data();
      if (
        current.status !== expected.status ||
        current.moderation !== expected.moderation ||
        (current.pinned === true) !== expected.pinned ||
        listingOwnerUid(current, type) !== expected.ownerUid
      ) throw new Error("LISTING_CHANGED");

      const canStillApply = {
        ...current,
        id,
        posterId: current.posterId,
        sellerId: current.sellerId
      };
      if (!canApplyListingAction(canStillApply, type, action)) {
        throw new Error("LISTING_ACTION_INVALID");
      }

      let profileSnapshot = null;
      let profileData = null;
      let nextCounter = null;
      let counterDeltaForCommit = plannedCounterDelta;
      let counterKey = type === "tasks" ? "openTasks" : "activeOffers";
      let profileStatus = null;

      if (counterDeltaForCommit !== 0 || (action === "hide" && ["ok", "under_review"].includes(current.moderation) &&
          ((type === "tasks" && current.status === "open") || (type === "offers" && current.status === "active")))) {
        profileSnapshot = await transaction.get(profileRef);
        if (!profileSnapshot.exists()) throw new Error("LISTING_PROFILE_NOT_FOUND");
        profileData = profileSnapshot.data();
        const count = profileData[counterKey];
        profileStatus = profileData.status;

        if (counterDeltaForCommit === -1 && (!Number.isInteger(count) || count <= 0)) {
          const suspensionAlreadyReleased = action === "hide" &&
            ["suspended", "banned"].includes(profileStatus) && count === 0;
          if (!suspensionAlreadyReleased) throw new Error("LISTING_COUNTER_INVALID");
          counterDeltaForCommit = 0;
        } else if (counterDeltaForCommit === 1) {
          const limitValue = type === "tasks" ? 3 : 5;
          if (!Number.isInteger(count) || count >= limitValue) throw new Error("LISTING_COUNTER_LIMIT");
          nextCounter = count + 1;
        } else if (counterDeltaForCommit === -1) {
          nextCounter = count - 1;
        }
      }

      transaction.update(listingRef, {
        moderation: nextModeration,
        pinned: nextPinned,
        updatedAt: serverTimestamp(),
        lastAuditLogId: auditRef.id,
        lastAdminNoticeId: noticeRef.id
      });

      if (nextCounter !== null) {
        transaction.update(profileRef, {
          [counterKey]: nextCounter,
          lastMutation: {
            kind: type === "tasks" ? "task" : "offer",
            operation: counterDeltaForCommit < 0 ? "moderate_deactivate" : "moderate_restore",
            targetId: id,
            at: serverTimestamp()
          },
          updatedAt: serverTimestamp()
        });
      }

      const isRemoval = action === "hide" || action === "remove";
      transaction.set(auditRef, {
        adminId: admin.uid,
        action: auditAction,
        targetType,
        targetId: id,
        reason: auditReason,
        note,
        createdAt: serverTimestamp()
      });
      transaction.set(noticeRef, {
        type: isRemoval ? "removal" : "activity",
        title: actionTitle,
        body: note,
        relatedType: targetType,
        relatedId: id,
        read: false,
        createdAt: serverTimestamp(),
        canAppeal: isRemoval,
        appealed: false
      });
    });

    listing.moderation = nextModeration;
    listing.pinned = nextPinned;
    listing.updatedAt = new Date();
    listingActionDialog.close();
    activeListingActionTarget = null;
    listingPinnedCount = null;
    renderListings();
    const success = action === "hide" ? "Listing hidden; owner notified and audit record saved."
      : action === "remove" ? "Listing soft-removed; owner notified and audit record saved."
        : action === "restore" ? "Listing restored; owner notified and audit record saved."
          : action === "pin" ? "Listing pinned. The combined Tasks/Offers maximum of three has been checked."
            : "Listing unpinned; owner notified and audit record saved.";
    setListingsMessage(success, "success");
  } catch (error) {
    console.error("Listing moderation action failed:", error);
    let message = "The listing action failed. No partial changes were committed. Refresh the listing and try again.";
    if (error?.code === "permission-denied") {
      message = "Published Firestore Rules rejected the listing, owner counter, audit record or student Notice. No partial changes were committed.";
    } else if (error?.message === "LISTING_NOT_FOUND") {
      message = "This listing no longer exists. Refresh the Listings page.";
    } else if (error?.message === "LISTING_CHANGED") {
      message = "Another administrator changed this listing first. Refresh it before taking action.";
    } else if (error?.message === "LISTING_ACTION_INVALID") {
      message = "The selected action is no longer valid for this listing's current state. Refresh the page.";
    } else if (error?.message === "LISTING_PROFILE_NOT_FOUND" || error?.message === "LISTING_COUNTER_INVALID") {
      message = "The owner's Market counter is missing or inconsistent. No moderation change was committed.";
    } else if (error?.message === "LISTING_COUNTER_LIMIT") {
      message = type === "tasks"
        ? "The owner already has three open-task slots in use. This task cannot be restored until a slot is available."
        : "The owner already has five active offers. This offer cannot be restored until a slot is available.";
    } else if (error?.message === "PIN_LIMIT_REACHED") {
      listingPinnedCount = 3;
      message = "Three listings are already pinned across Tasks and Offers. Unpin one before pinning another.";
    }
    setListingActionStatus(message, "error");
  } finally {
    listingActionBusy = false;
    if (listingActionDialog.open) {
      setListingActionBusy(false);
      const current = listingsCache[type]?.find((item) => item.id === id);
      if (current) renderListingActionButtons(current, type);
    }
  }
}

function selectListingType(type) {
  if (!["tasks", "offers"].includes(type)) return;
  activeListingType = type;
  listingTabs.forEach((tab) => {
    const selected = tab.dataset.listingType === type;
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
  });
  updateListingStatusOptions();
  renderListings();
  if (!listingsLoaded[type] && !listingsLoading) {
    void loadListings(true);
  }
}

function createStudentField(label, value) {
  const field = document.createElement("div");
  field.className = "listing-field";

  const caption = document.createElement("span");
  caption.className = "report-field-label";
  caption.textContent = label;

  const content = document.createElement("strong");
  content.className = "report-field-value";
  content.textContent = value;

  field.append(caption, content);
  return field;
}

function createStudentCard(student) {
  const card = document.createElement("article");
  card.className = "report-card student-card";

  const header = document.createElement("div");
  header.className = "report-card-header";

  const heading = document.createElement("div");
  heading.className = "report-card-heading";

  const title = document.createElement("h3");
  title.textContent = "Marketplace account";

  const uid = document.createElement("p");
  uid.className = "report-document-id";
  uid.textContent = student.uid || student.id;
  heading.append(title, uid);

  const statusValue = typeof student.status === "string" ? student.status : "unknown";
  const status = document.createElement("span");
  status.className = `report-status status-${statusValue.replace(/[^a-z_]/g, "")}`;
  status.textContent = humanizeReportValue(statusValue);
  header.append(heading, status);

  const warningCount = typeof student.warnings === "number" ? student.warnings : 0;
  const warningChip = document.createElement("span");
  warningChip.className = warningCount > 0 ? "report-status status-under_review" : "listing-flag";
  warningChip.textContent = warningCount === 1 ? "1 warning" : `${warningCount} warnings`;

  const suspension = student.suspendedUntil
    ? formatReportDate(student.suspendedUntil)
    : "Not suspended";

  const fields = document.createElement("div");
  fields.className = "report-fields student-fields";
  fields.append(
    createStudentField("Warnings", String(warningCount)),
    createStudentField("Suspended until", suspension),
    createStudentField("Open tasks", typeof student.openTasks === "number" ? String(student.openTasks) : "0"),
    createStudentField("Active offers", typeof student.activeOffers === "number" ? String(student.activeOffers) : "0"),
    createStudentField("Account created", formatReportDate(student.createdAt)),
    createStudentField("Last updated", formatReportDate(student.updatedAt))
  );

  const chips = document.createElement("div");
  chips.className = "listing-chips";
  chips.append(warningChip);

  card.append(header, chips, fields);
  return card;
}

function renderStudents() {
  const search = studentSearch.value.trim().toLowerCase();
  const selectedStatus = studentStatusFilter.value;
  const selectedWarnings = studentWarningFilter.value;

  const visible = studentsCache.filter((student) => {
    const uid = String(student.uid || student.id || "").toLowerCase();
    const warnings = typeof student.warnings === "number" ? student.warnings : 0;
    return (!search || uid.includes(search)) &&
      (selectedStatus === "all" || student.status === selectedStatus) &&
      (selectedWarnings === "all" ||
        (selectedWarnings === "with" && warnings > 0) ||
        (selectedWarnings === "none" && warnings === 0));
  });

  studentsList.replaceChildren();
  visible.forEach((student) => studentsList.append(createStudentCard(student)));
  studentsCount.textContent = `Showing ${visible.length} of ${studentsCache.length} loaded accounts`;
  loadOlderStudentsButton.hidden = !studentsHaveMore;

  if (studentsCache.length === 0 && studentsLoaded) {
    setStudentsMessage("No marketplace accounts were found.", "empty");
  } else if (studentsCache.length > 0 && visible.length === 0) {
    setStudentsMessage("No loaded accounts match these filters. Load older accounts or adjust the search.", "empty");
  } else if (visible.length > 0) {
    setStudentsMessage("", "info");
  }
}

async function loadStudents(reset = false) {
  if (!adminAuthorized || !auth?.currentUser || !db || studentsLoading) return;
  if (!reset && !studentsCursor) return;

  studentsLoading = true;
  const requestId = ++studentsLoadRequest;
  refreshStudentsButton.disabled = true;
  loadOlderStudentsButton.disabled = true;
  refreshStudentsButton.querySelector("span:first-child").textContent = "Loading…";
  setStudentsMessage(reset ? "Loading marketplace accounts…" : "Loading older accounts…", "info");

  if (reset) {
    studentsCache = [];
    studentsCursor = null;
    studentsHaveMore = false;
    studentsLoaded = false;
    renderStudents();
  }

  try {
    const constraints = [orderBy("updatedAt", "desc"), limit(STUDENT_PAGE_SIZE)];
    if (!reset && studentsCursor) constraints.push(startAfter(studentsCursor));

    const studentQuery = query(collection(db, "marketProfiles"), ...constraints);
    const snapshot = await getDocs(studentQuery);

    if (requestId !== studentsLoadRequest || !adminAuthorized) return;

    const page = snapshot.docs.map((document) => ({
      id: document.id,
      ...document.data()
    }));

    studentsCache = reset ? page : studentsCache.concat(page);
    if (snapshot.docs.length > 0) {
      studentsCursor = snapshot.docs[snapshot.docs.length - 1];
    }
    studentsHaveMore = snapshot.docs.length === STUDENT_PAGE_SIZE;
    studentsLoaded = true;
    renderStudents();

    setStudentsMessage(
      studentsCache.length > 0
        ? `Loaded ${studentsCache.length} marketplace accounts. Most recently updated appear first.`
        : "No marketplace accounts were found.",
      studentsCache.length > 0 ? "success" : "empty"
    );
  } catch (error) {
    console.error("Admin marketplace accounts query failed:", error);
    const message = error?.code === "permission-denied"
      ? "Firestore Rules denied the marketplace accounts query. The signed-in account must pass the admin allowlist check."
      : "Marketplace accounts could not be loaded. Check the network and try Refresh accounts again.";
    setStudentsMessage(message, "error");
  } finally {
    if (requestId === studentsLoadRequest) {
      studentsLoading = false;
      refreshStudentsButton.disabled = false;
      loadOlderStudentsButton.disabled = false;
      refreshStudentsButton.querySelector("span:first-child").textContent = "Refresh accounts";
    }
  }
}

function createSupportReply(reply, index) {
  const item = document.createElement("article");
  item.className = "support-reply";

  const header = document.createElement("div");
  header.className = "support-reply-header";

  const author = document.createElement("strong");
  author.textContent = reply?.from === "admin" ? "Administrator" : reply?.from === "user" ? "Student" : "Reply";
  const date = document.createElement("span");
  date.textContent = formatReportDate(reply?.at);
  header.append(author, date);

  const message = document.createElement("p");
  message.textContent = typeof reply?.text === "string" ? reply.text : "Message unavailable.";

  item.append(header, message);
  return item;
}

function createSupportCard(ticket) {
  const card = document.createElement("article");
  card.className = "report-card support-card";

  const header = document.createElement("div");
  header.className = "report-card-header";

  const heading = document.createElement("div");
  heading.className = "report-card-heading";

  const subject = document.createElement("h3");
  subject.textContent = typeof ticket.subject === "string" && ticket.subject.trim()
    ? ticket.subject
    : "Support request";

  const id = document.createElement("p");
  id.className = "report-document-id";
  id.textContent = ticket.id || "Request ID unavailable";
  heading.append(subject, id);

  const statusValue = typeof ticket.status === "string" ? ticket.status : "unknown";
  const status = document.createElement("span");
  status.className = `report-status status-${statusValue.replace(/[^a-z_]/g, "")}`;
  status.textContent = humanizeReportValue(statusValue);
  header.append(heading, status);

  const chips = document.createElement("div");
  chips.className = "listing-chips";

  const type = document.createElement("span");
  type.className = "report-status status-under_review";
  type.textContent = ticket.type === "appeal"
    ? "Appeal"
    : `Support · ${humanizeReportValue(ticket.type)}`;
  chips.append(type);

  if (ticket.relatedType || ticket.relatedId) {
    const relation = document.createElement("span");
    relation.className = "listing-flag";
    relation.textContent = `Related: ${humanizeReportValue(ticket.relatedType)} · ${String(ticket.relatedId || "Not provided")}`;
    chips.append(relation);
  }

  const details = document.createElement("div");
  details.className = "support-body";
  const bodyLabel = document.createElement("span");
  bodyLabel.className = "report-field-label";
  bodyLabel.textContent = "Student message";
  const body = document.createElement("p");
  body.textContent = typeof ticket.body === "string" ? ticket.body : "Message unavailable.";
  details.append(bodyLabel, body);

  const meta = document.createElement("div");
  meta.className = "report-fields support-fields";
  meta.append(
    createListingField("Student UID", typeof ticket.userId === "string" ? ticket.userId : "Not provided"),
    createListingField("Request type", humanizeReportValue(ticket.type)),
    createListingField("Created", formatReportDate(ticket.createdAt)),
    createListingField("Last updated", formatReportDate(ticket.updatedAt))
  );

  const replies = Array.isArray(ticket.replies) ? ticket.replies : [];
  const conversation = document.createElement("details");
  conversation.className = "support-conversation";
  const summary = document.createElement("summary");
  summary.textContent = replies.length === 1 ? "1 conversation reply" : `${replies.length} conversation replies`;
  const replyList = document.createElement("div");
  replyList.className = "support-replies";
  replies.forEach((reply, index) => replyList.append(createSupportReply(reply, index)));
  if (replies.length === 0) {
    const empty = document.createElement("p");
    empty.className = "support-no-replies";
    empty.textContent = "No replies yet.";
    replyList.append(empty);
  }
  conversation.append(summary, replyList);

  const actions = document.createElement("div");
  actions.className = "support-card-actions";
  const openButton = document.createElement("button");
  openButton.type = "button";
  openButton.className = "primary-button support-open-button";
  openButton.dataset.supportId = ticket.id;
  openButton.textContent = ticket.type === "appeal" ? "Review appeal" : "Open ticket";
  actions.append(openButton);

  card.append(header, chips, details, meta, conversation, actions);
  return card;
}

function renderSupport() {
  const selectedStatus = supportStatusFilter.value;
  const visible = supportCache.filter((ticket) =>
    (activeSupportType === "all" ||
      (activeSupportType === "appeal" && ticket.type === "appeal") ||
      (activeSupportType === "ticket" && ticket.type !== "appeal")) &&
    (selectedStatus === "all" || ticket.status === selectedStatus)
  );

  supportList.replaceChildren();
  visible.forEach((ticket) => supportList.append(createSupportCard(ticket)));
  supportCount.textContent = `Showing ${visible.length} of ${supportCache.length} loaded requests`;
  loadOlderSupportButton.hidden = !supportHaveMore;

  if (supportCache.length === 0 && supportLoaded) {
    setSupportMessage("No support requests or appeals were found.", "empty");
  } else if (supportCache.length > 0 && visible.length === 0) {
    setSupportMessage("No loaded requests match these filters. Load older requests or adjust the filters.", "empty");
  } else if (visible.length > 0) {
    setSupportMessage("", "info");
  }
}

async function loadSupport(reset = false) {
  if (!adminAuthorized || !auth?.currentUser || !db || supportLoading) return;
  if (!reset && !supportCursor) return;

  supportLoading = true;
  const requestId = ++supportLoadRequest;
  refreshSupportButton.disabled = true;
  loadOlderSupportButton.disabled = true;
  refreshSupportButton.querySelector("span:first-child").textContent = "Loading…";
  setSupportMessage(reset ? "Loading support requests and appeals…" : "Loading older requests…", "info");

  if (reset) {
    supportCache = [];
    supportCursor = null;
    supportHaveMore = false;
    supportLoaded = false;
    renderSupport();
  }

  try {
    const constraints = [orderBy("updatedAt", "desc"), limit(SUPPORT_PAGE_SIZE)];
    if (!reset && supportCursor) constraints.push(startAfter(supportCursor));

    const supportQuery = query(collection(db, "support"), ...constraints);
    const snapshot = await getDocs(supportQuery);

    if (requestId !== supportLoadRequest || !adminAuthorized) return;

    const page = snapshot.docs.map((document) => ({
      id: document.id,
      ...document.data()
    }));

    supportCache = reset ? page : supportCache.concat(page);
    if (snapshot.docs.length > 0) {
      supportCursor = snapshot.docs[snapshot.docs.length - 1];
    }
    supportHaveMore = snapshot.docs.length === SUPPORT_PAGE_SIZE;
    supportLoaded = true;
    renderSupport();

    setSupportMessage(
      supportCache.length > 0
        ? `Loaded ${supportCache.length} requests. Most recently updated appear first.`
        : "No support requests or appeals were found.",
      supportCache.length > 0 ? "success" : "empty"
    );
  } catch (error) {
    console.error("Admin support query failed:", error);
    const message = error?.code === "permission-denied"
      ? "Firestore Rules denied the support inbox query. The signed-in admin must pass the verified-email and administrator checks."
      : "Support requests could not be loaded. Check the network and try Refresh requests again.";
    setSupportMessage(message, "error");
  } finally {
    if (requestId === supportLoadRequest) {
      supportLoading = false;
      refreshSupportButton.disabled = false;
      loadOlderSupportButton.disabled = false;
      refreshSupportButton.querySelector("span:first-child").textContent = "Refresh requests";
    }
  }
}

function setSupportActionMessage(message, kind = "info") {
  supportActionMessage.textContent = message;
  supportActionMessage.dataset.kind = kind;
}

function appendSupportDetailField(label, value) {
  const field = document.createElement("div");
  field.className = "listing-field";
  const fieldLabel = document.createElement("span");
  fieldLabel.className = "report-field-label";
  fieldLabel.textContent = label;
  const fieldValue = document.createElement("strong");
  fieldValue.className = "report-field-value";
  fieldValue.textContent = value;
  field.append(fieldLabel, fieldValue);
  supportDetailMeta.append(field);
}

function setSupportActionBusy(busy) {
  supportActionBusy = busy;
  supportAdminReply.disabled = busy;
  appealDecisionNote.disabled = busy;
  sendSupportReplyButton.disabled = busy;
  resolveSupportTicketButton.disabled = busy;
  approveAppealButton.disabled = busy;
  rejectAppealButton.disabled = busy;
  closeSupportDetailButton.disabled = busy;
  sendSupportReplyButton.textContent = busy ? "Sending…" : "Send reply";
  resolveSupportTicketButton.textContent = busy ? "Saving…" : "Resolve ticket";
}

function renderSupportDetail(ticket) {
  supportDetailTitle.textContent = ticket.subject || "Support request";
  supportDetailId.textContent = ticket.id;
  supportDetailMeta.replaceChildren();
  appendSupportDetailField("Student UID", ticket.userId || "Not provided");
  appendSupportDetailField("Type", humanizeReportValue(ticket.type));
  appendSupportDetailField("Status", humanizeReportValue(ticket.status));
  appendSupportDetailField("Created", formatReportDate(ticket.createdAt));
  appendSupportDetailField("Last updated", formatReportDate(ticket.updatedAt));
  if (ticket.relatedType || ticket.relatedId) {
    appendSupportDetailField("Related notice", `${humanizeReportValue(ticket.relatedType)} · ${ticket.relatedId || "Not provided"}`);
  }
  supportDetailBody.textContent = ticket.body || "Message unavailable.";
  supportDetailReplies.replaceChildren();

  const replies = Array.isArray(ticket.replies) ? ticket.replies : [];
  if (replies.length === 0) {
    const empty = document.createElement("p");
    empty.className = "support-no-replies";
    empty.textContent = "No replies yet.";
    supportDetailReplies.append(empty);
  } else {
    replies.forEach((reply, index) => supportDetailReplies.append(createSupportReply(reply, index)));
  }

  const isAppeal = ticket.type === "appeal";
  const isResolved = ticket.status === "resolved";
  const isOwnAdminTicket = Boolean(auth?.currentUser?.uid) &&
    ticket.userId === auth.currentUser.uid;
  supportTicketActions.hidden = isAppeal || isResolved || isOwnAdminTicket;
  appealActions.hidden = !isAppeal || isResolved || isOwnAdminTicket;
  supportOwnerWarning.hidden = !isOwnAdminTicket;
  supportOwnerWarning.textContent = isOwnAdminTicket
    ? "This request belongs to the same account you are using as an administrator. The published Firestore Rules treat this UID as the ticket owner, so administrator reply, resolution and appeal actions are not permitted on your own request. Use a ticket created by a different student account to test admin actions. You can still open and review your own student-side conversation."
    : "";
  supportAdminReply.value = "";
  appealDecisionNote.value = "";
  supportActionMessage.textContent = "";

  if (isAppeal && isResolved) {
    supportTicketActions.hidden = true;
    appealActions.hidden = true;
  } else if (isAppeal) {
    supportReplyHint.textContent = "";
  } else if (isResolved) {
    supportReplyHint.textContent = "This ticket is already resolved.";
  } else if (replies.length >= 20) {
    sendSupportReplyButton.disabled = true;
    supportReplyHint.textContent = "This conversation has reached the 20-reply limit. You can still resolve it and send a final Notice message.";
  } else {
    sendSupportReplyButton.disabled = false;
    supportReplyHint.textContent = "Your reply will be added to the conversation and sent to the student.";
  }
}

function openSupportDetail(ticketId) {
  if (!adminAuthorized || typeof supportDetailDialog.showModal !== "function") return;
  const ticket = supportCache.find((item) => item.id === ticketId);
  if (!ticket) {
    setSupportMessage("This request is no longer in the loaded list. Refresh the inbox.", "error");
    return;
  }
  activeSupportTicketId = ticketId;
  renderSupportDetail(ticket);
  supportDetailDialog.showModal();
}

function closeSupportDetail() {
  if (supportActionBusy) return;
  supportDetailDialog.close();
}

async function submitSupportAction(action, message) {
  if (supportActionBusy || !activeSupportTicketId) return;

  const admin = auth?.currentUser;
  if (!adminAuthorized || !admin || !admin.emailVerified || !db) {
    setSupportActionMessage("Administrator verification is no longer active. Sign in again.", "error");
    return;
  }

  const note = message.trim();
  if (note.length < 5 || note.length > 1000) {
    setSupportActionMessage("Enter a student-facing message between 5 and 1,000 characters.", "error");
    return;
  }

  const initialTicket = supportCache.find((item) => item.id === activeSupportTicketId);
  if (!initialTicket) {
    setSupportActionMessage("This request is no longer available. Refresh the inbox.", "error");
    return;
  }

  if (initialTicket.userId === admin.uid) {
    setSupportActionMessage(
      "This ticket belongs to your own administrator account. Published Firestore Rules route owner updates through the student branch, so use a different student's ticket for administrator actions.",
      "error"
    );
    return;
  }

  if (action === "reply" && (initialTicket.type === "appeal" || initialTicket.status === "resolved")) {
    setSupportActionMessage("Replies are not available for this request status.", "error");
    return;
  }
  if (action === "resolve" && (initialTicket.type === "appeal" || initialTicket.status === "resolved")) {
    setSupportActionMessage("This support ticket cannot be resolved again.", "error");
    return;
  }
  if ((action === "approve_appeal" || action === "reject_appeal") &&
      (initialTicket.type !== "appeal" || initialTicket.status === "resolved")) {
    setSupportActionMessage("This appeal is no longer available for a decision.", "error");
    return;
  }

  const expectedStatus = initialTicket.status;
  const ticketId = activeSupportTicketId;
  const userId = initialTicket.userId;
  const replyAt = Timestamp.now();
  const isAppealDecision = action === "approve_appeal" || action === "reject_appeal";
  const shouldResolve = action === "resolve" || isAppealDecision;
  const supportAction = action === "reply" ? "reply_support_ticket"
    : action === "resolve" ? "resolve_support_ticket" : action;
  const auditReason = action === "reply" ? "Admin replied to support ticket"
    : action === "resolve" ? "Admin resolved support ticket"
      : action === "approve_appeal" ? "Admin approved appeal" : "Admin rejected appeal";

  setSupportActionBusy(true);
  setSupportActionMessage("Saving support update, audit record and student Notice together…", "info");

  try {
    await admin.getIdToken(true);

    const supportRef = doc(db, "support", ticketId);
    const auditRef = doc(collection(db, "adminLogs"));
    const noticeRef = doc(collection(db, "users", userId, "notices"));
    const profileRef = doc(db, "marketProfiles", userId);

    await runTransaction(db, async (transaction) => {
      const supportSnapshot = await transaction.get(supportRef);
      if (!supportSnapshot.exists()) throw new Error("SUPPORT_NOT_FOUND");

      const current = supportSnapshot.data();
      if (current.userId !== userId) throw new Error("SUPPORT_OWNER_CHANGED");
      if (current.status !== expectedStatus) throw new Error("SUPPORT_STATUS_CHANGED");
      if (typeof current.userId !== "string" || !current.userId) throw new Error("SUPPORT_USER_INVALID");

      let profileSnapshot = null;
      if (shouldResolve) {
        profileSnapshot = await transaction.get(profileRef);
        if (!profileSnapshot.exists()) throw new Error("SUPPORT_PROFILE_NOT_FOUND");
        const openCount = profileSnapshot.data().openSupportTickets;
        if (!Number.isInteger(openCount) || openCount <= 0) throw new Error("SUPPORT_COUNTER_INVALID");
      }

      if (isAppealDecision) {
        if (current.type !== "appeal" || current.status === "resolved") {
          throw new Error("APPEAL_ALREADY_DECIDED");
        }

        const noticeTitle = action === "approve_appeal" ? "Appeal approved" : "Appeal rejected";
        transaction.update(supportRef, {
          status: "resolved",
          updatedAt: serverTimestamp(),
          lastAuditLogId: auditRef.id,
          lastAdminNoticeId: noticeRef.id
        });

        transaction.set(auditRef, {
          adminId: admin.uid,
          action: supportAction,
          targetType: "support",
          targetId: ticketId,
          reason: auditReason,
          note,
          createdAt: serverTimestamp()
        });

        transaction.set(noticeRef, {
          type: "appeal_result",
          title: noticeTitle,
          body: note,
          relatedType: "support",
          relatedId: ticketId,
          read: false,
          createdAt: serverTimestamp(),
          canAppeal: false,
          appealed: false
        });
      } else {
        if (current.type === "appeal" || current.status === "resolved") {
          throw new Error("SUPPORT_ALREADY_CLOSED");
        }
        const currentReplies = Array.isArray(current.replies) ? current.replies : [];
        if (currentReplies.length > 20) throw new Error("SUPPORT_REPLY_LIMIT");

        const updatedReplies = [...currentReplies];
        if (action === "reply") {
          if (currentReplies.length >= 20) throw new Error("SUPPORT_REPLY_LIMIT");
          updatedReplies.push({ from: "admin", text: note, at: replyAt });
        } else if (action === "resolve" && currentReplies.length < 20) {
          updatedReplies.push({ from: "admin", text: note, at: replyAt });
        }

        const nextStatus = action === "resolve" ? "resolved" : "replied";
        const noticeTitle = action === "resolve" ? "Support ticket resolved" : "Support team replied";
        transaction.update(supportRef, {
          status: nextStatus,
          replies: updatedReplies,
          updatedAt: serverTimestamp(),
          lastAuditLogId: auditRef.id,
          lastAdminNoticeId: noticeRef.id
        });

        transaction.set(auditRef, {
          adminId: admin.uid,
          action: supportAction,
          targetType: "support",
          targetId: ticketId,
          reason: auditReason,
          note,
          createdAt: serverTimestamp()
        });

        transaction.set(noticeRef, {
          type: "support_reply",
          title: noticeTitle,
          body: note,
          relatedType: "support",
          relatedId: ticketId,
          read: false,
          createdAt: serverTimestamp(),
          canAppeal: false,
          appealed: false
        });
      }

      if (shouldResolve) {
        const openCount = profileSnapshot.data().openSupportTickets;
        transaction.update(profileRef, {
          openSupportTickets: openCount - 1,
          lastMutation: {
            kind: "support",
            operation: "resolve",
            targetId: ticketId,
            at: serverTimestamp()
          },
          updatedAt: serverTimestamp()
        });
      }
    });

    const updatedTicket = supportCache.find((item) => item.id === ticketId);
    if (updatedTicket) {
      if (!isAppealDecision) {
        const currentReplies = Array.isArray(updatedTicket.replies) ? updatedTicket.replies : [];
        if (action === "reply" || (action === "resolve" && currentReplies.length < 20)) {
          updatedTicket.replies = currentReplies.concat([{ from: "admin", text: note, at: replyAt }]);
        }
      }
      updatedTicket.status = shouldResolve ? "resolved" : "replied";
      updatedTicket.updatedAt = new Date();
    }

    supportDetailDialog.close();
    activeSupportTicketId = null;
    renderSupport();
    setSupportMessage(
      action === "reply" ? "Reply sent and saved in the administrator audit log."
        : action === "resolve" ? "Ticket resolved, student notified and audit record saved."
          : action === "approve_appeal" ? "Appeal approved and the student has been notified."
            : "Appeal rejected and the student has been notified.",
      "success"
    );
  } catch (error) {
    console.error("Support action failed:", error);
    let message = "The support action failed. No partial changes were committed. Refresh the request and try again.";
    if (error?.code === "permission-denied") {
      message = "Published Firestore Rules rejected the support update, audit record, Notice, or support counter transaction. No partial changes were committed.";
    } else if (error?.message === "SUPPORT_NOT_FOUND") {
      message = "This support request no longer exists. Refresh the inbox.";
    } else if (error?.message === "SUPPORT_STATUS_CHANGED") {
      message = "Another administrator updated this request first. Refresh the inbox before acting.";
    } else if (error?.message === "SUPPORT_PROFILE_NOT_FOUND" || error?.message === "SUPPORT_COUNTER_INVALID") {
      message = "The student's marketplace support counter is missing or inconsistent. No resolution was committed; escalate before changing production data.";
    } else if (error?.message === "SUPPORT_REPLY_LIMIT") {
      message = "This conversation has reached the 20-reply limit.";
    } else if (error?.message === "APPEAL_ALREADY_DECIDED" || error?.message === "SUPPORT_ALREADY_CLOSED") {
      message = "This request has already been closed. Refresh the inbox to see its current status.";
    }
    setSupportActionMessage(message, "error");
  } finally {
    setSupportActionBusy(false);
    if (supportDetailDialog.open) {
      const current = supportCache.find((item) => item.id === activeSupportTicketId);
      const replies = Array.isArray(current?.replies) ? current.replies : [];
      if (current && current.type !== "appeal" && current.status !== "resolved" && replies.length >= 20) {
        sendSupportReplyButton.disabled = true;
      }
    }
  }
}

function selectSupportType(type) {
  if (!["all", "ticket", "appeal"].includes(type)) return;
  activeSupportType = type;
  supportTabs.forEach((tab) => {
    const selected = tab.dataset.supportType === type;
    tab.classList.toggle("active", selected);
    tab.setAttribute("aria-selected", String(selected));
  });
  renderSupport();
}

function formatTimestampForDateTimeInput(value) {
  if (!value) return "";
  const date = typeof value.toDate === "function" ? value.toDate() : value instanceof Date ? value : null;
  if (!date || Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function parseMarketConfigData(data) {
  if (!data || typeof data !== "object") throw new Error("MARKET_CONFIG_INVALID");
  const announcement = data.announcement;
  const rankWeights = data.rankWeights;
  const limits = data.limits;
  if (!announcement || typeof announcement.text !== "string" ||
      announcement.text.length > 500 || typeof announcement.active !== "boolean" ||
      !(announcement.until === null || (announcement.until && typeof announcement.until.toDate === "function"))) {
    throw new Error("MARKET_ANNOUNCEMENT_INVALID");
  }
  if (!Array.isArray(data.blockedWords) || data.blockedWords.length > 300 ||
      data.blockedWords.some((word) => typeof word !== "string")) {
    throw new Error("MARKET_BLOCKED_WORDS_INVALID");
  }
  const weights = [rankWeights?.newness, rankWeights?.rating, rankWeights?.match];
  if (weights.some((weight) => typeof weight !== "number" || !Number.isFinite(weight) || weight < 0) ||
      Math.round(weights.reduce((sum, weight) => sum + weight, 0) * 1000) / 1000 !== 100) {
    throw new Error("MARKET_RANK_WEIGHTS_INVALID");
  }
  if (!marketLimitsMatchRules(limits)) throw new Error("MARKET_LIMITS_INVALID");
  if (data.lastAuditLogId !== undefined &&
      (typeof data.lastAuditLogId !== "string" || !data.lastAuditLogId.trim() || data.lastAuditLogId.length > 150)) {
    throw new Error("MARKET_AUDIT_POINTER_INVALID");
  }
  return {
    announcement: {
      text: announcement.text,
      active: announcement.active,
      until: announcement.until
    },
    blockedWords: [...data.blockedWords],
    rankWeights: {
      newness: rankWeights.newness,
      rating: rankWeights.rating,
      match: rankWeights.match
    },
    limits: { ...limits },
    lastAuditLogId: data.lastAuditLogId ?? null
  };
}

function fillMarketSettingsForm(config) {
  settingsAnnouncementText.value = config.announcement.text;
  settingsAnnouncementActive.checked = config.announcement.active;
  settingsAnnouncementUntil.value = formatTimestampForDateTimeInput(config.announcement.until);
  settingsBlockedWords.value = config.blockedWords.join("\n");
  settingsWeightNewness.value = String(config.rankWeights.newness);
  settingsWeightRating.value = String(config.rankWeights.rating);
  settingsWeightMatch.value = String(config.rankWeights.match);
  marketSettingsBaseAuditLogId = config.lastAuditLogId;
  marketSettingsOriginal = config;
  updateMarketSettingsFormState();
  renderMarketLimits(config.limits);
}

function renderMarketLimits(limits) {
  const labels = [
    ["openTasks", "Open tasks per student"],
    ["proposalsPerDay", "Proposals per day"],
    ["proposalsPerTask", "Proposals per task"],
    ["activeOffers", "Active offers per student"],
    ["reportsToHide", "Reports before listing hide"]
  ];
  settingsLimitsGrid.replaceChildren();
  labels.forEach(([key, label]) => {
    const item = document.createElement("div");
    item.className = "settings-limit";
    const name = document.createElement("span");
    name.textContent = label;
    const value = document.createElement("strong");
    value.textContent = String(limits[key]);
    item.append(name, value);
    settingsLimitsGrid.append(item);
  });
}

function currentBlockedWords() {
  const entries = settingsBlockedWords.value
    .split(/\r?\n/)
    .map((word) => word.trim())
    .filter(Boolean);
  const seen = new Set();
  return entries.filter((word) => {
    const key = word.toLocaleLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function currentRankWeights() {
  return {
    newness: Number(settingsWeightNewness.value),
    rating: Number(settingsWeightRating.value),
    match: Number(settingsWeightMatch.value)
  };
}

function updateMarketSettingsFormState() {
  const words = currentBlockedWords();
  settingsBlockedCount.textContent = `${words.length} / 300`;
  const weights = currentRankWeights();
  const allValid = [weights.newness, weights.rating, weights.match].every(
    (value) => Number.isInteger(value) && value >= 0 && value <= 100
  );
  const total = allValid ? weights.newness + weights.rating + weights.match : NaN;
  settingsWeightTotal.textContent = Number.isFinite(total) ? `Total: ${total}%` : "Total: Invalid";
  settingsWeightTotal.dataset.valid = String(total === 100);
  const valid = marketSettingsLoaded &&
    settingsAnnouncementText.value.length <= 500 &&
    words.length <= 300 &&
    allValid && total === 100 &&
    (!settingsAnnouncementUntil.value || !Number.isNaN(new Date(settingsAnnouncementUntil.value).getTime()));
  saveMarketSettingsButton.disabled = !valid || marketSettingsSaving;
}

async function loadMarketSettings() {
  if (!adminAuthorized || !auth?.currentUser || !db || marketSettingsLoading) return;

  marketSettingsLoading = true;
  const requestId = ++marketSettingsLoadRequest;
  refreshMarketSettingsButton.disabled = true;
  saveMarketSettingsButton.disabled = true;
  setMarketSettingsMessage("Loading the published Market configuration…", "info");

  try {
    const snapshot = await getDoc(doc(db, "config", "market"));
    if (requestId !== marketSettingsLoadRequest || !adminAuthorized) return;
    if (!snapshot.exists()) throw new Error("MARKET_CONFIG_MISSING");
    const config = parseMarketConfigData(snapshot.data());
    fillMarketSettingsForm(config);
    marketSettingsLoaded = true;
    updateMarketSettingsFormState();
    setMarketSettingsMessage("Current Market settings loaded. No changes have been saved yet.", "success");
  } catch (error) {
    console.error("Market settings read failed:", error);
    let message = "Market settings could not be loaded. Refresh and try again.";
    if (error?.code === "permission-denied") {
      message = "Firestore Rules denied the config/market read. No settings have been changed.";
    } else if (error?.message === "MARKET_CONFIG_MISSING") {
      message = "The config/market document does not exist. The Admin Panel will not create a default config automatically.";
    } else if (error?.message?.startsWith("MARKET_")) {
      message = "The saved config/market document does not match the expected schema or Rules-fixed limits. It was left untouched.";
    }
    setMarketSettingsMessage(message, "error");
  } finally {
    if (requestId === marketSettingsLoadRequest) {
      marketSettingsLoading = false;
      refreshMarketSettingsButton.disabled = false;
      updateMarketSettingsFormState();
    }
  }
}

function settingsSectionsChanged(next) {
  const original = marketSettingsOriginal;
  if (!original) return [];
  const changed = [];
  if (
    next.announcement.text !== original.announcement.text ||
    next.announcement.active !== original.announcement.active ||
    formatTimestampForDateTimeInput(next.announcement.until) !==
      formatTimestampForDateTimeInput(original.announcement.until)
  ) changed.push("announcement");
  if (JSON.stringify(next.blockedWords) !== JSON.stringify(original.blockedWords)) {
    changed.push("blocked words");
  }
  if (
    next.rankWeights.newness !== original.rankWeights.newness ||
    next.rankWeights.rating !== original.rankWeights.rating ||
    next.rankWeights.match !== original.rankWeights.match
  ) changed.push("ranking weights");
  return changed;
}

async function saveMarketSettings(event) {
  event.preventDefault();
  if (marketSettingsSaving || !marketSettingsLoaded || !adminAuthorized) return;

  const admin = auth?.currentUser;
  if (!admin || !admin.emailVerified) {
    setMarketSettingsMessage("Administrator verification is no longer active. Sign in again.", "error");
    return;
  }

  const words = currentBlockedWords();
  if (words.length > 300) {
    setMarketSettingsMessage("Blocked words can contain at most 300 unique non-empty entries.", "error");
    return;
  }
  const rankWeights = currentRankWeights();
  if (![rankWeights.newness, rankWeights.rating, rankWeights.match].every(
    (value) => Number.isInteger(value) && value >= 0 && value <= 100
  ) || rankWeights.newness + rankWeights.rating + rankWeights.match !== 100) {
    setMarketSettingsMessage("Ranking weights must be whole percentages adding up to exactly 100%.", "error");
    return;
  }

  const text = settingsAnnouncementText.value;
  if (text.length > 500) {
    setMarketSettingsMessage("Announcement text cannot exceed 500 characters.", "error");
    return;
  }
  let until = null;
  if (settingsAnnouncementUntil.value) {
    const parsedDate = new Date(settingsAnnouncementUntil.value);
    if (Number.isNaN(parsedDate.getTime())) {
      setMarketSettingsMessage("Select a valid announcement expiry date and time.", "error");
      return;
    }
    until = Timestamp.fromDate(parsedDate);
  }

  const next = {
    announcement: { text, active: settingsAnnouncementActive.checked, until },
    blockedWords: words,
    rankWeights
  };
  const changedSections = settingsSectionsChanged(next);
  if (changedSections.length === 0) {
    setMarketSettingsMessage("No changes detected. Current configuration was not written.", "info");
    return;
  }

  marketSettingsSaving = true;
  updateMarketSettingsFormState();
  refreshMarketSettingsButton.disabled = true;
  setMarketSettingsMessage("Saving configuration and administrator audit record atomically…", "info");

  try {
    await admin.getIdToken(true);
    const configRef = doc(db, "config", "market");
    const auditRef = doc(collection(db, "adminLogs"));
    await runTransaction(db, async (transaction) => {
      const currentSnapshot = await transaction.get(configRef);
      if (!currentSnapshot.exists()) throw new Error("MARKET_CONFIG_MISSING");
      const current = parseMarketConfigData(currentSnapshot.data());
      if (current.lastAuditLogId !== marketSettingsBaseAuditLogId) {
        throw new Error("MARKET_CONFIG_STALE");
      }
      if (!marketLimitsMatchRules(current.limits)) throw new Error("MARKET_LIMITS_INVALID");

      const payload = {
        announcement: next.announcement,
        blockedWords: next.blockedWords,
        rankWeights: next.rankWeights,
        limits: { ...current.limits },
        lastAuditLogId: auditRef.id
      };
      transaction.set(configRef, payload);
      transaction.set(auditRef, {
        adminId: admin.uid,
        action: "update_market_config",
        targetType: "config",
        targetId: "market",
        reason: "Market settings updated",
        note: `Updated sections: ${changedSections.join(", ")}. Blocked word entries: ${words.length}. Ranking weights: newness ${rankWeights.newness}%, rating ${rankWeights.rating}%, match ${rankWeights.match}%.`,
        createdAt: serverTimestamp()
      });
    });

    marketSettingsLoaded = false;
    setMarketSettingsMessage("Market settings saved and administrator audit record created.", "success");
    await loadMarketSettings();
  } catch (error) {
    console.error("Market settings save failed:", error);
    let message = "Market settings could not be saved. No partial update was committed.";
    if (error?.code === "permission-denied") {
      message = "Published Firestore Rules rejected the config update or audit record. No settings were changed.";
    } else if (error?.message === "MARKET_CONFIG_STALE") {
      message = "Another administrator changed Market settings after you loaded them. Reload current values before saving.";
    } else if (error?.message === "MARKET_CONFIG_MISSING") {
      message = "The config/market document no longer exists. No default document was created.";
    } else if (error?.message === "MARKET_LIMITS_INVALID") {
      message = "The saved marketplace limits do not match the five Rules-enforced values. No config update was attempted.";
    }
    setMarketSettingsMessage(message, "error");
  } finally {
    marketSettingsSaving = false;
    refreshMarketSettingsButton.disabled = false;
    updateMarketSettingsFormState();
  }
}

function formatAuditAction(value) {
  return typeof value === "string"
    ? value.split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ")
    : "Unknown action";
}

function createAuditField(label, value) {
  const field = document.createElement("div");
  field.className = "listing-field";
  const caption = document.createElement("span");
  caption.className = "report-field-label";
  caption.textContent = label;
  const content = document.createElement("strong");
  content.className = "report-field-value";
  content.textContent = value;
  field.append(caption, content);
  return field;
}

function createAuditCard(record) {
  const card = document.createElement("article");
  card.className = "report-card audit-card";

  const header = document.createElement("div");
  header.className = "report-card-header";
  const heading = document.createElement("div");
  heading.className = "report-card-heading";

  const action = document.createElement("h3");
  action.textContent = formatAuditAction(record.action);
  const recordId = document.createElement("p");
  recordId.className = "report-document-id";
  recordId.textContent = record.id;
  heading.append(action, recordId);

  const target = document.createElement("span");
  target.className = "report-status status-under_review";
  target.textContent = humanizeReportValue(record.targetType || "unknown");
  header.append(heading, target);

  const fields = document.createElement("div");
  fields.className = "report-fields audit-fields";
  fields.append(
    createAuditField("Administrator UID", record.adminId || "Not provided"),
    createAuditField("Target ID", record.targetId || "Not provided"),
    createAuditField("Action", record.action || "Unknown"),
    createAuditField("Target type", record.targetType || "Unknown"),
    createAuditField("Created", formatReportDate(record.createdAt))
  );

  const reason = document.createElement("section");
  reason.className = "audit-detail-block";
  const reasonLabel = document.createElement("span");
  reasonLabel.className = "report-field-label";
  reasonLabel.textContent = "Reason";
  const reasonText = document.createElement("p");
  reasonText.textContent = typeof record.reason === "string" && record.reason
    ? record.reason
    : "No reason recorded.";
  reason.append(reasonLabel, reasonText);

  const note = document.createElement("details");
  note.className = "audit-note";
  const noteSummary = document.createElement("summary");
  noteSummary.textContent = "View administrator note";
  const noteText = document.createElement("p");
  noteText.textContent = typeof record.note === "string" && record.note
    ? record.note
    : "No note recorded.";
  note.append(noteSummary, noteText);

  card.append(header, fields, reason, note);
  return card;
}

function updateAuditFilterOptions() {
  const selectedAction = auditActionFilter.value;
  const selectedTarget = auditTargetFilter.value;
  const actions = [...new Set(auditCache.map((record) => record.action).filter((value) => typeof value === "string"))].sort();
  const targets = [...new Set(auditCache.map((record) => record.targetType).filter((value) => typeof value === "string"))].sort();

  auditActionFilter.replaceChildren(new Option("All actions", "all"));
  actions.forEach((action) => auditActionFilter.add(new Option(formatAuditAction(action), action)));
  auditTargetFilter.replaceChildren(new Option("All targets", "all"));
  targets.forEach((target) => auditTargetFilter.add(new Option(humanizeReportValue(target), target)));

  auditActionFilter.value = actions.includes(selectedAction) ? selectedAction : "all";
  auditTargetFilter.value = targets.includes(selectedTarget) ? selectedTarget : "all";
}

function renderAudit() {
  const search = auditSearch.value.trim().toLowerCase();
  const action = auditActionFilter.value;
  const target = auditTargetFilter.value;
  const visible = auditCache.filter((record) => {
    const searchText = [
      record.id,
      record.adminId,
      record.action,
      record.targetType,
      record.targetId,
      record.reason,
      record.note
    ].filter((value) => typeof value === "string").join(" ").toLowerCase();
    return (!search || searchText.includes(search)) &&
      (action === "all" || record.action === action) &&
      (target === "all" || record.targetType === target);
  });

  auditList.replaceChildren();
  visible.forEach((record) => auditList.append(createAuditCard(record)));
  auditCount.textContent = `Showing ${visible.length} of ${auditCache.length} loaded audit records`;
  loadOlderAuditButton.hidden = !auditHaveMore;

  if (auditCache.length === 0 && auditLoaded) {
    setAuditMessage("No administrator audit records were found.", "empty");
  } else if (auditCache.length > 0 && visible.length === 0) {
    setAuditMessage("No loaded audit records match these filters. Load older records or adjust your search.", "empty");
  } else if (visible.length > 0) {
    setAuditMessage("", "info");
  }
}

async function loadAudit(reset = false) {
  if (!adminAuthorized || !auth?.currentUser || !db || auditLoading) return;
  if (!reset && !auditCursor) return;

  auditLoading = true;
  const requestId = ++auditLoadRequest;
  refreshAuditButton.disabled = true;
  loadOlderAuditButton.disabled = true;
  refreshAuditButton.querySelector("span:first-child").textContent = "Loading…";
  setAuditMessage(reset ? "Loading administrator audit history…" : "Loading older audit records…", "info");

  if (reset) {
    auditCache = [];
    auditCursor = null;
    auditHaveMore = false;
    auditLoaded = false;
    renderAudit();
  }

  try {
    const constraints = [orderBy("createdAt", "desc"), limit(AUDIT_PAGE_SIZE)];
    if (!reset && auditCursor) constraints.push(startAfter(auditCursor));
    const auditQuery = query(collection(db, "adminLogs"), ...constraints);
    const snapshot = await getDocs(auditQuery);

    if (requestId !== auditLoadRequest || !adminAuthorized) return;

    const page = snapshot.docs.map((document) => ({
      id: document.id,
      ...document.data()
    }));

    auditCache = reset ? page : auditCache.concat(page);
    if (snapshot.docs.length > 0) auditCursor = snapshot.docs[snapshot.docs.length - 1];
    auditHaveMore = snapshot.docs.length === AUDIT_PAGE_SIZE;
    auditLoaded = true;
    updateAuditFilterOptions();
    renderAudit();

    setAuditMessage(
      auditCache.length > 0
        ? `Loaded ${auditCache.length} audit records. Newest actions appear first.`
        : "No administrator audit records were found.",
      auditCache.length > 0 ? "success" : "empty"
    );
  } catch (error) {
    console.error("Admin audit log query failed:", error);
    const message = error?.code === "permission-denied"
      ? "Firestore Rules denied the audit query. The signed-in administrator must pass verified-email and admins/{uid} checks."
      : "Audit history could not be loaded. Check your connection and try Refresh audit log again.";
    setAuditMessage(message, "error");
  } finally {
    if (requestId === auditLoadRequest) {
      auditLoading = false;
      refreshAuditButton.disabled = false;
      loadOlderAuditButton.disabled = false;
      refreshAuditButton.querySelector("span:first-child").textContent = "Refresh audit log";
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

updateListingStatusOptions();
listingTabs.forEach((tab) => {
  tab.addEventListener("click", () => selectListingType(tab.dataset.listingType));
});
supportTabs.forEach((tab) => {
  tab.addEventListener("click", () => selectSupportType(tab.dataset.supportType));
});
supportList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-support-id]");
  if (!button || !supportList.contains(button)) return;
  openSupportDetail(button.dataset.supportId);
});
closeSupportDetailButton.addEventListener("click", closeSupportDetail);
supportDetailDialog.addEventListener("cancel", (event) => {
  if (supportActionBusy) event.preventDefault();
});
supportDetailDialog.addEventListener("close", () => {
  if (supportActionBusy) return;
  activeSupportTicketId = null;
  supportAdminReply.value = "";
  appealDecisionNote.value = "";
  supportActionMessage.textContent = "";
});
sendSupportReplyButton.addEventListener("click", () => {
  void submitSupportAction("reply", supportAdminReply.value);
});
resolveSupportTicketButton.addEventListener("click", () => {
  void submitSupportAction("resolve", supportAdminReply.value);
});
approveAppealButton.addEventListener("click", () => {
  void submitSupportAction("approve_appeal", appealDecisionNote.value);
});
rejectAppealButton.addEventListener("click", () => {
  void submitSupportAction("reject_appeal", appealDecisionNote.value);
});
supportStatusFilter.addEventListener("change", renderSupport);
refreshSupportButton.addEventListener("click", () => void loadSupport(true));
auditSearch.addEventListener("input", renderAudit);
auditActionFilter.addEventListener("change", renderAudit);
auditTargetFilter.addEventListener("change", renderAudit);
refreshAuditButton.addEventListener("click", () => void loadAudit(true));
loadOlderAuditButton.addEventListener("click", () => void loadAudit(false));
marketSettingsForm.addEventListener("submit", saveMarketSettings);
refreshMarketSettingsButton.addEventListener("click", () => {
  if (marketSettingsSaving) return;
  marketSettingsLoaded = false;
  void loadMarketSettings();
});
[
  settingsAnnouncementText,
  settingsAnnouncementActive,
  settingsAnnouncementUntil,
  settingsBlockedWords,
  settingsWeightNewness,
  settingsWeightRating,
  settingsWeightMatch
].forEach((control) => {
  control.addEventListener("input", updateMarketSettingsFormState);
  control.addEventListener("change", updateMarketSettingsFormState);
});
loadOlderSupportButton.addEventListener("click", () => void loadSupport(false));
studentSearch.addEventListener("input", renderStudents);
studentStatusFilter.addEventListener("change", renderStudents);
studentWarningFilter.addEventListener("change", renderStudents);
refreshStudentsButton.addEventListener("click", () => void loadStudents(true));
loadOlderStudentsButton.addEventListener("click", () => void loadStudents(false));
listingSearch.addEventListener("input", renderListings);
listingQuickFilter.addEventListener("change", renderListings);
listingStatusFilter.addEventListener("change", renderListings);
listingModerationFilter.addEventListener("change", renderListings);
refreshListingsButton.addEventListener("click", () => void loadListings(true));
loadOlderListingsButton.addEventListener("click", () => void loadListings(false));
listingsList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-listing-id][data-listing-type]");
  if (!button || !listingsList.contains(button)) return;
  openListingActionDialog(button.dataset.listingId, button.dataset.listingType);
});
listingActionButtons.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-listing-action]");
  if (!button || !listingActionButtons.contains(button) || button.disabled) return;
  void performListingAction(button.dataset.listingAction);
});
closeListingActionButton.addEventListener("click", closeListingActionDialog);
listingActionDialog.addEventListener("cancel", (event) => {
  if (listingActionBusy) event.preventDefault();
});
listingActionDialog.addEventListener("close", () => {
  if (listingActionBusy) return;
  activeListingActionTarget = null;
  listingActionMessage.value = "";
  listingActionStatus.textContent = "";
  listingPinnedCount = null;
});

sideNav.addEventListener("click", (event) => {
  const navButton = event.target.closest("button[data-section]");
  if (!navButton || !sideNav.contains(navButton)) return;

  showDashboardSection(navButton.dataset.section);
});

openReportsModule.addEventListener("click", () => showDashboardSection("reports"));
openListingsModule.addEventListener("click", () => showDashboardSection("listings"));
openStudentsModule.addEventListener("click", () => showDashboardSection("students"));
openSupportModule.addEventListener("click", () => showDashboardSection("support"));
openMarketSettingsModule.addEventListener("click", () => showDashboardSection("market-settings"));
openAuditModule.addEventListener("click", () => showDashboardSection("audit"));
auditBackToOverview.addEventListener("click", () => showDashboardSection("overview"));
marketSettingsBackToOverview.addEventListener("click", () => showDashboardSection("overview"));
supportBackToOverview.addEventListener("click", () => showDashboardSection("overview"));
studentsBackToOverview.addEventListener("click", () => showDashboardSection("overview"));
listingsBackToOverview.addEventListener("click", () => showDashboardSection("overview"));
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
