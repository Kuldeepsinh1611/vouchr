const express = require("express");
const cors = require("cors");
require("dotenv").config();

const routes = require("./routes");
const { sequelize, connectDatabase } = require("./config/database");

require("./models");

const app = express();

const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api", routes);

const startServer = async () => {
    await connectDatabase();

    await sequelize.sync();

    app.listen(PORT, () => {
        console.log(`Vouchr server running on port ${PORT}`);
    });
};

startServer();