const express = require("express");
const generalController = require("../controllers/generalController");
const { protect, restrictTo } = require("../controllers/authController");

const generalRouter = express.Router();

generalRouter.use(protect);

generalRouter.get("/", generalController.getAllGeneralMatters);
generalRouter.get("/stats", generalController.getGeneralStats);

generalRouter
  .route("/:matterId/details")
  .get(generalController.getGeneralDetails)
  .post(restrictTo("admin", "lawyer"), generalController.createGeneralDetails)
  .patch(restrictTo("admin", "lawyer"), generalController.updateGeneralDetails);

module.exports = generalRouter;
