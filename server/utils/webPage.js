// The built React page, adjusted for the address asked for. Only the home page is
// meant for search engines; an unknown address is a real 404.
// Keep PAGES in step with the routes in client/src/App.jsx.
const PAGES = [
  /^\/$/,
  /^\/login\/?$/i,
  /^\/dashboard\/?$/i,
  /^\/admin\/dashboard\/?$/i,
  /^\/scan\/?$/i,
  /^\/password\/forgot\/?$/i,
  /^\/password\/(reset|setup)\/[^/]+\/?$/i,
];

const hidden = (html) =>
  html
    .replace(/\s*<link rel="canonical"[^>]*>/i, "")
    .replace(/<\/head>/i, '  <meta name="robots" content="noindex" />\n  </head>');

export const pageResponder = (html) => {
  const other = hidden(html);
  return (req, res) => {
    const known = PAGES.some((pattern) => pattern.test(req.path));
    res
      .status(known ? 200 : 404)
      .set("Cache-Control", "no-cache")
      .type("html")
      .send(req.path === "/" ? html : other);
  };
};
