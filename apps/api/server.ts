import { DATABASE_URL, PORT } from "../../configs/env.config.js";
import redis from "../../configs/redis.config.js";
import { AppError } from "../../shared/errors/AppError.js";
import app from "./app.js";

const start = async () => {
    try {
        if (!PORT || !DATABASE_URL)
            throw new AppError(500, "Missing env credentials!", "ENV_ERROR");

        try {
            await redis.connect();
        } catch (err) {
            app.log.error({ err: err }, "[REDIS ERROR] Unable to connect to redis!");
        }

        await app.listen({
            port: PORT,
            host: "0.0.0.0",
        });

        console.log(`Server running at http://localhost:${PORT}`);
    } catch (err) {
        app.log.error(err);

        if (redis.isOpen) {
            await redis.quit();
        }

        process.exit(1);
    }
};

start();
