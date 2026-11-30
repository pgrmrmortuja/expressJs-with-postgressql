import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config";
import { pool } from "../db";
import type { TRole } from "../types";

const auth = (...roles: TRole[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            //check is the token exists
            const token = req.headers.authorization;

            if (!token) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized access!"
                })
            }

            //verify the token
            const decode = jwt.verify(token as string, config.secret_key) as JwtPayload

            //check is the user exists
            const user = await pool.query(`
        SELECT * FROM users WHERE email=$1
        `, [decode.email])

            if (user.rowCount === 0) {
                return res.status(404).json({
                    success: false,
                    message: "User not found!"
                })
            }

            // check is the user status active
            if (!user.rows[0].is_active) {
                return res.status(403).json({
                    success: false,
                    message: "Forbidden!!"
                })
            }

            if (roles.length && !roles.includes(user.rows[0].role)) {
                return res.status(401).json({
                    success: false,
                    message: `Unauthorized access! Role: ${user.rows[0].role} don't have access.`
                })
            }

            req.user = decode;

            next();
        } catch (error) {
            next(error);
        }

    };
}

export default auth;