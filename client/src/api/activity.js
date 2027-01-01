// Page views for the activity log, and the Admin's view of the log
import { createApi } from "./http.js";
import { API_BASE } from "../config.js";

const api = createApi({ baseURL: `${API_BASE}/activity` });

export const fetchActivity = (params) => api.get("/", { params }).then((r) => r.data);

let last = { key: "", at: 0 };

// Nothing waits for this and nobody is told if it fails. The same page twice in a
// moment (a redirect, or an effect run again) counts once
export const logView = (page, path) => {
  const key = `${page} ${path ?? ""}`;
  if (key === last.key && Date.now() - last.at < 2000) return;
  last = { key, at: Date.now() };
  api.post("/view", { page, path }, { timeout: 10000 }).catch(() => {});
};
