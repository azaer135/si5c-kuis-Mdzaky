const express = require("express");
const controller = require("../controller/membershipController");
const { requireAdmin, requireSession } = require("../middleware/sessionAuth");

const router = express.Router();

router.get("/", requireSession, controller.getAll);
router.delete("/:id", requireAdmin, controller.remove);

module.exports = router;