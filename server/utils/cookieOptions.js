// The sign-in cookie: hidden from page scripts, sent over HTTPS only, and not sent
// with requests that other websites start
export const cookieOptions = () => {
  const https =
    process.env.NODE_ENV === "production" || (process.env.FRONTEND_URL || "").startsWith("https://");
  // "none" is only for a site and API on two different domains
  const sameSite = process.env.COOKIE_SAMESITE === "none" && https ? "none" : "lax";
  return { httpOnly: true, secure: https, sameSite };
};
