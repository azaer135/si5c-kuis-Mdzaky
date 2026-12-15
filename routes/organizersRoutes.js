const express = require("express");
const organizerController = require("../controller/organizerController");

const router = express.Router();

router.get("/", organizerController.getAll);
router.get("/:id", organizerController.getById);

module.exports = router;