const crypto = require("crypto");
const mongoose = require("mongoose");

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const authSessionSchema = new mongoose.Schema({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: String, required: true, index: true },
  role: { type: String, enum: ["student", "admin"], default: "student" },
  expiresAt: { type: Date, required: true, expires: 0 }
}, {
  collection: "authsessions",
  versionKey: false
});

const AuthSession = mongoose.model("AuthSession", authSessionSchema);

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function initialize() {
  await AuthSession.createIndexes();
}

async function create(userId, role = "student") {
  const token = crypto.randomBytes(32).toString("hex");
  await AuthSession.create({
    tokenHash: hashToken(token),
    userId,
    role,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS)
  });
  return token;
}

async function findByToken(token) {
  if (typeof token !== "string" || token.length !== 64) return null;
  return AuthSession.findOne({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() }
  }).lean();
}

async function revoke(token) {
  if (typeof token !== "string" || token.length !== 64) return;
  await AuthSession.deleteOne({ tokenHash: hashToken(token) });
}

module.exports = { initialize, create, findByToken, revoke };