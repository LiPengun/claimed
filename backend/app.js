/*
    MAIN OPERATIONS PAGE

    This page should for setting up the technicalities of the program startup.
    They can be middlewares, main or important function calls, etc.

    More focused components/controllers should be modulated to their respective areas.
 */

const express = require("express");
const routes = require("../backend/router/routes");

const app = express();

// Middleware calls.
// app.use(express.json()) should be used first, unless there's a need for more json technicality.
app.use(express.json());
app.use("/", routes);


module.exports = app;

