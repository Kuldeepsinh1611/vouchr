const express = require("express");

const {
    createBusiness,
    getMyBusiness,
} = require("../controllers/business.controller");

const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

router.post("/", authenticate, createBusiness);
router.get("/me", authenticate, getMyBusiness);

module.exports = router;