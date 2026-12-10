import { pool } from '../connection.js';

export const getHealth = async (): Promise<boolean> => {
    try {
        await pool.query('SELECT 1;');
        return true;
    } catch (error) {
        return false;
    }
};