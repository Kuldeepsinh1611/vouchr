const crypto = require("crypto");

const TTL_MS = 10 * 60 * 1000; // 10 minutes
const pendingActions = new Map();

const cleanupExpired = () => {
    const now = Date.now();
    for (const [id, entry] of pendingActions.entries()) {
        if (entry.expiresAt <= now) {
            pendingActions.delete(id);
        }
    }
};

/**
 * Stores a destructive action (delete customer/product, cancel invoice) awaiting
 * explicit user confirmation via either the UI Confirm button or voice reply.
 */
const createPendingAction = ({ userId, actionType, summary, payload }) => {
    cleanupExpired();
    const id = crypto.randomBytes(12).toString("hex");
    const entry = {
        id,
        userId,
        actionType,
        summary,
        payload,
        createdAt: Date.now(),
        expiresAt: Date.now() + TTL_MS,
    };
    pendingActions.set(id, entry);
    return {
        id: entry.id,
        actionType: entry.actionType,
        summary: entry.summary,
    };
};

const getPendingAction = ({ id, userId }) => {
    cleanupExpired();
    const entry = pendingActions.get(id);
    if (!entry || entry.userId !== userId) {
        return null;
    }
    return entry;
};

const getLatestPendingAction = (userId) => {
    cleanupExpired();
    let latest = null;
    for (const entry of pendingActions.values()) {
        if (entry.userId === userId) {
            if (!latest || entry.createdAt > latest.createdAt) {
                latest = entry;
            }
        }
    }
    return latest;
};

const consumePendingAction = ({ id, userId }) => {
    const entry = getPendingAction({ id, userId });
    if (!entry) return null;
    pendingActions.delete(id);
    return entry;
};

const clearPendingAction = ({ id, userId }) => {
    const entry = getPendingAction({ id, userId });
    if (!entry) return false;
    pendingActions.delete(id);
    return true;
};

module.exports = {
    createPendingAction,
    getPendingAction,
    getLatestPendingAction,
    consumePendingAction,
    clearPendingAction,
};