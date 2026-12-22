require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const logger = require("./middleware/logger");
const organizationRoutes = require("./routes/studentorganizationRoute");
const categoryRoutes = require("./routes/categoriesRoute");
const membersRoutes = require("./routes/membersRoute");
const authRoutes = require("./routes/authRoutes");
const organizationModel = require("./model/StudentOrganization");
const userModel = require("./model/userModels");
const { notFound, errorHandler } = require("./middleware/error");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(logger);
app.use(cors({
  origin: process.env.CORS_ORIGIN || "http://localhost:5173",
  methods: ["GET", "POST", "PUT", "DELETE"]
}));
app.use(express.json());

// GET / - Informasi identitas API dan daftar endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    namaMahasiswa: "M.Dzaky Aburrahman",
    nim: "2428240148p",
    nomorTopik: 38,
    message: "RESTful API Student Organizations berjalan",
    endpoints: [
      "GET /student-organizations",
      "GET /categories",
      "GET /members",
      "DELETE /members/:id",
      "GET /categories/:id",
      "POST /categories",
      "PUT /categories/:id",
      "DELETE /categories/:id",
      "GET /student-organizations?jenis=seni",
      "GET /student-organizations/:id",
      "POST /auth/register",
      "POST /auth/login",
      "POST /auth/admin/login",
      "POST /auth/logout",
      "POST /student-organizations",
      "PUT /student-organizations/:id",
      "DELETE /student-organizations/:id",
      "POST /student-organizations/:id/join",
      "POST /student-organizations/:id/leave"
    ]
  });
});

app.use("/student-organizations", organizationRoutes);
app.use("/categories", categoryRoutes);
app.use("/members", membersRoutes);
app.use("/auth", authRoutes);

app.use(notFound);
app.use(errorHandler);

async function startServer() {
  const mongoUri = process.env.MONGODB_URI || process.env.DB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI atau DB_URI belum diatur pada file .env");
  }

  let databaseFromUri = "";
  try {
    databaseFromUri = decodeURIComponent(new URL(mongoUri).pathname.replace(/^\/+/, "").split("/")[0] || "");
  } catch {
    // Let Mongoose report malformed connection strings with its normal error.
  }
  const databaseName = process.env.MONGODB_DB || databaseFromUri || "dzaky";
  await mongoose.connect(mongoUri, { dbName: databaseName });
  await require("./model/AuthSession").initialize();
  await require("./model/Membership").initialize();
  await require("./model/Category").initialize();
  await organizationModel.initialize();
  await userModel.initialize();
  console.log(`Berhasil terhubung ke MongoDB (database: ${databaseName})`);

  app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Gagal terhubung atau memulai server:", error.message);
    process.exit(1);
  });
}

module.exports = app;
