import { pool } from "../../db";
import type { IUser } from "./user.interface";
import bcrypt from "bcryptjs";

//get all user
const getAllUsersFromDB = async () => {
    const result = await pool.query(`
            SELECT * FROM users
            `);

    return result;
}

//get single user
const getSingleUserFromDB = async (id: string) => {
    const result = await pool.query(`
            SELECT * FROM users WHERE id=$1 
            `, [id]);

    return result;
}

//create user
const createUserIntoDB = async (payload: IUser) => {
    const { name, email, age, password, role } = payload;

    const hashPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(`
            INSERT INTO users (name, email, age, password, role) VALUES ($1, $2, $3, $4, COALESCE($5, 'user')) RETURNING *
        ` , [name, email, age, hashPassword, role]);
        
    delete result.rows[0].password;
    
    return {result};
}

//update user
const updateUserFromDB = async (payload: IUser, id: string) => {
    const { name, age, password, is_active } = payload;

    const result = await pool.query(`
            UPDATE users
            SET
            name = COALESCE($1, name),
            age = COALESCE($2, age),
            password = COALESCE($3, password),
            is_Active = COALESCE($4, is_Active),
            updated_at = NOW()

            WHERE id=$5 RETURNING *
            `, [name ?? null, age ?? null, password ?? null, is_active ?? null, id])

    return result;
}

//delete user
const deleteUserFromDB = async (id: string) => {
    const result = await pool.query(`
            DELETE FROM users WHERE id=$1
            `, [id])

    return result;
}

export const userService = {
    getAllUsersFromDB,
    getSingleUserFromDB,
    createUserIntoDB,
    updateUserFromDB,
    deleteUserFromDB
}