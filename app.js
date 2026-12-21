require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const logger = require("./middleware/logger");
const organizationRoutes = require("./routes/studentorganizationRoute");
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
      "GET /student-organizations?jenis=seni",
      "GET /student-organizations/:id",
      "POST /auth/register",
      "POST /auth/login",
      "POST /student-organizations",
      "PUT /student-organizations/:id",
      "DELETE /student-organizations/:id",
      "POST /student-organizations/:id/join",
      "POST /student-organizations/:id/leave"
    ]
  });
});

app.use("/student-organizations", organizationRoutes);
app.use("/auth", authRoutes);

app.use(notFound);
app.use(errorHandler);

async function startServer() {
  const mongoUri = process.env.MONGODB_URI || process.env.DB_URI;
  if (!mongoUri) {
    throw new Error("MONGODB_URI atau DB_URI belum diatur pada file .env");
  }

  const databaseName = process.env.MONGODB_DB || "dzaky";
  await mongoose.connect(mongoUri, { dbName: databaseName });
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
