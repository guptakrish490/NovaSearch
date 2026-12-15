import dotenv from "dotenv";
dotenv.config();

export const PORT = Number(process.env.PORT);
export const DATABASE_URL = String(process.env.DATABASE_URL);
