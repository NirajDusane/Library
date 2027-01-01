// Page views sent by the site, and the Admin's Activity Log
import jwt from "jsonwebtoken";
import { Op } from "sequelize";
import catchAsyncErrors from "../middlewares/catchAsyncErrors.js";
import ErrorHandler from "../middlewares/errorMiddleware.js";
import { ActivityLog, User } from "../models/index.js";
import { logActivity } from "../services/activityLog.js";
import { safePath } from "../utils/safePath.js";
import { isRealDate } from "../utils/libraryHours.js";
import { parseId } from "../utils/parseId.js";
import { PAGE_SIZES } from "./profileRequestController.js";

// The names the site may send, with what each is called in the log
const PAGES = {
  home: ["VIEW_HOME", "home page"],
  login: ["VIEW_LOGIN", "login page"],
  "forgot-password": ["VIEW_FORGOT_PASSWORD", "forgot password page"],
  "reset-password": ["VIEW_RESET_PASSWORD", "reset password page"],
  "set-password": ["VIEW_SET_PASSWORD", "create password page"],
  scan: ["VIEW_SCAN", "QR scan page"],
  // Pages of the side menu
  dashboard: ["VIEW_DASHBOARD", "Dashboard"],
  library: ["VIEW_LIBRARY_CHECKIN", "Library Check-in"],
  visits: ["VIEW_VISITS", "Library Visits"],
  books: ["VIEW_CATALOG", "Catalog"],
  ai: ["VIEW_AI_PICKS", "AI Picks"],
  catalog: ["VIEW_INVENTORY", "Inventory"],
  categories: ["VIEW_CATEGORIES", "Categories"],
  users: ["VIEW_USERS", "User Base"],
  requests: ["VIEW_CHANGE_REQUESTS", "Change Requests"],
  suggestions: ["VIEW_SUGGESTIONS", "Suggestions"],
  "my borrowed books": ["VIEW_MY_RECORDS", "My Records"],
  activity: ["VIEW_ACTIVITY_LOG", "Activity Log"],
};

// Who is looking, if anyone is signed in. Never refuses: visitors are logged as 0
const viewerId = async (req) => {
  try {
    const id = parseId(jwt.verify(req.cookies.token, process.env.JWT_SECRET).id);
    const user = id && (await User.findByPk(id, { attributes: ["id", "isActive"] }));
    return user?.isActive ? user.id : 0;
  } catch {
    return 0;
  }
};

export const recordView = catchAsyncErrors(async (req, res, next) => {
  const { page, path } = req.body ?? {};
  let entry;
  if (page === "not-found" && typeof path === "string") {
    entry = ["NAV_404", `User tried to access non-existent page: ${safePath(path)}`];
  } else if (Object.hasOwn(PAGES, page)) {
    entry = [PAGES[page][0], `Viewed ${PAGES[page][1]}`];
  } else {
    return next(new ErrorHandler("Unknown page", 400));
  }
  await logActivity(...entry, await viewerId(req));
  res.status(204).end();
});

const DAY_MS = 24 * 60 * 60 * 1000;
const midnight = (date) => new Date(`${date}T00:00:00Z`); // the column already holds India time

// One page, newest first: ?type=&from=&to=&search=&page=1&limit=25
export const listActivity = catchAsyncErrors(async (req, res, next) => {
  const limit = PAGE_SIZES.includes(Number(req.query.limit)) ? Number(req.query.limit) : 25;
  const text = (value) => (typeof value === "string" ? value.trim().slice(0, 100) : "");
  const [type, search, from, to] = [req.query.type, req.query.search, req.query.from, req.query.to].map(text);
  if ((from && !isRealDate(from)) || (to && !isRealDate(to))) {
    return next(new ErrorHandler("Dates must be YYYY-MM-DD", 400));
  }

  const and = [];
  const likeText = (word) => `%${word.replace(/[\\%_]/g, "\\$&")}%`;
  if (type === "failed") and.push({ actionType: { [Op.like]: "%\\_FAILED" } });
  else if (type) and.push({ actionType: type });
  if (from) and.push({ timestamp: { [Op.gte]: midnight(from) } });
  if (to) and.push({ timestamp: { [Op.lt]: new Date(midnight(to).getTime() + DAY_MS) } });
  // Every word typed must be somewhere in the row or the person's name or email
  for (const word of search.split(/\s+/).filter(Boolean)) {
    const like = { [Op.like]: likeText(word) };
    and.push({
      [Op.or]: ["$ActivityLog.action_type$", "$ActivityLog.description$", "$user.name$", "$user.email$"].map(
        (column) => ({ [column]: like })
      ),
    });
  }

  const query = { where: { [Op.and]: and }, include: [{ model: User, as: "user", attributes: ["name", "email", "role"] }] };
  const total = await ActivityLog.count(query);
  const page = Math.min(Math.max(parseInt(req.query.page, 10) || 1, 1), Math.max(Math.ceil(total / limit), 1));
  const [logs, types] = await Promise.all([
    ActivityLog.findAll({ ...query, order: [["id", "DESC"]], offset: (page - 1) * limit, limit, subQuery: false }),
    ActivityLog.findAll({ attributes: ["actionType"], group: ["actionType"], order: [["actionType", "ASC"]] }),
  ]);

  res.status(200).json({ success: true, total, page, limit, types: types.map((row) => row.get("actionType")), logs });
});
