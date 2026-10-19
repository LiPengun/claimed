const express = require("express");
const controllers = require("../controllers/controllers");
const {getHome} = require("../controllers/controllers");

// Express router function makes it easy to allocating the routing urls.
const router = express.Router();

router.route("/").get(getHome);
router.route("/item/get").get(controllers.getAllItems);
router.route("/item/get/:id").get(controllers.getSingleItem);
router.route("/item/post/:id").post(controllers.postItem);
router.route("/item/patch/:id").patch(controllers.patchItem);
router.route("/item/delete/:id").delete(controllers.deleteItem);

module.exports = router;