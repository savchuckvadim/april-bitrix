import { describe, expect, it } from 'vitest';
import { EVENT_TAG_ERROR, EVENT_TAG_LIMITS } from '../consts/event-tags.const';
import {
    type EventTagRow,
    emptyEventTagRow,
    eventTagCodeFromTitle,
    isSaleOnlyRow,
    isSaleSourceRow,
    saleSourceNeedsChoice,
    withSaleSource,
    eventTagRowError,
    moveEventTagRow,
    parseEventTagRows,
    parseTruthyText,
    prefillFieldOptions,
    savedEventTagCodes,
    serializeEventTagRows,
    withEventTagTitle,
} from './event-tags';

const row = (patch: Partial<EventTagRow>): EventTagRow => ({ ...emptyEventTagRow(), ...patch });

describe('event-tags: значение ↔ строки формы', () => {
    it('критерий приёмки: «Юрфорум» на «Презентации» → ровно ожидаемый JSON', () => {
        const value = serializeEventTagRows([
            row({ code: 'law_forum', title: 'Юрфорум', types: ['presentation'] }),
        ]);
        expect(JSON.parse(value as string)).toEqual([
            { code: 'law_forum', title: 'Юрфорум', types: ['presentation'] },
        ]);
    });

    it('предзаполнение пишется с сущностью компании; truthy — только непустой', () => {
        const value = serializeEventTagRows([
            row({ code: 'a', title: 'A', prefill: { field: 'UF_CRM_1', truthy: [] } }),
            row({ code: 'b', title: 'B', prefill: { field: 'UF_CRM_2', truthy: ['1'] } }),
        ]);
        expect(JSON.parse(value as string)).toEqual([
            { code: 'a', title: 'A', types: [], prefill: { entity: 'company', field: 'UF_CRM_1' } },
            {
                code: 'b',
                title: 'B',
                types: [],
                prefill: { entity: 'company', field: 'UF_CRM_2', truthy: ['1'] },
            },
        ]);
    });

    it('название не обрезается при сборке — пробел между словами набирается', () => {
        const value = serializeEventTagRows([row({ code: 'yur', title: 'Юр ' })]);
        expect(JSON.parse(value as string)[0].title).toBe('Юр ');
    });

    it('пустой каталог — сброс (null)', () => {
        expect(serializeEventTagRows([])).toBeNull();
    });

    it('разбор: пусто — [], не JSON или не массив — null', () => {
        expect(parseEventTagRows(null)).toEqual([]);
        expect(parseEventTagRows('')).toEqual([]);
        expect(parseEventTagRows('[{')).toBeNull();
        expect(parseEventTagRows('{"code":"a"}')).toBeNull();
    });

    it('разбор туда-обратно сохраняет признак', () => {
        const source = [
            {
                code: 'law_forum',
                title: 'Юрфорум',
                types: ['presentation'],
                prefill: { entity: 'company', field: 'UF_CRM_7', truthy: ['1', 'да'] },
            },
        ];
        const rows = parseEventTagRows(JSON.stringify(source));
        expect(JSON.parse(serializeEventTagRows(rows ?? []) as string)).toEqual(source);
    });

    it('автоматический «Взят в работу» и не-объекты в форму не попадают', () => {
        const rows = parseEventTagRows(
            JSON.stringify([{ code: 'taken_to_work', title: 'Взят в работу' }, 'мусор', { code: 'a', title: 'A' }]),
        );
        expect(rows?.map(item => item.code)).toEqual(['a']);
    });

    it('коды сохранённых признаков — для запирания', () => {
        expect(savedEventTagCodes('[{"code":"a","title":"A"},{"title":"без кода"}]')).toEqual(
            new Set(['a']),
        );
        expect(savedEventTagCodes(null).size).toBe(0);
    });
});

describe('event-tags: код из названия', () => {
    it('транслит латиницей, слова через «_»', () => {
        expect(eventTagCodeFromTitle('Юрфорум')).toBe('yurforum');
        expect(eventTagCodeFromTitle('Юр. форум 2026')).toBe('yur_forum_2026');
        expect(eventTagCodeFromTitle('Щука-Ёж')).toBe('shchuka_ezh');
    });

    it('с цифры — префикс, пусто — пусто, длина — в пределе и без «_» на конце', () => {
        expect(eventTagCodeFromTitle('2 этап')).toBe('tag_2_etap');
        expect(eventTagCodeFromTitle('!!!')).toBe('');
        const long = eventTagCodeFromTitle('слово '.repeat(20));
        expect(long.length).toBeLessThanOrEqual(EVENT_TAG_LIMITS.codeLength);
        expect(long.endsWith('_')).toBe(false);
    });

    it('код нового признака следует за названием, пока его не правили', () => {
        const typed = withEventTagTitle(row({}), 'Юр', false);
        expect(typed.code).toBe('yur');
        expect(withEventTagTitle(typed, 'Юрфорум', false).code).toBe('yurforum');
        const edited = { ...typed, code: 'law_forum' };
        expect(withEventTagTitle(edited, 'Юрфорум', false).code).toBe('law_forum');
    });

    it('код сохранённого признака при смене названия не меняется', () => {
        const saved = row({ code: 'yurforum', title: 'Юрфорум' });
        expect(withEventTagTitle(saved, 'Юридический форум', true)).toEqual({
            ...saved,
            title: 'Юридический форум',
        });
    });
});

