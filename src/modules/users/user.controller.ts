import type { Request, Response } from "express";
import { pool } from "../../db";
import { userService } from "./user.service";
import sendResponse from "../../utils/sendResponse";

//get all user
const getAllUsers = async (req: Request, res: Response) => {
    try {
        const result = await userService.getAllUsersFromDB();

        if (result.rowCount === 0) {
            sendResponse(res, {
                statusCode: 404,
                success: false,
                message: "User not found!"
            })
        }

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Users retrived successfully.",
            data: result.rows
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: 500,
            success: false,
            message: error?.message,
            error: error
        })
    }
}

//get single user
const getSingleUser = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await userService.getSingleUserFromDB(id as string);

        if (result.rowCount === 0) {
            sendResponse(res, {
                statusCode: 404,
                success: false,
                message: "User not found!"
            })
        }

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "User retrived successfully.",
            data: result.rows[0]
        })

    } catch (error: any) {
        sendResponse(res, {
            statusCode: 500,
            success: false,
            message: error?.message,
            error: error
        })
    }
}

//create user
const createUser = async (req: Request, res: Response) => {
    try {
        // console.log(req.body);

        const result = await userService.createUserIntoDB(req.body);

        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "User created successfully!",
            data: result.rows
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: 500,
            success: false,
            message: error?.message,
            error: error
        })
    }
}

//update user
const updateUser = async (req: Request, res: Response) => {

    try {
        const { id } = req.params;

        const result = await userService.updateUserFromDB(req.body, id as string);

        if (result.rowCount === 0) {
            sendResponse(res, {
                statusCode: 201,
                success: false,
                message: "User not found!"
            })
        }

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "User data updated successfully!",
            data: result.rows[0]
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: 500,
            success: false,
            message: error?.message,
            error: error
        })
    }
}

//delete user
const deleteUser = async (req: Request, res: Response) => {

    try {
        const { id } = req.params;

        const result = await userService.deleteUserFromDB(id as string);

        if (result.rowCount === 0) {
            sendResponse(res, {
                statusCode: 404,
                success: false,
                message: "User not found!"
            })
        }

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "User deleted successfully!"
        })
    } catch (error: any) {
        sendResponse(res, {
            statusCode: 500,
            success: false,
            message: error?.message,
            error: error
        })
    }
}

export const userController = {
    getAllUsers,
    getSingleUser,
    createUser,
    updateUser,
    deleteUser
}