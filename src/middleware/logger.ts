import type { NextFunction, Request, Response } from "express";
import fs from "fs";

//Logger Middleware
const logger = async (req: Request, res: Response, next: NextFunction) => {
    const log = `\nMethod: ${req.method}, Url: ${req.url}, Time: ${Date.now()}\n`;

    fs.appendFile("logger.txt", log, (err) => {
        // console.log("Logger Error",err);
    })

    next();
}

export default logger;
