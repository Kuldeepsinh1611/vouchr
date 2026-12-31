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

app.use(cors());
app.use(
    express.json({
        verify: (req, res, buf) => {
            req.rawBody = buf;
        },
    })
);
app.use(express.urlencoded({ extended: true }));

app.use("/api", routes);

const startServer = async () => {
    // await resetDatabase(); // To Reset Database

    await connectDatabase();

    await sequelize.sync({
        alter: true,
    });

    app.listen(PORT, () => {
        console.log(`Vouchr server running on port ${PORT}`);
    });
};

startServer();