const express = require("express");

const {
    createProduct,
    getProducts,
    updateProduct,
    deleteProduct,
} = require("../controllers/product.controller");

const { authenticate } = require("../middleware/auth.middleware");

const router = express.Router();

router.post("/", authenticate, createProduct);
router.get("/", authenticate, getProducts);
router.put("/:id", authenticate, updateProduct);
router.delete("/:id", authenticate, deleteProduct);

module.exports = router;