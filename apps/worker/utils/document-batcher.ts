import {
    storeContentDocuments,
    type DocumentInsertInput,
} from "../../../packages/database/repositories/index.repository.js";

type PendingDocument = {
    document: DocumentInsertInput;
    resolve: (documentId: number) => void;
    reject: (error: unknown) => void;
};

const BATCH_SIZE = 5;
const FLUSH_INTERVAL = 100;

export const createDocumentBatcher = () => {
    const queue: PendingDocument[] = [];
    let timer: ReturnType<typeof setTimeout> | null = null;

    let flushing = false;

    const flush = async () => {
        if (flushing || queue.length === 0) return;

        flushing = true;

        if (timer) {
            clearTimeout(timer);
            timer = null;
        }

        try {
            while (queue.length > 0) {
                const batch = queue.splice(0, BATCH_SIZE);

                try {
                    const insertedDocuments = await storeContentDocuments(
                        batch.map((item) => item.document),
                    );

                    const documentIdMap = new Map(
                        insertedDocuments.map((doc) => [doc.url_id, doc.id]),
                    );

                    for (const item of batch) {
                        const documentId = documentIdMap.get(item.document.url_id);

                        if (documentId === undefined) {
                            throw new Error(
                                `Document insertion failed for URL ${item.document.url_id}`,
                            );
                        }

                        item.resolve(documentId);
                    }
                } catch (error) {
                    for (const item of batch) {
                        item.reject(error);
                    }
                }
            }
        } finally {
            flushing = false;

            if (queue.length > 0) {
                void flush();
            }
        }
    };

    const add = (document: DocumentInsertInput): Promise<number> => {
        return new Promise((resolve, reject) => {
            queue.push({
                document,
                resolve,
                reject,
            });

            if (queue.length >= BATCH_SIZE) {
                void flush();
                return;
            }

            if (!timer) {
                timer = setTimeout(() => {
                    void flush();
                }, FLUSH_INTERVAL);
            }
        });
    };

    return { add };
};
