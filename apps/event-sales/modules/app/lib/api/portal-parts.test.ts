import { describe, expect, it } from 'vitest';
import { PORTAL_CACHE_VERSION } from '@workspace/pbx';
import { EVENT_SALES_PORTAL_PARTS } from './portal-parts';

describe('части портала «Звонков»', () => {
    /**
     * Состав и версия меняются вместе. Новая часть без новой версии — и до
     * суток браузер отдаёт сохранённый слепок, в котором её нет.
     */
    it('состав закреплён за версией сохранённого слепка', () => {
        expect({
            version: PORTAL_CACHE_VERSION,
            parts: [...EVENT_SALES_PORTAL_PARTS].sort(),
        }).toEqual({
            version: 1,
            parts: [
                'bitrixCallingTasksGroup',
                'bitrixDeal',
                'bitrixLists',
                'company',
                'contact',
                'lead',
            ],
        });
    });

    it('тяжёлые части, которых приложение не читает, не запрашиваются', () => {
        expect(EVENT_SALES_PORTAL_PARTS).not.toEqual(
            expect.arrayContaining(['smarts']),
        );
        expect(EVENT_SALES_PORTAL_PARTS).not.toEqual(
            expect.arrayContaining(['rpas']),
        );
    });
});
