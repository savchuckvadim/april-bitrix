import { describe, expect, it } from 'vitest';
import {
    EVENT_TAG_LIMITS,
    eventTagAppliesToAny,
    parseEventTags,
} from './event-tags-catalog';

/**
 * Каталог признаков — зеркало бэкового parseEventTags: форма не должна
 * предлагать то, что сервер отбросит.
 */
describe('parseEventTags', () => {
    const lawForum = {
        code: 'law_forum',
        title: 'Юрфорум',
        types: ['presentation'],
        prefill: { entity: 'company', field: 'UF_CRM_1700000000' },
    };

    it('разбирает JSON-строку настройки', () => {
        expect(parseEventTags(JSON.stringify([lawForum]))).toEqual([lawForum]);
    });

    it('пусто, битый JSON, не массив — пустой каталог', () => {
        expect(parseEventTags('')).toEqual([]);
        expect(parseEventTags('[{')).toEqual([]);
        expect(parseEventTags('{}')).toEqual([]);
        expect(parseEventTags(undefined)).toEqual([]);
    });

    it('негодные записи, повторы и автоматический признак отбрасываются', () => {
        const tags = parseEventTags([
            { code: 'Bad', title: 'Заглавная' },
            { code: 'a__b', title: 'Двойное подчёркивание' },
            { code: 'tail_', title: 'Подчёркивание на конце' },
            { code: 'no_title', title: '' },
            { code: 'taken_to_work', title: 'Взят в работу' },
            { code: 'sent_to_decision', title: 'На решение' },
            { code: 'ok', title: 'Первый' },
            { code: 'ok', title: 'Повтор' },
        ]);
        expect(tags).toEqual([{ code: 'ok', title: 'Первый', types: [] }]);
    });

    it('предзаполнение — только компания и UF-поле', () => {
        const [good, bad] = parseEventTags([
            {
                code: 'a',
                title: 'A',
                prefill: { entity: 'company', field: 'UF_CRM_1', truthy: [1] },
            },
            { code: 'b', title: 'B', prefill: { entity: 'lead', field: 'UF_CRM_1' } },
        ]);
        expect(good?.prefill).toEqual({
            entity: 'company',
            field: 'UF_CRM_1',
            truthy: ['1'],
        });
        expect(bad?.prefill).toBeUndefined();
    });

    it('не больше предела записей', () => {
        const many = Array.from(
            { length: EVENT_TAG_LIMITS.entries + 3 },
            (_, i) => ({ code: `t${i}`, title: `T${i}` }),
        );
        expect(parseEventTags(many)).toHaveLength(EVENT_TAG_LIMITS.entries);
    });
});

describe('eventTagAppliesToAny', () => {
    it('без типов — для любого события; с типами — для совпавшего', () => {
        const all = { code: 'a', title: 'A', types: [] };
        const pres = { code: 'b', title: 'B', types: ['presentation'] };
        expect(eventTagAppliesToAny(all, [])).toBe(true);
        expect(eventTagAppliesToAny(pres, ['warm', 'presentation'])).toBe(true);
        expect(eventTagAppliesToAny(pres, ['warm'])).toBe(false);
    });
});
