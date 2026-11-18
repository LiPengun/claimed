
/*
    MAIN OPERATIONS PAGE

    This page should for setting up the technicalities of the program startup.
    They can be middlewares, main or important function calls, etc.

    More focused components/controllers should be modulated to their respective areas.
 */

const express = require("express");
const path = require("path");
const routes = require("../backend/router/routes");
const schedules = require("../backend/schedules");

const app = express();

// Middleware calls.
// app.use(express.json()) should be used first, unless there's a need for more json technicality.
app.use(express.json());

// Serves the frontend files (html pages, style.css) so links between pages work.
app.use(express.static(path.join(__dirname, "../frontend")));

// Lets the browser access photos saved in the uploads folder.
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/", routes);


// Schedules
schedules.run().then(() => {
    console.log("Schedules have started. ");
});

module.exports = app;
