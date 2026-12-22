const crypto = require("crypto");
const { User } = require("../model/userModels");
const sessions = require("../model/AuthSession");

const ADMIN_LOGIN_WINDOW_MS = 15 * 60 * 1000;
const ADMIN_MAX_ATTEMPTS = 5;
const adminLoginAttempts = new Map();

function makeError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function publicUser(user) {
  return { id: user.id, nama: user.nama, kelas: user.kelas };
}

async function register(req, res, next) {
  try {
    const nama = typeof req.body?.nama === "string" ? req.body.nama.trim() : "";
    const kelas = typeof req.body?.kelas === "string" ? req.body.kelas.trim() : "";

    if (!nama || !kelas) {
      throw makeError("Nama dan kelas wajib diisi", 400);
    }
    if (nama.length > 100 || kelas.length > 40) {
      throw makeError("Nama maksimal 100 karakter dan kelas maksimal 40 karakter", 400);
    }

    let user;
    for (let attempt = 0; attempt < 5 && !user; attempt += 1) {
      const id = `MHS-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      try {
        user = await User.create({ id, nama, kelas });
      } catch (error) {
        if (error.code !== 11000) throw error;
      }
    }
    if (!user) throw makeError("Gagal membuat ID pengguna. Silakan coba lagi", 503);

    res.status(201).json({
      status: "success",
      message: "Pendaftaran berhasil. Simpan ID untuk login.",
      data: publicUser(user)
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const id = typeof req.body?.id === "string" ? req.body.id.trim().toUpperCase() : "";
    if (!id) throw makeError("ID pengguna wajib diisi", 400);

    const user = await User.findOne({ id }).lean();
    if (!user) throw makeError("ID pengguna tidak ditemukan. Periksa kembali atau daftar terlebih dahulu", 401);
    const token = await sessions.create(user.id);

    res.status(200).json({
      status: "success",
      message: "Login berhasil",
      data: { ...publicUser(user), token }
    });
  } catch (error) {
    next(error);
  }
}

async function logout(req, res, next) {
  try {
    await sessions.revoke(req.sessionToken);
    res.status(200).json({ status: "success", message: "Logout berhasil", data: null });
  } catch (error) {
    next(error);
  }
}

function secureCodeEquals(candidate, configuredCode) {
  const candidateBuffer = Buffer.from(candidate);
  const configuredBuffer = Buffer.from(configuredCode);
  return candidateBuffer.length === configuredBuffer.length && crypto.timingSafeEqual(candidateBuffer, configuredBuffer);
}

async function adminLogin(req, res, next) {
  try {
    const configuredCode = process.env.ADMIN_CODE || "";
    if (!/^\d{8,32}$/.test(configuredCode)) {
      throw makeError("Login admin belum dikonfigurasi. Atur ADMIN_CODE angka (8–32 digit) di environment backend", 503);
    }

    const now = Date.now();
    const key = req.ip;
    const attempts = adminLoginAttempts.get(key);
    if (attempts && now - attempts.startedAt >= ADMIN_LOGIN_WINDOW_MS) adminLoginAttempts.delete(key);
    const current = adminLoginAttempts.get(key);
    if (current?.count >= ADMIN_MAX_ATTEMPTS) {
      throw makeError("Terlalu banyak percobaan. Coba lagi setelah 15 menit", 429);
    }

    const code = typeof req.body?.code === "string" ? req.body.code : "";
    if (!secureCodeEquals(code, configuredCode)) {
      const state = current && now - current.startedAt < ADMIN_LOGIN_WINDOW_MS
        ? current
        : { count: 0, startedAt: now };
      state.count += 1;
      adminLoginAttempts.set(key, state);
      throw makeError("Kode admin tidak cocok", 401);
    }

    adminLoginAttempts.delete(key);
    const token = await sessions.create("ADMIN", "admin");
    res.status(200).json({
      status: "success",
      message: "Login admin berhasil",
      data: { id: "ADMIN", nama: "Administrator", kelas: "Admin", role: "admin", token }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login, adminLogin, logout };

/*
 * LEGACY: autentikasi berbasis password dengan bcrypt/JWT.
 * Disimpan sebagai komentar, tidak dijalankan oleh aplikasi.
 * Path model/middleware pada implementasi lama juga perlu disesuaikan
 * jika alur password ini diaktifkan kembali.
 *
 * const bcrypt = require('bcrypt');
 * const jwt = require('jsonwebtoken');
 * const User = require('../models/userModel');
 * const { errorHttp } = require('../middlewares/errorHandler');
 *
 * const SALT_ROUNDS = 10;
 * const PASSWORD_MIN = 8;
 * const PASSWORD_MAKS_BYTE = 72;
 *
 * exports.register = async (req, res) => {
 *   const { username, password } = req.body;
 *   if (typeof password !== 'string' || password.length < PASSWORD_MIN) {
 *     throw errorHttp(400, `password wajib diisi, minimal ${PASSWORD_MIN} karakter`);
 *   }
 *   if (Buffer.byteLength(password) > PASSWORD_MAKS_BYTE) {
 *     throw errorHttp(400, `password maksimal ${PASSWORD_MAKS_BYTE} byte`);
 *   }
 *   const hashed = await bcrypt.hash(password, SALT_ROUNDS);
 *   const user = await User.create({ username, password: hashed });
 *   res.status(201).json({ id: user._id, username: user.username });
 * };
 *
 * Catatan: versi lama hanya mengimpor JWT, belum menerbitkan atau
 * memverifikasi token. Kunci rahasia JWT tidak boleh ditulis langsung
 * di source code; gunakan environment variable bila fitur ini dipakai.
 */
