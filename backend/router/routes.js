/*
    URL ROUTING

    This page handles all the ways that routing is done.
    Controllers and operations will be called as per the routing process.
 */

const express = require("express");
const authError = require("../controllers/auth-controllers");
const handleAuth = require("../auth/auth-routes");
const staffFormControllers = require("../controllers/staff-form-controllers");
const generalControllers = require("../controllers/general-controllers");
const clientFormControllers = require("../controllers/client-form-controllers");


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

// For routing staff forms
router.route("/staff/item/get").get(staffFormControllers.staffGetAllItems);
router.route("/staff/item/get/:id").get(staffFormControllers.staffGetSingleItem);
router.route("/staff/item/post/").post(staffFormControllers.staffPostItem);
router.route("/staff/item/patch/:id").patch(staffFormControllers.staffPatchItem);
router.route("/staff/item/delete/:id").delete(staffFormControllers.staffDeleteItem);

// TODO: Routing Client Forms.
router.route("/client/item/post").post(clientFormControllers.clientPostItem);
router.route("/report.html").post(clientFormControllers.clientPostItem) // This is where the report.html form goes through.

module.exports = router;


