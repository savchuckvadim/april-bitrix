import { describe, expect, it } from 'vitest';
import { portalsByClient } from './client-portals';

const marks = new Map([[13, 'нет владельца']]);

describe('portalsByClient', () => {
    it('порталы одной организации вместе, отметка — у своего', () => {
        const byClient = portalsByClient(
            [
                { id: 12, domain: 'a.bitrix24.ru', client_id: 6 },
                { id: 13, domain: 'b.bitrix24.ru', client_id: 6 },
                { id: 14, domain: 'c.bitrix24.ru', client_id: 7 },
            ],
            marks,
        );
        expect(byClient.get(6)).toEqual([
            { portalId: 12, domain: 'a.bitrix24.ru', ownerMark: null },
            {
                portalId: 13,
                domain: 'b.bitrix24.ru',
                ownerMark: 'нет владельца',
            },
        ]);
        expect(byClient.get(7)).toEqual([
            { portalId: 14, domain: 'c.bitrix24.ru', ownerMark: null },
        ]);
    });

    it('без организации или домена портал в список не попадает', () => {
        expect(
            portalsByClient(
                [
                    { id: 1, domain: 'a.bitrix24.ru' },
                    { id: 2, client_id: 6 },
                    { id: 3, domain: null, client_id: null },
                ],
                marks,
            ).size,
        ).toBe(0);
    });

    it('доска не загрузилась — порталы на месте, отметок нет', () => {
        expect(
            portalsByClient(
                [{ id: 13, domain: 'b.bitrix24.ru', client_id: 6 }],
                new Map(),
            ).get(6),
        ).toEqual([
            { portalId: 13, domain: 'b.bitrix24.ru', ownerMark: null },
        ]);
    });
});
