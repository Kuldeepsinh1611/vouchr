const express = require("express");
const cors = require("cors");
const path = require("path");

require("dotenv").config();

const routes = require("./routes");
const { sequelize, connectDatabase } = require("./config/database");
const resetDatabase = require("./utils/resetDatabase");

require("./models");

const app = express();

app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.length === 0) {
                return callback(null, true);
            }
            const normalized = origin.replace(/\/+$/, "");
            if (
                allowedOrigins.includes(normalized) ||
                /^http:\/\/localhost:\d+$/.test(normalized)
            ) {
                return callback(null, true);
            }
            return callback(new Error("Not allowed by CORS"));
        },
        credentials: true,
    })
);
app.use(
    express.json({
        verify: (req, res, buf) => {
            req.rawBody = buf;
        },
    })
);
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
    res.json({ status: "ok", service: "Vouchr API" });
});

app.use("/api", routes);

const startServer = async () => {
    await connectDatabase();

    const shouldAlter =
        process.env.DB_SYNC_ALTER === "true" ||
        (process.env.DB_SYNC_ALTER !== "false" && process.env.NODE_ENV !== "production");

    await sequelize.sync({
        alter: shouldAlter,
    });

    app.listen(PORT, () => {
        console.log(`Vouchr server running on port ${PORT}`);
    });
};

startServer();