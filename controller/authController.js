const crypto = require("crypto");
const { User } = require("../model/userModels");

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

    res.status(200).json({
      status: "success",
      message: "Login berhasil",
      data: publicUser(user)
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login };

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
