const mongoose = require("mongoose");

const studentOrganizationSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  nama: { type: String, required: true, trim: true },
  jenis: { type: String, required: true },
  ketua: { type: String, required: true, trim: true },
  tahunBerdiri: { type: Number, default: null },
  jumlahAnggota: { type: Number, required: true }
}, {
  collection: "studentorganizations",
  versionKey: false
});

const StudentOrganization = mongoose.model("StudentOrganization", studentOrganizationSchema);

const initialOrganizations = [
  { id: 1, nama: "UKM Paduan Suara", jenis: "seni", ketua: "Maria Anggraini", tahunBerdiri: 2008, jumlahAnggota: 65 },
  { id: 2, nama: "UKM Basket", jenis: "olahraga", ketua: "Andi Pratama", tahunBerdiri: 2010, jumlahAnggota: 45 },
  { id: 3, nama: "UKM Robotika", jenis: "akademik", ketua: "Budi Santoso", tahunBerdiri: 2015, jumlahAnggota: 35 }
];

function toPublicOrganization(document) {
  if (!document) return null;
  const item = document.toObject ? document.toObject() : document;
  return {
    id: item.id,
    nama: item.nama,
    jenis: item.jenis,
    ketua: item.ketua,
    tahunBerdiri: item.tahunBerdiri,
    jumlahAnggota: item.jumlahAnggota
  };
}

async function initialize() {
  await StudentOrganization.createIndexes();
  if (await StudentOrganization.countDocuments() === 0) {
    await StudentOrganization.insertMany(initialOrganizations);
  }
}

async function getAll(jenis) {
  const documents = await StudentOrganization.find(jenis ? { jenis } : {}).sort({ id: 1 }).lean();
  return documents.map(toPublicOrganization);
}

async function getById(id) {
  const document = await StudentOrganization.findOne({ id }).lean();
  return toPublicOrganization(document);
}

async function create(data) {
  const latest = await StudentOrganization.findOne().sort({ id: -1 }).select({ id: 1 }).lean();
  const document = await StudentOrganization.create({
    id: latest ? latest.id + 1 : 1,
    nama: data.nama,
    jenis: data.jenis,
    ketua: data.ketua,
    tahunBerdiri: data.tahunBerdiri ?? null,
    jumlahAnggota: data.jumlahAnggota
  });
  return toPublicOrganization(document);
}

async function update(id, data) {
  const document = await StudentOrganization.findOneAndUpdate(
    { id },
    {
      nama: data.nama,
      jenis: data.jenis,
      ketua: data.ketua,
      tahunBerdiri: data.tahunBerdiri ?? null,
      jumlahAnggota: data.jumlahAnggota
    },
    { new: true, runValidators: true }
  );
  return toPublicOrganization(document);
}

async function remove(id) {
  const result = await StudentOrganization.deleteOne({ id });
  return result.deletedCount > 0;
}

async function join(id) {
  const document = await StudentOrganization.findOneAndUpdate(
    { id },
    { $inc: { jumlahAnggota: 1 } },
    { new: true, runValidators: true }
  );
  return toPublicOrganization(document);
}

async function leave(id) {
  const document = await StudentOrganization.findOneAndUpdate(
    { id, jumlahAnggota: { $gt: 0 } },
    { $inc: { jumlahAnggota: -1 } },
    { new: true, runValidators: true }
  );
  return toPublicOrganization(document);
}

module.exports = { initialize, getAll, getById, create, update, remove, join, leave };
