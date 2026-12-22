const mongoose = require("mongoose");
const model = require("../model/StudentOrganization");
function makeError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validateBody(body) {
  const { nama, jenis, ketua, tahunBerdiri, jumlahAnggota } = body || {};

  if (typeof nama !== "string" || !nama.trim() ||
      (typeof body?.kategoriId !== "string" && (typeof jenis !== "string" || !jenis.trim())) ||
      typeof ketua !== "string" || !ketua.trim() ||
      jumlahAnggota === undefined || jumlahAnggota === null) {
    throw makeError("Field wajib: nama, kategoriId (atau jenis), ketua, dan jumlahAnggota harus diisi", 400);
  }
  if (body?.kategoriId !== undefined && typeof body.kategoriId !== "string") {
    throw makeError("kategoriId harus berupa string", 400);
  }
  if (body?.kategoriId && !mongoose.isValidObjectId(body.kategoriId)) {
    throw makeError("kategoriId tidak valid", 400);
  }
  if (typeof jumlahAnggota !== "number" || !Number.isFinite(jumlahAnggota) || jumlahAnggota < 0) {
    throw makeError("jumlahAnggota harus berupa angka dan tidak boleh negatif", 400);
  }
  if (tahunBerdiri !== undefined && (typeof tahunBerdiri !== "number" || !Number.isFinite(tahunBerdiri))) {
    throw makeError("tahunBerdiri harus berupa angka", 400);
  }
}

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw makeError("ID harus berupa bilangan bulat positif", 400);
  }
  return id;
}

async function getAll(req, res, next) {
  try {
    res.status(200).json(await model.getAll(req.query.kategori || req.query.jenis, req.user?.id));
  } catch (error) { next(error); }
}

async function getById(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const item = await model.getById(id, req.user?.id);
    if (!item) throw makeError(`Data organisasi mahasiswa dengan id ${id} tidak ditemukan`, 404);
    res.status(200).json(item);
  } catch (error) { next(error); }
}

async function create(req, res, next) {
  try {
    validateBody(req.body);
    const item = await model.create(req.body, req.user.id);
    res.status(201).json({ status: "success", message: "Data organisasi mahasiswa berhasil ditambahkan", data: item });
  } catch (error) { next(error); }
}

async function update(req, res, next) {
  try {
    const id = parseId(req.params.id);
    validateBody(req.body);
    const item = await model.update(id, req.body, req.user?.id);
    if (!item) throw makeError(`Data organisasi mahasiswa dengan id ${id} tidak ditemukan`, 404);
    res.status(200).json({ status: "success", message: `Data organisasi mahasiswa dengan id ${id} berhasil diperbarui`, data: item });
  } catch (error) { next(error); }
}

async function remove(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const item = await model.getById(id, req.user.id);
    if (!item) throw makeError(`Data organisasi mahasiswa dengan id ${id} tidak ditemukan`, 404);
    const isAdmin = req.user.role === "admin";
    if (!item.canDelete && !isAdmin) throw makeError("Hanya pembuat kegiatan atau admin yang dapat menghapus kegiatan ini", 403);
    if (!await model.remove(id, req.user.id, isAdmin)) throw makeError(`Data organisasi mahasiswa dengan id ${id} tidak ditemukan`, 404);
    res.status(200).json({ status: "success", message: `Data organisasi mahasiswa dengan id ${id} berhasil dihapus`, data: null });
  } catch (error) { next(error); }
}

async function join(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const item = await model.join(id, req.user.id);
    if (!item) throw makeError(`Data organisasi mahasiswa dengan id ${id} tidak ditemukan`, 404);
    res.status(200).json({ status: "success", message: "Berhasil bergabung", data: item });
  } catch (error) { next(error); }
}

async function leave(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const item = await model.leave(id, req.user.id);
    if (!item) throw makeError(`Data organisasi mahasiswa dengan id ${id} tidak ditemukan`, 404);
    res.status(200).json({ status: "success", message: "Berhasil keluar", data: item });
  } catch (error) { next(error); }
}

module.exports = { getAll, getById, create, update, remove, join, leave };
