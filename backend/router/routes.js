/*
    URL ROUTING

    This page handles all the ways that routing is done.
    Controllers and operations will be called as per the routing process.
 */

const express = require("express");
const serverControllers = require("../controllers/db-controllers");
const generalControllers = require("../controllers/general-controllers");
const authError = require("../controllers/auth-controllers");
const handleAuth = require("../auth/auth-routes");


// Express router function makes it easy to allocating the routing urls.
const router = express.Router();

// For routing general controllers.
// We can apply chaining with get/post/patch/delete with route.get(function).post(function)...
// Will do different things depending on the request despite using the same url.
router.route("/").get(generalControllers.getHome);

// For routing authentication controllers
// TODO: Handling the auths.
router.route("/api/").get(authError.handleAuth);
router.route("/api/auth/login").post(handleAuth.handleAuthRequest);

// For routing database controllers.
router.route("/item/get").get(serverControllers.getAllItems);
router.route("/item/get/:id").get(serverControllers.getSingleItem);
router.route("/item/post/:id").post(serverControllers.postItem);
router.route("/item/patch/:id").patch(serverControllers.patchItem);
router.route("/item/delete/:id").delete(serverControllers.deleteItem);


module.exports = router;
