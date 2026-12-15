import Redis from 'ioredis';

const MAX_MEMORY_ENTRIES = 500;
const memoryStore = new Map<string, { value: string; expiresAt: number }>();

let redisClient: Redis | null = null;
let redisReady = false;

const redisUrl = process.env.REDIS_URL?.trim();
if (redisUrl) {
    try {
        redisClient = new Redis(redisUrl, {
            lazyConnect: true,
            maxRetriesPerRequest: 1,
            connectTimeout: 3000,
            enableOfflineQueue: false,
            tls: redisUrl.startsWith('rediss://') ? {} : undefined,
        });

        redisClient.on('ready', () => {
            redisReady = true;
            console.log('✅ [Cache] Connected to Redis');
        });
        redisClient.on('error', (err) => {
            redisReady = false;
            console.warn('⚠️ [Cache] Redis unavailable, using in-memory fallback:', err?.message || err);
        });
        redisClient.on('close', () => {
            redisReady = false;
        });

        redisClient.connect().catch(() => {
            redisReady = false;
        });
    } catch {
        redisClient = null;
        redisReady = false;
    }
}

function evictExpiredAndBound(): void {
    const now = Date.now();
    for (const [k, entry] of memoryStore.entries()) {
        if (entry.expiresAt <= now) memoryStore.delete(k);
    }
    if (memoryStore.size > MAX_MEMORY_ENTRIES) {
        const firstKey = memoryStore.keys().next().value;
        if (firstKey) memoryStore.delete(firstKey);
    }
}

export const dentistCacheKeys = (dentistId?: string) => {
    const id = dentistId?.trim();
    if (!id) {
        return {
            prefix: '',
            profile: '',
            patients: '',
            patient: (_clinicId: string | number) => '',
            xrays: (_clinicId: string | number) => '',
        };
    }
    return {
        prefix: `dentsam:${id}:`,
        profile: `dentsam:${id}:profile`,
        patients: `dentsam:${id}:patients`,
        patient: (clinicId: string | number) => `dentsam:${id}:patient:${clinicId}`,
        xrays: (clinicId: string | number) => `dentsam:${id}:xrays:${clinicId}`,
    };
};

export async function cacheGet<T>(key: string): Promise<T | null> {
    if (!key) return null;
    if (redisClient && redisReady) {
        try {
            const raw = await redisClient.get(key);
            if (raw) return JSON.parse(raw) as T;
        } catch {
            // Fall through to in-memory cache
        }
    }

    const mem = memoryStore.get(key);
    if (!mem) return null;
    if (mem.expiresAt <= Date.now()) {
        memoryStore.delete(key);
        return null;
    }
    try {
        return JSON.parse(mem.value) as T;
    } catch {
        memoryStore.delete(key);
        return null;
    }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds = 120): Promise<void> {
    if (!key) return;
    const serialized = JSON.stringify(value);
    evictExpiredAndBound();
    memoryStore.set(key, {
        value: serialized,
        expiresAt: Date.now() + ttlSeconds * 1000,
    });

    if (redisClient && redisReady) {
        try {
            await redisClient.set(key, serialized, 'EX', ttlSeconds);
        } catch {
            // Best-effort Redis write; memory cache still updated
        }
    }
}

export async function cacheDel(...keys: string[]): Promise<void> {
    const cleanKeys = keys.filter(Boolean);
    for (const k of cleanKeys) memoryStore.delete(k);

    if (redisClient && redisReady && cleanKeys.length > 0) {
        try {
            await redisClient.del(...cleanKeys);
        } catch {
            // Best-effort cleanup
        }
    }
}

export async function cacheDelPrefix(prefix: string): Promise<void> {
    if (!prefix) return;
    for (const key of memoryStore.keys()) {
        if (key.startsWith(prefix)) memoryStore.delete(key);
    }

    if (redisClient && redisReady) {
        try {
            let cursor = '0';
            do {
                const [nextCursor, found] = await redisClient.scan(cursor, 'MATCH', `${prefix}*`, 'COUNT', 100);
                cursor = nextCursor;
                if (found.length > 0) {
                    await redisClient.del(...found);
                }
            } while (cursor !== '0');
        } catch {
            // Best-effort cleanup
        }
    }
}
