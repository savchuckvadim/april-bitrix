import type { ClientResponseDto } from '@workspace/nest-admin-api';

/** Время создания; даты нет или она не читается — 0, такой клиент в конце. */
const createdTime = ({ created_at }: ClientResponseDto): number => {
    const time = created_at ? new Date(created_at).getTime() : 0;
    return Number.isNaN(time) ? 0 : time;
};

/** Последние добавленные клиенты: новые первыми, не больше `limit`. */
export const recentClients = (
    clients: readonly ClientResponseDto[],
    limit: number,
): ClientResponseDto[] =>
    [...clients].sort((a, b) => createdTime(b) - createdTime(a)).slice(0, limit);
