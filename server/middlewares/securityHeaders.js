// Headers that tell the browser what this site is allowed to do
const POLICY = [
  "default-src 'self'",
  // No inline scripts and no scripts from other sites
  "script-src 'self'",
  // React sets style attributes on elements
  "style-src 'self' 'unsafe-inline'",
  // Book covers and photos may be stored elsewhere (Cloudinary)
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self' blob:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
];

export const securityHeaders = (req, res, next) => {
  const production = process.env.NODE_ENV === "production";
  res.set({
    "Content-Security-Policy": [...POLICY, ...(production ? ["upgrade-insecure-requests"] : [])].join("; "),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    // A password link's token must never reach another site in the Referer
    "Referrer-Policy": "strict-origin-when-cross-origin",
    // The camera is for the QR scanner
    "Permissions-Policy": "camera=(self), microphone=(), geolocation=(), payment=()",
    ...(production && { "Strict-Transport-Security": "max-age=31536000" }),
  });
  next();
};
