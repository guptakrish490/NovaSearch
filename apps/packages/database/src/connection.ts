import { Pool } from 'pg';
import { DATABASE_URL } from "../../../../configs/env.config.js";

export const pool = new Pool({
    connectionString: DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
});

pool.on('error', (error) => {
    console.error('Unexpected PostgreSQL database error:', error);
});

export default pool;
