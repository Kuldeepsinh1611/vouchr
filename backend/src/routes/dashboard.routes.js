const express = require("express");

const {
    getDashboardData,
} = require("../controllers/dashboard.controller");

const {
    authenticate,
} = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/", authenticate, getDashboardData);

module.exports = router;