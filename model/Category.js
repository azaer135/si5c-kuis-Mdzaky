const mongoose = require("mongoose");

const ICON_OPTIONS = ["🏷️", "🎓", "🏀", "🎨", "🤝", "🌱", "💻", "🎵", "📚", "🏆"];

const categorySchema = new mongoose.Schema({
  nama: { type: String, required: true, trim: true, maxlength: 60 },
  slug: { type: String, required: true, trim: true, lowercase: true, unique: true, maxlength: 60 },
  icon: { type: String, enum: ICON_OPTIONS, default: "🏷️" },
  aktif: { type: Boolean, default: true }
}, {
  collection: "categories",
  timestamps: true,
  versionKey: false
});

const Category = mongoose.model("Category", categorySchema);
const StudentOrganization = mongoose.model("StudentOrganization");

const defaultCategories = [
  { nama: "Akademik", slug: "akademik", icon: "🎓" },
  { nama: "Olahraga", slug: "olahraga", icon: "🏀" },
  { nama: "Seni", slug: "seni", icon: "🎨" },
  { nama: "Sosial", slug: "sosial", icon: "🤝" }
];

function toPublicCategory(document) {
  if (!document) return null;
  const item = document.toObject ? document.toObject() : document;
  return {
    id: String(item._id),
    nama: item.nama,
    slug: item.slug,
    icon: item.icon,
    aktif: item.aktif
  };
}

async function initialize() {
  await Category.createIndexes();
  for (const category of defaultCategories) {
    await Category.updateOne({ slug: category.slug }, { $setOnInsert: category }, { upsert: true });
  }

  // Backfill existing organizations from their legacy `jenis` value.
  for (const category of defaultCategories) {
    const document = await Category.findOne({ slug: category.slug }).select({ _id: 1 }).lean();
    if (document) {
      await StudentOrganization.updateMany(
        { jenis: category.slug, kategoriId: { $exists: false } },
        { $set: { kategoriId: document._id } }
      );
    }
  }
}

async function getAll() {
  const documents = await Category.find({ aktif: true }).sort({ nama: 1 }).lean();
  return documents.map(toPublicCategory);
}

async function getById(id) {
  return toPublicCategory(await Category.findById(id).lean());
}

async function findDocument(id) {
  if (mongoose.isValidObjectId(id)) return Category.findById(id);
  return Category.findOne({ slug: String(id).trim().toLowerCase() });
}

async function create(data) {
  const document = await Category.create(data);
  return toPublicCategory(document);
}

async function update(id, data) {
  const existing = await findDocument(id);
  if (!existing) return null;
  const oldSlug = existing.slug;
  Object.assign(existing, data);
  await existing.save();
  if (oldSlug !== existing.slug) {
    await StudentOrganization.updateMany(
      { kategoriId: existing._id },
      { $set: { jenis: existing.slug } }
    );
  }
  return toPublicCategory(existing);
}

async function remove(id) {
  const existing = await findDocument(id);
  if (!existing) return { found: false, inUse: false };
  const inUse = await StudentOrganization.exists({ kategoriId: existing._id });
  if (inUse) return { found: true, inUse: true };
  await existing.deleteOne();
  return { found: true, inUse: false };
}

module.exports = { Category, ICON_OPTIONS, initialize, getAll, getById, findDocument, create, update, remove, toPublicCategory };