import { cookieOptions } from "./cookieOptions.js";

export const sendToken = (user, statusCode, message, res) => {
  res.locals.user = user; // for the activity log
  const token = user.generateToken();
  res.status(statusCode).cookie("token", token,{
    expires: new Date(Date.now() + (Number(process.env.COOKIE_EXPIRES) || 7) * 24 * 60 * 60 * 1000), // days
    ...cookieOptions(),
  }).json({
    success: true,
    message,
    user,
  });
};
