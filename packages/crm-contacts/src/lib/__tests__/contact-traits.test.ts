import { describe, expect, it } from 'vitest';
import {
    readTraits,
    toTraitFields,
    traitOption,
    traitSelectKeys,
    traitWriteValue,
    traitsReportItems,
} from '../contact-traits.util';
import { CONTACT_TRAIT_CODES, isContactTraitCode } from '../contact-trait-codes';
import { PORTAL_CONTACT_FIELDS } from './fixtures';

describe('CONTACT_TRAIT_CODES', () => {
    it('девять признаков в порядке формы', () => {
        expect(CONTACT_TRAIT_CODES).toHaveLength(9);
        expect(CONTACT_TRAIT_CODES[0]).toBe('ork_is_lpr');
        expect(isContactTraitCode('ork_needs')).toBe(true);
        expect(isContactTraitCode('some_other_field')).toBe(false);
    });
});

describe('toTraitFields', () => {
    const fields = toTraitFields(PORTAL_CONTACT_FIELDS);

    it('берёт только известные коды, у которых есть значения для выбора', () => {
        expect(fields.map(field => field.code)).toEqual([
            'ork_is_lpr',
            'ork_is_most_user',
            'ork_contact_garant',
        ]);
    });

    it('ключ поля берёт из слепка портала, код в верхнем регистре для него не нужен', () => {
        expect(fields.find(field => field.code === 'ork_is_lpr')?.key).toBe('UF_CRM_ORK_LPR');
        expect(fields.find(field => field.code === 'ork_contact_garant')?.key).toBe('UF_CRM_ORK_GARANT');
    });

    it('значения несут код, имя, заголовок и id в Битриксе', () => {
        const lpr = fields.find(field => field.code === 'ork_is_lpr');
        expect(lpr?.options[2]).toEqual({
            code: 'lpr',
            name: 'ЛПР',
            title: 'ЛПР (заголовок)',
            bitrixId: 103,
        });
    });

    it('слепка нет: признаков нет', () => {
        expect(toTraitFields(undefined)).toEqual([]);
        expect(toTraitFields(null)).toEqual([]);
    });

    it('ключи для select запроса', () => {
        expect(traitSelectKeys(fields)).toEqual([
            'UF_CRM_ORK_LPR',
            'UF_CRM_ORK_MOST',
            'UF_CRM_ORK_GARANT',
        ]);
    });
});

describe('readTraits / traitOption', () => {
    const fields = toTraitFields(PORTAL_CONTACT_FIELDS);

    it('значение читается по id в Битриксе (строка или число)', () => {
        const traits = readTraits(
            { UF_CRM_ORK_LPR: '103', UF_CRM_ORK_MOST: 202, UF_CRM_ORK_GARANT: '' },
            fields,
        );
        expect(traits).toEqual({
            ork_is_lpr: 'lpr',
            ork_is_most_user: 'most_no',
            ork_contact_garant: '',
        });
    });

    it('«не задано» в разных видах и неизвестное значение читаются как пусто', () => {
        const traits = readTraits(
            { UF_CRM_ORK_LPR: null, UF_CRM_ORK_MOST: '0', UF_CRM_ORK_GARANT: '999' },
            fields,
        );
        expect(Object.values(traits)).toEqual(['', '', '']);
        // поле вообще не пришло в ответе
        expect(readTraits({}, fields).ork_is_lpr).toBe('');
    });

    it('выбранное значение признака', () => {
        const lpr = fields[0]!;
        expect(traitOption(lpr, { ork_is_lpr: 'advice' })?.name).toBe('Спросят совета');
        expect(traitOption(lpr, { ork_is_lpr: '' })).toBeNull();
        expect(traitOption(lpr, { ork_is_lpr: 'выдуманное' })).toBeNull();
        expect(traitOption(lpr, {})).toBeNull();
    });
});

describe('traitWriteValue', () => {
    const lpr = toTraitFields(PORTAL_CONTACT_FIELDS)[0]!;

    it('пишется id значения в Битриксе', () => {
        expect(traitWriteValue(lpr, 'advice')).toBe(102);
    });

    it('пустой код и код вне списка очищают поле', () => {
        expect(traitWriteValue(lpr, '')).toBe('');
        expect(traitWriteValue(lpr, 'выдуманное')).toBe('');
    });
});

describe('traitsReportItems', () => {
    const fields = toTraitFields(PORTAL_CONTACT_FIELDS);
    const contact = { traits: { ork_is_lpr: 'lpr', ork_is_most_user: '', ork_contact_garant: 'enemy' } };

    it('для отчёта: field и current с кодом и заголовком, пустые не идут', () => {
        expect(traitsReportItems(contact, fields)).toEqual([
            {
                field: { code: 'ork_is_lpr', title: 'Заголовок ork_is_lpr' },
                current: { code: 'lpr', title: 'ЛПР (заголовок)' },
            },
            {
                field: { code: 'ork_contact_garant', title: 'Заголовок ork_contact_garant' },
                current: { code: 'enemy', title: 'Противник Гаранта (заголовок)' },
            },
        ]);
    });
});
