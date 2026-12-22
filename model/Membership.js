const mongoose = require("mongoose");

const membershipSchema = new mongoose.Schema({
  organizationId: { type: Number, required: true },
  userId: { type: String, required: true },
  joinedAt: { type: Date, default: Date.now }
}, {
  collection: "memberships",
  versionKey: false
});

membershipSchema.index({ organizationId: 1, userId: 1 }, { unique: true });
membershipSchema.index({ userId: 1, joinedAt: -1 });

const Membership = mongoose.model("Membership", membershipSchema);

async function initialize() {
  await Membership.createIndexes();
}

async function getAll(viewerId) {
  const memberships = await Membership.find().sort({ joinedAt: -1 }).lean();
  if (!memberships.length) return [];

  const userIds = [...new Set(memberships.map((membership) => membership.userId))];
  const organizationIds = [...new Set(memberships.map((membership) => membership.organizationId))];
  const [users, organizations] = await Promise.all([
    mongoose.model("User").find({ id: { $in: userIds } }).select({ id: 1, nama: 1, kelas: 1 }).lean(),
    mongoose.model("StudentOrganization").find({ id: { $in: organizationIds } }).populate("kategoriId").lean()
  ]);
  const usersById = new Map(users.map((user) => [user.id, user]));
  const organizationsById = new Map(organizations.map((organization) => [organization.id, organization]));

  return memberships.flatMap((membership) => {
    const user = usersById.get(membership.userId);
    const organization = organizationsById.get(membership.organizationId);
    if (!user || !organization) return [];

    return [{
      id: String(membership._id),
      nama: user.nama,
      kelas: user.kelas,
      isCurrentUser: membership.userId === viewerId,
      joinedAt: membership.joinedAt,
      organisasi: {
        id: organization.id,
        nama: organization.nama,
        kategori: organization.kategoriId ? {
          nama: organization.kategoriId.nama,
          slug: organization.kategoriId.slug,
          icon: organization.kategoriId.icon
        } : null
      }
    }];
  });
}

async function add(organizationId, userId) {
  const membership = await Membership.create({ organizationId, userId });
  return membership;
}

async function remove(organizationId, userId) {
  const result = await Membership.deleteOne({ organizationId, userId });
  return result.deletedCount > 0;
}

async function removeById(id) {
  const membership = await Membership.findByIdAndDelete(id);
  if (!membership) return null;
  await mongoose.model("StudentOrganization").updateOne(
    { id: membership.organizationId, jumlahAnggota: { $gt: 0 } },
    { $inc: { jumlahAnggota: -1 } }
  );
  return String(membership._id);
}

async function removeForOrganization(organizationId) {
  await Membership.deleteMany({ organizationId });
}

module.exports = { Membership, initialize, getAll, add, remove, removeById, removeForOrganization };