import { getHealth } from "../../../../packages/database/src/repositories/health.repository.js";

export const healthService: () => Promise<boolean> = async () => {
    const result = await getHealth();
    return result;
}