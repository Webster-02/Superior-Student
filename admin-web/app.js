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
const listingsPanel = document.querySelector("#listings-panel");
const studentsPanel = document.querySelector("#students-panel");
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
const sideNav = document.querySelector(".side-nav");
const openReportsModule = document.querySelector("#open-reports-module");
const openListingsModule = document.querySelector("#open-listings-module");
const openStudentsModule = document.querySelector("#open-students-module");
const backToOverview = document.querySelector("#back-to-overview");
const listingsBackToOverview = document.querySelector("#listings-back-to-overview");
const studentsBackToOverview = document.querySelector("#students-back-to-overview");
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
const listingStatusFilter = document.querySelector("#listing-status-filter");
const listingModerationFilter = document.querySelector("#listing-moderation-filter");
const refreshListingsButton = document.querySelector("#refresh-listings");
const loadOlderListingsButton = document.querySelector("#load-older-listings");
const listingsCount = document.querySelector("#listings-count");
const listingsMessage = document.querySelector("#listings-message");
const listingsList = document.querySelector("#listings-list");
const studentSearch = document.querySelector("#student-search");
const studentStatusFilter = document.querySelector("#student-status-filter");
const studentWarningFilter = document.querySelector("#student-warning-filter");
const refreshStudentsButton = document.querySelector("#refresh-students");
const loadOlderStudentsButton = document.querySelector("#load-older-students");
const studentsCount = document.querySelector("#students-count");
const studentsMessage = document.querySelector("#students-message");
const studentsList = document.querySelector("#students-list");

const REPORT_PAGE_SIZE = 50;
const LISTING_PAGE_SIZE = 50;
const STUDENT_PAGE_SIZE = 50;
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
  overviewContent.hidden = showReports || showListings || showStudents;
  reportsPanel.hidden = !showReports;
  listingsPanel.hidden = !showListings;
  studentsPanel.hidden = !showStudents;
  overviewNav.classList.toggle("active", !showReports && !showListings && !showStudents);
  reportsNav.classList.toggle("active", showReports);
  listingsNav.classList.toggle("active", showListings);
  studentsNav.classList.toggle("active", showStudents);

  if (showReports && !reportsLoaded && !reportsLoading) {
    void loadReports(true);
  }
  if (showListings && !listingsLoaded[activeListingType] && !listingsLoading) {
    void loadListings(true);
  }
  if (showStudents && !studentsLoaded && !studentsLoading) {
    void loadStudents(true);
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

  card.append(header, chips, description, fields);
  return card;
}

function renderListings() {
  const records = listingsCache[activeListingType];
  const selectedStatus = listingStatusFilter.value;
  const selectedModeration = listingModerationFilter.value;
  const visible = records.filter((listing) =>
    (selectedStatus === "all" || listing.status === selectedStatus) &&
    (selectedModeration === "all" || listing.moderation === selectedModeration)
  );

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
studentSearch.addEventListener("input", renderStudents);
studentStatusFilter.addEventListener("change", renderStudents);
studentWarningFilter.addEventListener("change", renderStudents);
refreshStudentsButton.addEventListener("click", () => void loadStudents(true));
loadOlderStudentsButton.addEventListener("click", () => void loadStudents(false));
listingStatusFilter.addEventListener("change", renderListings);
listingModerationFilter.addEventListener("change", renderListings);
refreshListingsButton.addEventListener("click", () => void loadListings(true));
loadOlderListingsButton.addEventListener("click", () => void loadListings(false));

sideNav.addEventListener("click", (event) => {
  const navButton = event.target.closest("button[data-section]");
  if (!navButton || !sideNav.contains(navButton)) return;

  showDashboardSection(navButton.dataset.section);
});

openReportsModule.addEventListener("click", () => showDashboardSection("reports"));
openListingsModule.addEventListener("click", () => showDashboardSection("listings"));
openStudentsModule.addEventListener("click", () => showDashboardSection("students"));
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
