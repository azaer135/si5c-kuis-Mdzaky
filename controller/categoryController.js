const mongoose = require("mongoose");
const model = require("../model/Category");
const DEFAULT_ICON = "🏷️";

function makeError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function slugify(value) {
  return value.trim().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function validateBody(body) {
  const nama = typeof body?.nama === "string" ? body.nama.trim() : "";
  const slug = typeof body?.slug === "string" && body.slug.trim()
    ? slugify(body.slug)
    : slugify(nama);
  const icon = body?.icon === undefined ? DEFAULT_ICON : body.icon;

  if (!nama || nama.length > 60) throw makeError("Nama kategori wajib diisi (maksimal 60 karakter)");
  if (!slug || slug.length > 60) throw makeError("Slug kategori wajib diisi (maksimal 60 karakter)");
  if (typeof icon !== "string" || !model.ICON_OPTIONS.includes(icon.trim())) {
    throw makeError("Icon harus dipilih dari 10 opsi yang tersedia");
  }
  if (body?.aktif !== undefined && typeof body.aktif !== "boolean") throw makeError("aktif harus berupa boolean");

  return { nama, slug, icon: icon.trim(), ...(body?.aktif === undefined ? {} : { aktif: body.aktif }) };
}

function validateId(value) {
  if (!mongoose.isValidObjectId(value)) throw makeError("ID kategori tidak valid", 400);
}

async function getAll(req, res, next) {
  try { res.status(200).json(await model.getAll()); }
  catch (error) { next(error); }
}

async function getById(req, res, next) {
  try {
    validateId(req.params.id);
    const item = await model.getById(req.params.id);
    if (!item) throw makeError("Kategori tidak ditemukan", 404);
    res.status(200).json(item);
  } catch (error) { next(error); }
}

async function create(req, res, next) {
  try {
    const item = await model.create(validateBody(req.body));
    res.status(201).json({ status: "success", message: "Kategori berhasil ditambahkan", data: item });
  } catch (error) {
    if (error.code === 11000) error = makeError("Slug kategori sudah digunakan", 409);
    next(error);
  }
}

async function update(req, res, next) {
  try {
    validateId(req.params.id);
    const item = await model.update(req.params.id, validateBody(req.body));
    if (!item) throw makeError("Kategori tidak ditemukan", 404);
    res.status(200).json({ status: "success", message: "Kategori berhasil diperbarui", data: item });
  } catch (error) {
    if (error.code === 11000) error = makeError("Slug kategori sudah digunakan", 409);
    next(error);
  }
}

async function remove(req, res, next) {
  try {
    validateId(req.params.id);
    const result = await model.remove(req.params.id);
    if (!result.found) throw makeError("Kategori tidak ditemukan", 404);
    if (result.inUse) throw makeError("Kategori masih digunakan organisasi dan tidak dapat dihapus", 409);
    res.status(200).json({ status: "success", message: "Kategori berhasil dihapus", data: null });
  } catch (error) { next(error); }
}

module.exports = { getAll, getById, create, update, remove };