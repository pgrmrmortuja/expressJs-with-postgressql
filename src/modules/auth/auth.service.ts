import bcrypt from "bcryptjs";
import { pool } from "../../db";
import type { IAuth } from "./auth.interface";
import jwt  from "jsonwebtoken";
import config from "../../config";

const loginUserIntoDB = async (payload: IAuth) => {

    //check if the user exists
    const { email, password } = payload;

    const user = await pool.query(`
        SELECT * FROM users WHERE email=$1
        `, [email]);

    if (user.rowCount === 0) {
        throw new Error("Invalid credentials! No user found.")
    }

    //check if the password match
    const matchPassword = await bcrypt.compare(password, user.rows[0].password);

    if (!matchPassword) {
        throw new Error("Invalid credentials! Password is wrong.")
    }

    //check the user status
    if(!user.rows[0].is_active){
        throw new Error("Access Denied. User is inactive.")
    }

    //generate jwt token
    const jwtPayload = {
        id: user.rows[0].id,
        name: user.rows[0].name,
        email: user.rows[0].email,
        role: user.rows[0].role
    }

    delete user.rows[0].password;

    const accessToken = jwt.sign(jwtPayload, `${config.secret_key}`, {expiresIn: "1h"});
    
    const refreshToken = jwt.sign(jwtPayload, `${config.client_url}`, {expiresIn: "10d"});

    return {accessToken, refreshToken, user: user.rows[0]};

}

export const authService = {
    loginUserIntoDB
}