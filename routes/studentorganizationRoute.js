const express = require("express");
const controller = require("../controller/studentOrganiztioncontroller");
const cekApiKey = require("../middleware/apikey");
const { optionalSession, requireSession } = require("../middleware/sessionAuth");
const router = express.Router();

// GET /student-organizations
// GET /student-organizations?jenis=seni
router.get("/", optionalSession, controller.getAll);

// GET /student-organizations/:id
router.get("/:id", optionalSession, controller.getById);

// POST /student-organizations/:id/join
// Header: x-api-key: alamak_12
router.post("/:id/join", cekApiKey, requireSession, controller.join);

// POST /student-organizations/:id/leave
// Header: x-api-key: alamak_12
router.post("/:id/leave", cekApiKey, requireSession, controller.leave);

// POST /student-organizations
// Header: x-api-key: alamak_12
// Body: { "nama":"UKM Paduan Suara", "jenis":"seni", "ketua":"Maria Anggraini", "tahunBerdiri":2008, "jumlahAnggota":65 }
router.post("/", cekApiKey, requireSession, controller.create);

// PUT /student-organizations/:id
// Header: x-api-key: alamak_12
// Body: { "nama":"UKM Paduan Suara", "jenis":"seni", "ketua":"Maria Anggraini", "tahunBerdiri":2008, "jumlahAnggota":65 }
router.put("/:id", cekApiKey, controller.update);

// DELETE /student-organizations/:id
// Header: x-api-key: alamak_12
router.delete("/:id", cekApiKey, requireSession, controller.remove);

module.exports = router;
