// An address without its query, and with anything that looks like a token hidden,
// so that it can be written to a log
export const safePath = (path) =>
  String(path)
    .split(/[?#]/)[0]
    .replace(/(password\/(?:reset|setup)\/)[^/]+/gi, "$1:token")
    .replace(/\/(?=[^/]*\d)[A-Za-z0-9_-]{20,}(?=\/|$)/g, "/:hidden")
    .slice(0, 200);
