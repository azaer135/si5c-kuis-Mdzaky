const express = require('express');
const router = express.Router();
const controller = require('../controller/authController');
const { requireSession } = require('../middleware/sessionAuth');

router.post('/register', controller.register);
router.post('/login', controller.login);
router.post('/admin/login', controller.adminLogin);
router.post('/logout', requireSession, controller.logout);

module.exports = router;