import type { ClientResponseDto } from '@workspace/nest-admin-api';
import { describe, expect, it } from 'vitest';
import { recentClients } from './recent-clients';

const client = (id: number, created_at?: string): ClientResponseDto => ({
    id,
    name: `Клиент ${id}`,
    created_at,
});

const idsOf = (clients: ClientResponseDto[]): number[] =>
    clients.map(({ id }) => id);

describe('recentClients', () => {
    it('новые первыми, не больше лимита', () => {
        const clients = [
            client(1, '2026-01-10T00:00:00.000Z'),
            client(2, '2026-03-10T00:00:00.000Z'),
            client(3, '2026-02-10T00:00:00.000Z'),
        ];

        expect(idsOf(recentClients(clients, 2))).toEqual([2, 3]);
    });

    it('без даты и с нечитаемой датой — в конце', () => {
        const clients = [
            client(1),
            client(2, 'не дата'),
            client(3, '2026-02-10T00:00:00.000Z'),
        ];

        expect(idsOf(recentClients(clients, 5))).toEqual([3, 1, 2]);
    });

    it('исходный список не меняется', () => {
        const clients = [
            client(1, '2026-01-10T00:00:00.000Z'),
            client(2, '2026-03-10T00:00:00.000Z'),
        ];

        recentClients(clients, 5);

        expect(idsOf(clients)).toEqual([1, 2]);
    });
});
