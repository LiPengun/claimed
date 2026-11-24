

/*
    SERVER OPERATIONS

    This page is only focused on handling the state of the server.

    It should not do much beyond this.
 */

// Make a config.env file and make the environment variables necessary for the project to work.
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const path = require("path");

const app = require(path.join(__dirname, "app"));

dotenv.config({path:path.join(__dirname, "../config.env")} );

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
