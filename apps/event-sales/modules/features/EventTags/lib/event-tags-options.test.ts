import { describe, expect, it } from 'vitest';
import { buildEventTagOptions, isPrefillMatched } from './event-tags-options';
import { toReportTagsDto } from './report-tags-dto';

const FIELD = 'UF_CRM_LAW_FORUM';
const lawForum = {
    code: 'law_forum',
    title: 'Юрфорум',
    types: ['presentation'],
    prefill: { entity: 'company' as const, field: FIELD },
};
const vip = { code: 'vip', title: 'VIP', types: [] };

describe('isPrefillMatched', () => {
    const prefill = { entity: 'company' as const, field: FIELD };

    it('булево поле: «1» — да, «0» и пусто — нет', () => {
        expect(isPrefillMatched(prefill, { [FIELD]: '1' })).toBe(true);
        expect(isPrefillMatched(prefill, { [FIELD]: '0' })).toBe(false);
        expect(isPrefillMatched(prefill, { [FIELD]: '' })).toBe(false);
        expect(isPrefillMatched(prefill, {})).toBe(false);
        expect(isPrefillMatched(prefill, null)).toBe(false);
    });

    it('с truthy — только перечисленные значения, многозначное — любое', () => {
        const byId = { ...prefill, truthy: ['5701'] };
        expect(isPrefillMatched(byId, { [FIELD]: '5701' })).toBe(true);
        expect(isPrefillMatched(byId, { [FIELD]: '5702' })).toBe(false);
        expect(isPrefillMatched(byId, { [FIELD]: ['5702', '5701'] })).toBe(
            true,
        );
    });
});

describe('buildEventTagOptions', () => {
    const base = {
        catalog: [lawForum, vip],
        eventTypes: ['presentation'],
        company: { [FIELD]: '1' },
        overrides: {},
    };

    it('признаки для типа события; «Юрфорум» отмечен по полю компании', () => {
        expect(buildEventTagOptions(base)).toEqual([
            { code: 'law_forum', title: 'Юрфорум', checked: true },
            { code: 'vip', title: 'VIP', checked: false },
        ]);
    });

    it('другой тип события — признак презентации не предлагается', () => {
        const options = buildEventTagOptions({ ...base, eventTypes: ['warm'] });
        expect(options.map(option => option.code)).toEqual(['vip']);
    });

    it('ручная отметка сильнее предзаполнения — менеджер снял признак', () => {
        const options = buildEventTagOptions({
            ...base,
            overrides: { law_forum: false, vip: true },
        });
        expect(options.map(option => option.checked)).toEqual([false, true]);
    });

    it('пустой каталог — пустой список (блока нет)', () => {
        expect(buildEventTagOptions({ ...base, catalog: [] })).toEqual([]);
    });
});

describe('toReportTagsDto', () => {
    it('нет отмеченных — поля нет; есть — массив кодов', () => {
        expect(toReportTagsDto([])).toEqual({});
        expect(toReportTagsDto(['law_forum'])).toEqual({ tags: ['law_forum'] });
    });
});
