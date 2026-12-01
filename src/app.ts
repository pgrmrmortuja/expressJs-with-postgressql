import express, { type Application, type Request, type Response } from "express";
import { userRoute } from "./modules/users/user.route";
import { profileRoute } from "./modules/profile/profile.route";
import { authRoute } from "./modules/auth/auth.route";
import logger from "./middleware/logger";
import globalErrorHandler from "./middleware/globalErrorHandler";
import cors from "cors";
import config from "./config";
import cookieParser from "cookie-parser";

const app: Application = express();

const corsOptions = {
    origin:[`${config.client_url}`],
    optionsSuccessStatus: 200
}

//Middleware
app.use(cors(corsOptions));

app.use(cookieParser());

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

//Custom Middleware
app.use(logger);

//Get
app.use("/api/v1/users", userRoute);

//Get 
app.use("/api/v1/users/:id", userRoute)

//Create 
app.use("/api/v1/users", userRoute);
app.use("/api/v1/profiles", profileRoute);
app.use("/api/v1/auth", authRoute);

//Update 
app.use("/api/v1/users/:id", userRoute)

//Delete 
app.use("/api/v1/users/:id", userRoute);

//Root route
app.get("/", async (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: "This is root route.",
        author: "pgrmrmortuja"
    })
})

//Global error handler
app.use(globalErrorHandler);

export default app