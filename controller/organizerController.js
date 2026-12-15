const organizationModel = require("../model/StudentOrganization");

function makeError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function toOrganizer(organization) {
  return {
    id: organization.id,
    namaOrganisasi: organization.nama,
    namaOrganizer: organization.ketua,
    jenis: organization.jenis
  };
}

async function getAll(req, res, next) {
  try {
    const organizations = await organizationModel.getAll(req.query.jenis);
    res.status(200).json(organizations.map(toOrganizer));
  } catch (error) {
    next(error);
  }
}

async function getById(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      throw makeError("ID harus berupa bilangan bulat positif", 400);
    }

    const organization = await organizationModel.getById(id);
    if (!organization) {
      throw makeError(`Organizer untuk organisasi dengan id ${id} tidak ditemukan`, 404);
    }

    res.status(200).json(toOrganizer(organization));
  } catch (error) {
    next(error);
  }
}

module.exports = { getAll, getById };