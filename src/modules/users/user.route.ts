import { Router } from "express";
import { userController } from "./user.controller";
import auth from "../../middleware/auth";
import { TUSER_ROLE } from "../../types";

//route = sub router, app = main router
const route = Router();

//get all user
route.get("/", auth(TUSER_ROLE.admin, TUSER_ROLE.agent), userController.getAllUsers);

//get single user
route.get("/:id", auth(TUSER_ROLE.admin, TUSER_ROLE.agent, TUSER_ROLE.user), userController.getSingleUser);

//create user
route.post("/", userController.createUser);

//update user
route.put("/:id",  auth(TUSER_ROLE.admin, TUSER_ROLE.agent, TUSER_ROLE.user), userController.updateUser);

//delete user
route.delete("/:id", userController.deleteUser);

export const userRoute = route;