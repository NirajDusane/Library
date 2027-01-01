// File uploads. Used only on the routes that take a file, after the sign-in check,
// so nobody else can make the server write files.
import expressFileUpload from "express-fileupload";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const read = expressFileUpload({
  useTempFiles: true,
  // System temp folder: always writable, and outside the deployed build folder
  tempFileDir: path.join(os.tmpdir(), "pcmcs-uploads"),
  limits: { fileSize: 10 * 1024 * 1024 },
  abortOnLimit: true,
  responseOnLimit: JSON.stringify({ success: false, message: "The file is too large (10 MB at most)" }),
});

// Uploads hold personal data and fill the disk: remove them once the request is answered
const removeTempFiles = (req) => {
  for (const file of Object.values(req.files ?? {}).flat()) {
    if (file.tempFilePath) fs.rm(file.tempFilePath, { force: true }).catch(() => {});
  }
};

export const upload = [
  (req, res, next) => {
    res.once("close", () => removeTempFiles(req));
    next();
  },
  read,
];
