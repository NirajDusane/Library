// The name of each page in the browser tab and history
const HOME = "Panchavati College of Management and Computer Science | Library";

const TITLES = {
  login: "Sign in",
  "forgot-password": "Forgot password",
  "reset-password": "Reset password",
  "set-password": "Create password",
  scan: "Scan QR code",
  "not-found": "Page not found",
  dashboard: "Dashboard",
  library: "Library Check-in",
  visits: "Library Visits",
  books: "Catalog",
  ai: "AI Picks",
  catalog: "Inventory",
  categories: "Categories",
  users: "User Base",
  requests: "Change Requests",
  suggestions: "Suggestions",
  "my borrowed books": "My Records",
  activity: "Activity Log",
};

export const setPageTitle = (page) => {
  document.title = TITLES[page] ? `${TITLES[page]} | PCMCS Library` : HOME;
};
