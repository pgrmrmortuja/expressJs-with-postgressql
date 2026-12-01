import dotenv from "dotenv"
import path from "path"

dotenv.config({
    path: path.join(process.cwd(), ".env")
})

const config = {
    port: process.env.PORT,
    client_url: process.env.CLIENT_URL,
    connection_string: process.env.DATABASE_URL as string,
    secret_key: process.env.SECRET_KEY as string,
    refresh_secret_key: process.env.REFRESH_SECRET_KEY as string
}

export default config;