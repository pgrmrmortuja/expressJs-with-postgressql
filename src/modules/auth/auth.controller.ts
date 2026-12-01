import type { Request, Response } from "express";
import { authService } from "./auth.service";
import sendResponse from "../../utils/sendResponse";

// login
const loginUser = async (req: Request, res: Response) => {
    try {
        const result = await authService.loginUserIntoDB(req.body);

        const { refreshToken } = result;

        res.cookie("refreshToken", refreshToken, {
            secure: false, //http: false, https: true, In production: true.
            httpOnly: true, //prevent xss attack
            sameSite: "lax", // none, strict, lax -> prevent CSRF attack
            // maxAge: "10d",
            path: "/",
            domain: "localhost",

        })

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "User login successfully.",
            data: result
        })

    } catch (error: any) {
        sendResponse(res, {
            statusCode: 200,
            success: false,
            message: error?.message,
            error: error
        })
    }
};

//re generate token with refresh token
const generateToken = async (req: Request, res: Response) => {
    try {
        const result = await authService.generateAccessToken(req.cookies.refreshToken);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Access token generated successfully.",
            data: result
        })

    } catch (error: any) {
        sendResponse(res, {
            statusCode: 500,
            success: false,
            message: error?.message,
            error: error
        })
    }
};

export const authController = {
    loginUser,
    generateToken
}