const sessions = require("../model/AuthSession");

function makeError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function getToken(req) {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+([a-f0-9]{64})$/i);
  return match ? match[1] : null;
}

function optionalSession(req, res, next) {
  const token = getToken(req);
  if (!token) return next();

  sessions.findByToken(token)
    .then((session) => {
      if (session) {
        req.user = { id: session.userId, role: session.role || "student" };
        req.sessionToken = token;
      }
      next();
    })
    .catch(next);
}

function requireSession(req, res, next) {
  optionalSession(req, res, (error) => {
    if (error) return next(error);
    if (!req.user) return next(makeError("Silakan login kembali untuk melakukan tindakan ini", 401));
    next();
  });
}

function requireAdmin(req, res, next) {
  requireSession(req, res, (error) => {
    if (error) return next(error);
    if (req.user.role !== "admin") return next(makeError("Akses khusus administrator", 403));
    next();
  });
}

module.exports = { optionalSession, requireSession, requireAdmin };