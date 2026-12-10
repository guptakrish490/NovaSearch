import { PORT } from "../../../configs/env.config.js";
import app from "./app.js";
import pool from "../../../configs/db.config.js";

const start = async () => {
    try {
        const result = await pool.query("select 1;");
        console.log("PostgreSQL is connected.")

        await app.listen({
            port: PORT,
            host: "0.0.0.0"
        });

        console.log(`Server running at http://localhost:${PORT}`);
    } catch (err) {
        app.log.error(err);
        process.exit(1);
    }
}

start();