describe('event-tags: проверка строки — тем же шаблоном, что на бэке', () => {
    const rows = [
        row({ code: 'law_forum', title: 'Юрфорум' }),
        row({ code: 'law_forum', title: 'Повтор' }),
        row({ code: 'Bad', title: 'Плохой' }),
        row({ code: 'a__b', title: 'Двойное' }),
        row({ code: 'taken_to_work', title: 'Авто' }),
        row({ code: '', title: 'Без кода' }),
        row({ code: 'x', title: ' ' }),
        row({ code: 'y', title: 'я'.repeat(EVENT_TAG_LIMITS.titleLength + 1) }),
    ];

    it('по каждой строке — своя ошибка, годная — без ошибки', () => {
        expect(rows.map((_, index) => eventTagRowError(rows, index))).toEqual([
            null,
            EVENT_TAG_ERROR.codeDuplicate,
            EVENT_TAG_ERROR.codePattern,
            EVENT_TAG_ERROR.codePattern,
            EVENT_TAG_ERROR.codeReserved,
            EVENT_TAG_ERROR.codeEmpty,
            EVENT_TAG_ERROR.titleEmpty,
            EVENT_TAG_ERROR.titleLong,
        ]);
    });

    it('«На решение» — тоже автоматический признак, код занят', () => {
        const auto = [row({ code: 'sent_to_decision', title: 'Руками' })];
        expect(eventTagRowError(auto, 0)).toBe(EVENT_TAG_ERROR.codeReserved);
    });
});

describe('event-tags: порядок, значения «да», поля компании', () => {
    it('сдвиг строки; за край — без изменений', () => {
        expect(moveEventTagRow(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
        expect(moveEventTagRow(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
        expect(moveEventTagRow(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    });

    it('значения «да» через запятую — без пустых и повторов', () => {
        expect(parseTruthyText(' 1, да,, 1 ')).toEqual(['1', 'да']);
    });

    it('поля компании: только UF_, имя в верхнем регистре; текущее не теряется', () => {
        const options = prefillFieldOptions(
            [
                { fieldName: 'uf_crm_1', title: 'Юрфорум' },
                { fieldName: 'TITLE', title: 'Название' },
            ],
            'UF_CRM_GONE',
        );
        expect(options).toEqual([
            { value: 'UF_CRM_GONE', label: 'UF_CRM_GONE', hint: '' },
            { value: 'UF_CRM_1', label: 'Юрфорум', hint: 'UF_CRM_1' },
        ]);
    });
});

/**
 * Источник продажи (21.12.2026): отметка добавляет или убирает тип «sale»;
 * он сохраняется в JSON и при разборе; у признака «для всех событий»
 * молча не ставится.
 */
describe('event-tags: источник продажи', () => {
    it('«sale» переживает разбор и сохранение', () => {
        const value = serializeEventTagRows([
            row({ code: 'law_forum', title: 'Юрфорум', types: ['presentation', 'sale'] }),
            row({ code: 'sale_src_xo', title: 'ХО', types: ['sale'] }),
        ]);
        expect(JSON.parse(value as string)).toEqual([
            { code: 'law_forum', title: 'Юрфорум', types: ['presentation', 'sale'] },
            { code: 'sale_src_xo', title: 'ХО', types: ['sale'] },
        ]);
        expect(parseEventTagRows(value)?.map(item => item.types)).toEqual([
            ['presentation', 'sale'],
            ['sale'],
        ]);
    });

    it('отметка добавляет «sale» в конец и убирает его, прочие типы на месте', () => {
        const forum = row({ code: 'law_forum', title: 'Юрфорум', types: ['presentation'] });
        const source = withSaleSource(forum, true);
        expect(source.types).toEqual(['presentation', 'sale']);
        expect(isSaleSourceRow(source)).toBe(true);
        expect(withSaleSource(source, false).types).toEqual(['presentation']);
        expect(withSaleSource(source, true).types).toEqual(['presentation', 'sale']);
    });

    it('только «sale» — только источник, в событиях не показывается', () => {
        expect(isSaleOnlyRow(row({ types: ['sale'] }))).toBe(true);
        expect(isSaleOnlyRow(row({ types: ['presentation', 'sale'] }))).toBe(false);
        expect(isSaleOnlyRow(row({ types: [] }))).toBe(false);
    });

    it('признак «для всех событий» — нужен явный выбор, а не молчаливое «только источник»', () => {
        expect(saleSourceNeedsChoice(row({ types: [] }))).toBe(true);
        expect(saleSourceNeedsChoice(row({ types: ['presentation'] }))).toBe(false);
        expect(saleSourceNeedsChoice(row({ types: ['sale'] }))).toBe(false);
    });

    it('строка с «sale» годна — ошибки нет', () => {
        expect(
            eventTagRowError([row({ code: 'sale_src_xo', title: 'ХО', types: ['sale'] })], 0),
        ).toBeNull();
    });
});
