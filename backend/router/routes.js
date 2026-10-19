/*
    URL ROUTING

    This page handles all the ways that routing is done.
    Controllers and operations will be called as per the routing process.
 */

const express = require("express");
const controllers = require("../controllers/controllers");

// Express router function makes it easy to allocating the routing urls.
const router = express.Router();

router.route("/").get(controllers.getHome);
router.route("/item/get").get(controllers.getAllItems);
router.route("/item/get/:id").get(controllers.getSingleItem);
router.route("/item/post/:id").post(controllers.postItem);
router.route("/item/patch/:id").patch(controllers.patchItem);
router.route("/item/delete/:id").delete(controllers.deleteItem);

module.exports = router;