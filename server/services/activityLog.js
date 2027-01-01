// The activity log. Requests that change something are recorded by activityLogger;
// automatic jobs call logActivity themselves. Never give it a password, token or link.
import { ActivityLog } from "../models/index.js";
import { IST_OFFSET_MS } from "../utils/libraryHours.js";
import { safePath } from "../utils/safePath.js";

const MAX_DESCRIPTION = 500;

// A failure here is only printed: logging must never break what is being logged
export const logActivity = (actionType, description, userId = 0) =>
  ActivityLog.create({
    actionType: actionType.slice(0, 50),
    description: [...String(description)].slice(0, MAX_DESCRIPTION).join(""),
    // The column holds India time, so that it reads correctly in phpMyAdmin
    timestamp: new Date(Date.now() + IST_OFFSET_MS),
    userId,
  }).catch((error) => console.error("❌ Activity log not saved:", error.message));

// How a person is named in a description
export const personName = (user) => `${user.name} (${user.libraryNo ? `Library No ${user.libraryNo}` : user.email})`;

// [method, path, action type, what it is]. Every request that changes something is
// logged; one that is missing here appears as OTHER_ACTION
const RULES = [
  ["POST", "/api/auth/login", "LOGIN_SUCCESS", "Sign in"],
  ["GET", "/api/auth/logout", "LOGOUT", "Sign out"],
  ["POST", "/api/auth/me/profile/request", "CHANGE_REQUEST", "Ask to change details"],
  ["POST", "/api/auth/password/forgot", "PASSWORD_FORGOT", "Forgot password"],
  ["PUT", "/api/auth/password/reset/:token", "PASSWORD_RESET", "Reset password"],
  ["PUT", "/api/auth/password/setup/:token", "PASSWORD_SETUP", "Create first password"],
  ["PUT", "/api/auth/password/update", "PASSWORD_CHANGE", "Change password"],

  ["POST", "/api/books/admin/add", "BOOK_ADD", "Add book"],
  ["DELETE", "/api/books/:id", "BOOK_DELETE", "Delete book"],
  ["POST", "/api/borrow/borrow", "BOOK_ISSUE", "Issue book"],
  ["PUT", "/api/borrow/return/:id", "BOOK_RETURN", "Return book"],
  ["POST", "/api/categories", "CATEGORY_ADD", "Add category"],
  ["PUT", "/api/categories/:id", "CATEGORY_RENAME", "Rename category"],
  ["DELETE", "/api/categories/:id", "CATEGORY_DELETE", "Delete category"],

  ["POST", "/api/users", "STUDENT_ADD", "Add student"],
  ["POST", "/api/users/admin", "ADMIN_ADD", "Add admin"],
  ["GET", "/api/users/students/import/template", "TEMPLATE_DOWNLOAD", "Download the import template"],
  ["POST", "/api/users/students/import/preview", "IMPORT_PREVIEW", "Check import file"],
  ["POST", "/api/users/students/import/:id/commit", "STUDENT_IMPORT", "Import students"],
  ["POST", "/api/users/students/invite", "INVITE_QUEUE", "Queue setup emails"],
  ["PUT", "/api/users/students/:id", "STUDENT_EDIT", "Edit student"],
  ["PATCH", "/api/users/students/:id/status", "STUDENT_STATUS", "Activate or deactivate student"],
  ["POST", "/api/users/students/:id/invite", "INVITE_SEND", "Send setup link"],
  ["POST", "/api/users/profile-requests/:id/approve", "CHANGE_REQUEST_APPROVE", "Approve change request"],
  ["POST", "/api/users/profile-requests/:id/reject", "CHANGE_REQUEST_REJECT", "Reject change request"],

  ["POST", "/api/library/scan", "LIBRARY_SCAN", "Scan the library QR code"],
  ["POST", "/api/library/visits/:id/checkout", "ADMIN_CHECKOUT", "Check out a student"],
  ["POST", "/api/library/qr/rotate", "QR_NEW", "Make a new door QR code"],
  ["POST", "/api/library/close", "LIBRARY_CLOSE", "Close the library"],
  ["DELETE", "/api/library/close", "LIBRARY_REOPEN", "Reopen the library"],
  ["PUT", "/api/library/hours", "HOURS_UPDATE", "Save opening hours"],
  ["POST", "/api/library/holidays", "HOLIDAY_ADD", "Add holiday"],
  ["DELETE", "/api/library/holidays/:id", "HOLIDAY_DELETE", "Delete holiday"],

  ["POST", "/api/suggestions", "SUGGESTION_SEND", "Send suggestion"],
  ["PATCH", "/api/suggestions/:id", "SUGGESTION_STATUS", "Mark suggestion"],
  ["POST", "/api/ai/recommend", "AI_RECOMMEND", "Ask for AI book suggestions"],
  ["PUT", "/api/notifications/mark-read", "NOTIFICATIONS_READ", "Mark notifications as read"],
  ["DELETE", "/api/notifications/:id", "NOTIFICATION_DELETE", "Delete notification"],
].map(([method, path, action, label]) => ({
  method,
  // Express also accepts other capitals and a closing slash
  pattern: new RegExp(`^${path.replace(/:\w+/g, "[^/]+")}/?$`, "i"),
  action,
  label,
}));

// Only an address is kept from a failed sign-in: people sometimes type a password
// into the email box
const typedEmail = (value) => {
  const email = String(value ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+$/.test(email) ? email.slice(0, 100) : "";
};

const record = (req, res, path) => {
  if (res.locals.notFound) {
    return logActivity("NAV_404", `User tried to access non-existent page: ${safePath(path)}`, req.user?.id ?? 0);
  }

  const rule = RULES.find((item) => item.method === req.method && item.pattern.test(path));
  // Looking things up is not an action
  if (!rule && ["GET", "HEAD", "OPTIONS"].includes(req.method)) return;

  const userId = (res.locals.user ?? req.user)?.id ?? 0;
  const label = rule?.label ?? `${req.method} ${safePath(path)}`;
  // Controllers may name the action and say more than their reply does
  const action = res.locals.action ?? rule?.action ?? "OTHER_ACTION";

  if (res.statusCode < 400) {
    return logActivity(action, res.locals.activity ?? res.locals.reply ?? label, userId);
  }

  const email = typedEmail(req.body?.email);
  const subject = email && /^(LOGIN|PASSWORD)/.test(action) ? `${label} for ${email}` : label;
  return logActivity(
    `${action.replace(/_SUCCESS$/, "")}_FAILED`,
    `${subject} failed: ${res.locals.reply ?? `error ${res.statusCode}`}`,
    userId
  );
};

// Writes one row when a request to /api is answered
export const activityLogger = (req, res, next) => {
  const path = req.originalUrl.split("?")[0];
  // Page views write their own row (controllers/activityController.js)
  if (!/^\/api\//i.test(path) || /^\/api\/activity(\/|$)/i.test(path) || req.method === "OPTIONS") return next();

  const json = res.json;
  res.json = function (body) {
    res.locals.reply = body?.message;
    return json.call(this, body);
  };

  // At the end of the answer, even if the browser has stopped waiting for it
  const end = res.end;
  res.end = function (...args) {
    res.end = end;
    record(req, res, path);
    return end.apply(this, args);
  };
  next();
};
