const model = require("../model/Membership");
const mongoose = require("mongoose");

async function getAll(req, res, next) {
  try {
    res.status(200).json(await model.getAll(req.user.id));
  } catch (error) {
    next(error);
  }
}

async function remove(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      const error = new Error("ID keanggotaan tidak valid");
      error.status = 400;
      throw error;
    }
    const removedId = await model.removeById(req.params.id);
    if (!removedId) {
      const error = new Error("Data keanggotaan tidak ditemukan");
      error.status = 404;
      throw error;
    }
    res.status(200).json({ status: "success", message: "Anggota berhasil dikeluarkan", data: { id: removedId } });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAll, remove };