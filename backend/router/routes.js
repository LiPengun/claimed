/*
    URL ROUTING

    This page handles all the ways that routing is done.
    Controllers and operations will be called as per the routing process.
 */

const express = require("express");
const serverControllers = require("../controllers/db-controllers");
const generalControllers = require("../controllers/general-controllers");

// Express router function makes it easy to allocating the routing urls.
const router = express.Router();

// General controllers.
router.route("/").get(generalControllers.getHome);

// Server controllers.
router.route("/item/get").get(serverControllers.getAllItems);
router.route("/item/get/:id").get(serverControllers.getSingleItem);
router.route("/item/post/:id").post(serverControllers.postItem);
router.route("/item/patch/:id").patch(serverControllers.patchItem);
router.route("/item/delete/:id").delete(serverControllers.deleteItem);


module.exports = router;
