const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, trim: true, uppercase: true },
  nama: { type: String, required: true, trim: true },
  kelas: { type: String, required: true, trim: true },
  createdAt: { type: Date, default: Date.now }
}, {
  collection: "users",
  versionKey: false
});

const User = mongoose.model("User", userSchema);

async function initialize() {
  await User.createIndexes();
}

module.exports = { User, initialize };