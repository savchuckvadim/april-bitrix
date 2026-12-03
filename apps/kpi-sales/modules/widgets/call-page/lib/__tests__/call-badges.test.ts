import { describe, expect, it } from 'vitest';
import type { CallPageCheckpointDto } from '@/modules/entities/call-page';
import { callBadgeRows, hasBadges } from '../call-badges';
import { goalCheckpoints } from './call-goal.fixtures';
import { checkpoint } from './call-page-view.fixtures';

/*
 * Бейджи: про клиента — только сказанное клиентом; про менеджера — сделанное,
 * несделанное обязательное и найденные ошибки. Неприменимое, спорное и
 * непроверенное не показывается.
 */

const texts = (rows: ReturnType<typeof callBadgeRows>) => ({
    client: rows.client.map(pill => [pill.text, pill.tone]),
    manager: rows.manager.map(pill => [pill.text, pill.tone]),
});

const one = (patch: Partial<CallPageCheckpointDto>) =>
    texts(callBadgeRows([checkpoint({ badge: 'Бейдж', ...patch })]));

describe('callBadgeRows — про клиента', () => {
    it('пункт о клиенте выполнен — зелёная плашка', () => {
        expect(one({ subject: 'client' })).toEqual({
            client: [['Бейдж', 'success']],
            manager: [],
        });
    });

    it('пункт о клиенте не выполнен — плашки нет, даже обязательный', () => {
        expect(one({ subject: 'client', status: 'missed', mandatory: true })).toEqual({
            client: [],
            manager: [],
        });
    });
});

describe('callBadgeRows — про менеджера', () => {
    it('проверка выполнена — зелёная', () => {
        expect(one({}).manager).toEqual([['Бейдж', 'success']]);
    });

    it('обязательная проверка не выполнена — красная с пометкой «не сделано»', () => {
        expect(one({ status: 'missed', mandatory: true }).manager).toEqual([
            ['Бейдж — не сделано', 'destructive'],
        ]);
    });

    it('необязательная проверка не выполнена — плашки нет', () => {
        expect(one({ status: 'missed', mandatory: false }).manager).toEqual([]);
    });

    it('ошибка найдена — красная, о ком бы ни была', () => {
        expect(one({ kind: 'error' }).manager).toEqual([['Бейдж', 'destructive']]);
        expect(one({ kind: 'error', subject: 'client' })).toEqual({
            client: [],
            manager: [['Бейдж', 'destructive']],
        });
    });

    it('ошибки нет — плашки нет', () => {
        expect(one({ kind: 'error', status: 'missed' }).manager).toEqual([]);
    });
});

describe('callBadgeRows — что не показывается', () => {
    it.each<[string, Partial<CallPageCheckpointDto>]>([
        ['не относится к звонку', { status: 'not_applicable' }],
        ['спорный', { disputed: true }],
        ['не проверен из-за сбоя', { unchecked: true, status: 'not_applicable' }],
        ['зависит от спорного', { dependsOnDisputed: true }],
        ['спорная ошибка', { kind: 'error', disputed: true }],
        ['спорный пропуск', { status: 'missed', disputed: true }],
    ])('%s — плашки нет', (_title, patch) => {
        expect(one(patch)).toEqual({ client: [], manager: [] });
    });

    it('у пункта нет бейджа или он пустой — плашки нет', () => {
        const rows = callBadgeRows([checkpoint(), checkpoint({ badge: '  ' })]);
        expect(hasBadges(rows)).toBe(false);
    });
});

describe('callBadgeRows — пункты методики целиком', () => {
    it('порядок пунктов сохраняется, подсветка переходит в плашку', () => {
        const rows = callBadgeRows(goalCheckpoints());
        expect(texts(rows)).toEqual({
            client: [['Хочет работать с нами', 'success']],
            manager: [
                ['Выяснил задачи', 'success'],
                ['Цена с выгодой — не сделано', 'destructive'],
                ['Перебивал', 'destructive'],
            ],
        });
        expect(rows.manager[0]?.highlightId).toBe('methodology-1');
        expect(rows.manager[1]?.highlightId).toBeNull();
        expect(hasBadges(rows)).toBe(true);
    });

    it('ключи плашек разные', () => {
        const rows = callBadgeRows([
            checkpoint({ badge: 'Один' }),
            checkpoint({ badge: 'Один' }),
        ]);
        expect(new Set(rows.manager.map(pill => pill.key)).size).toBe(2);
    });
});
