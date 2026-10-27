
const dotenv = require("dotenv");
const mongoose = require("mongoose");

const app = require("./app");

dotenv.config({ path: "../config.env" });

const DB_URL = process.env.DB_URL;
const DB_NAME = process.env.DB_NAME;
const PORT = process.env.PORT || 8000;

// Connect to MongoDB before starting the server
mongoose.connect(DB_URL, { dbName: DB_NAME })
    .then(() => {
        console.log("DB Successfully connected.");

        app.listen(PORT, () => {
            console.log("Server has started.");
        });
    })
    .catch((error) => {
        console.error("Database connection failed:", error.message);
    });
