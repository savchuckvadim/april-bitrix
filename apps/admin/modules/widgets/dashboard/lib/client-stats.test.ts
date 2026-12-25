import { describe, expect, it } from 'vitest';
import { clientStats } from './client-stats';

describe('clientStats', () => {
    it('считает всех, действующих и отключённых', () => {
        expect(
            clientStats([
                { id: 1, name: 'А', is_active: true },
                { id: 2, name: 'Б', is_active: false },
                { id: 3, name: 'В', is_active: true },
            ]),
        ).toEqual({ total: 3, active: 2, inactive: 1 });
    });

    it('без признака активности клиент считается отключённым', () => {
        expect(clientStats([{ id: 1, name: 'А' }])).toEqual({
            total: 1,
            active: 0,
            inactive: 1,
        });
    });

    it('пустой список — нули', () => {
        expect(clientStats([])).toEqual({ total: 0, active: 0, inactive: 0 });
    });
});
