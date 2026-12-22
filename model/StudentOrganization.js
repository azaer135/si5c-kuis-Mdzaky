const mongoose = require("mongoose");

const studentOrganizationSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  nama: { type: String, required: true, trim: true },
  jenis: { type: String, required: true },
  kategoriId: { type: mongoose.Schema.Types.ObjectId, ref: "Category", index: true },
  creatorId: { type: String, trim: true, default: null, index: true },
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

function toPublicOrganization(document, viewerId) {
  if (!document) return null;
  const item = document.toObject ? document.toObject() : document;
  return {
    id: item.id,
    nama: item.nama,
    jenis: item.jenis,
    kategoriId: item.kategoriId ? String(item.kategoriId._id || item.kategoriId) : null,
    kategori: item.kategoriId && item.kategoriId.nama ? {
      id: String(item.kategoriId._id),
      nama: item.kategoriId.nama,
      slug: item.kategoriId.slug,
      icon: item.kategoriId.icon
    } : null,
    ketua: item.ketua,
    tahunBerdiri: item.tahunBerdiri,
    jumlahAnggota: item.jumlahAnggota,
    canDelete: Boolean(viewerId && item.creatorId === viewerId)
  };
}

async function initialize() {
  await StudentOrganization.createIndexes();
  if (await StudentOrganization.countDocuments() === 0) {
    await StudentOrganization.insertMany(initialOrganizations);
  }
  const Category = mongoose.model("Category");
  const categories = await Category.find().select({ _id: 1, slug: 1 }).lean();
  for (const category of categories) {
    await StudentOrganization.updateMany(
      { jenis: category.slug, $or: [{ kategoriId: { $exists: false } }, { kategoriId: null }] },
      { $set: { kategoriId: category._id } }
    );
  }
}

async function getAll(jenis, viewerId) {
  let filter = {};
  if (jenis) {
    const Category = mongoose.model("Category");
    const category = await Category.findOne({ slug: String(jenis).trim().toLowerCase() }).select({ _id: 1 }).lean();
    filter = category ? { kategoriId: category._id } : { jenis };
  }
  const documents = await StudentOrganization.find(filter).populate("kategoriId").sort({ id: 1 }).lean();
  return documents.map((document) => toPublicOrganization(document, viewerId));
}

async function getById(id, viewerId) {
  const document = await StudentOrganization.findOne({ id }).populate("kategoriId").lean();
  return toPublicOrganization(document, viewerId);
}

async function create(data, creatorId) {
  const category = await resolveCategory(data);
  const latest = await StudentOrganization.findOne().sort({ id: -1 }).select({ id: 1 }).lean();
  const document = await StudentOrganization.create({
    id: latest ? latest.id + 1 : 1,
    nama: data.nama,
    jenis: category.slug,
    kategoriId: category._id,
    creatorId,
    ketua: data.ketua,
    tahunBerdiri: data.tahunBerdiri ?? null,
    jumlahAnggota: data.jumlahAnggota
  });
  await document.populate("kategoriId");
  return toPublicOrganization(document, creatorId);
}

async function update(id, data, viewerId) {
  const category = await resolveCategory(data);
  const document = await StudentOrganization.findOneAndUpdate(
    { id },
    {
      nama: data.nama,
      jenis: category.slug,
      kategoriId: category._id,
      ketua: data.ketua,
      tahunBerdiri: data.tahunBerdiri ?? null,
      jumlahAnggota: data.jumlahAnggota
    },
    { new: true, runValidators: true }
  );
  if (document) await document.populate("kategoriId");
  return toPublicOrganization(document, viewerId);
}

async function resolveCategory(data) {
  const Category = mongoose.model("Category");
  const query = data.kategoriId
    ? { _id: data.kategoriId }
    : { slug: String(data.jenis || "").trim().toLowerCase() };
  const category = await Category.findOne({ ...query, aktif: true });
  if (!category) {
    const error = new Error("Kategori tidak ditemukan atau sedang nonaktif");
    error.status = 400;
    throw error;
  }
  return category;
}

async function remove(id, creatorId, isAdmin = false) {
  const result = await StudentOrganization.deleteOne(isAdmin ? { id } : { id, creatorId });
  if (result.deletedCount > 0 && mongoose.models.Membership) {
    await mongoose.model("Membership").deleteMany({ organizationId: id });
  }
  return result.deletedCount > 0;
}

async function join(id, viewerId) {
  const Membership = mongoose.model("Membership");
  const organizationExists = await StudentOrganization.exists({ id });
  if (!organizationExists) return null;

  try {
    await Membership.create({ organizationId: id, userId: viewerId });
  } catch (error) {
    if (error.code === 11000) {
      error.status = 409;
      error.message = "Anda sudah menjadi anggota organisasi ini";
    }
    throw error;
  }

  const document = await StudentOrganization.findOneAndUpdate(
    { id },
    { $inc: { jumlahAnggota: 1 } },
    { new: true, runValidators: true }
  );
  if (!document) {
    await Membership.deleteOne({ organizationId: id, userId: viewerId });
    return null;
  }
  if (document) await document.populate("kategoriId");
  return toPublicOrganization(document, viewerId);
}

async function leave(id, viewerId) {
  const Membership = mongoose.model("Membership");
  const organizationExists = await StudentOrganization.exists({ id });
  if (!organizationExists) return null;

  const membership = await Membership.findOneAndDelete({ organizationId: id, userId: viewerId });
  if (!membership) {
    const error = new Error("Anda belum menjadi anggota organisasi ini");
    error.status = 409;
    throw error;
  }

  const document = await StudentOrganization.findOneAndUpdate(
    { id, jumlahAnggota: { $gt: 0 } },
    { $inc: { jumlahAnggota: -1 } },
    { new: true, runValidators: true }
  );
  if (document) await document.populate("kategoriId");
  return toPublicOrganization(document, viewerId);
}

module.exports = { initialize, getAll, getById, create, update, remove, join, leave };
