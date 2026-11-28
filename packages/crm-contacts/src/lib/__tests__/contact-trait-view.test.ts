import { describe, expect, it } from 'vitest';
import {
    CONTACT_SCALE_DIRECTION,
    currentOptionIndex,
    currentOptionName,
    keyTraitFields,
    shortFieldName,
    traitDirection,
    traitRamp,
    traitsProgress,
} from '../contact-trait-view.util';
import { CONTACT_TRAIT_CODES } from '../contact-trait-codes';
import { toTraitFields } from '../contact-traits.util';
import { PORTAL_CONTACT_FIELDS } from './fixtures';

const fields = toTraitFields(PORTAL_CONTACT_FIELDS);
const byCode = (code: string) => fields.find(field => field.code === code)!;

describe('shortFieldName', () => {
    it('режет отдельский префикс, смысл оставляет', () => {
        expect(shortFieldName('ОРК Принятие решений')).toBe('Принятие решений');
        expect(shortFieldName('орк  Потребности')).toBe('Потребности');
        expect(shortFieldName('ОП Статус клиента')).toBe('Статус клиента');
    });

    it('имя без префикса и «голый» ОРК не портит', () => {
        expect(shortFieldName('Статус клиента')).toBe('Статус клиента');
        expect(shortFieldName('ОРК')).toBe('ОРК');
        expect(shortFieldName('ОРКестр')).toBe('ОРКестр');
    });
});

describe('currentOptionIndex / currentOptionName', () => {
    const lpr = byCode('ork_is_lpr');

    it('находит позицию и имя выбранного значения', () => {
        expect(currentOptionIndex(lpr, { ork_is_lpr: 'advice' })).toBe(1);
        expect(currentOptionName(lpr, { ork_is_lpr: 'lpr' })).toBe('ЛПР');
    });

    it('не заполнено: -1 и null', () => {
        expect(currentOptionIndex(lpr, { ork_is_lpr: '' })).toBe(-1);
        expect(currentOptionIndex(lpr, {})).toBe(-1);
        expect(currentOptionName(lpr, {})).toBeNull();
        expect(currentOptionIndex(lpr, { ork_is_lpr: 'выдуманное' })).toBe(-1);
    });
});

describe('traitDirection / traitRamp', () => {
    it('поля-близнецы красятся в противоположные стороны', () => {
        expect(traitDirection('ork_contact_garant')).toBe('down');
        expect(traitDirection('ork_contact_concurent')).toBe('up');
        expect(traitRamp('ork_contact_garant')).not.toEqual(traitRamp('ork_contact_concurent'));
    });

    it('«Да → Нет» считается убыванием, метка из одного значения не оценивается', () => {
        expect(traitDirection('ork_is_most_user')).toBe('down');
        expect(traitDirection('ork_chk_garant')).toBe('down');
        expect(traitDirection('contact_client_status')).toBe('neutral');
    });

    it('лестницы «хуже → лучше» растут', () => {
        expect(traitDirection('ork_needs')).toBe('up');
        expect(traitDirection('ork_call_frequency')).toBe('up');
        expect(traitDirection('ork_is_lpr')).toBe('up');
    });

    it('незнакомый код не оценивается наугад', () => {
        expect(traitDirection('ork_something_new')).toBe('neutral');
    });

    it('у каждого признака направление задано явно', () => {
        for (const code of CONTACT_TRAIT_CODES) {
            expect(CONTACT_SCALE_DIRECTION[code]).toBeDefined();
        }
    });

    it('рампа только из токенов темы', () => {
        for (const code of [...CONTACT_TRAIT_CODES, 'unknown']) {
            expect(traitRamp(code).every(color => color.startsWith('var(--'))).toBe(true);
        }
    });
});

describe('keyTraitFields', () => {
    it('три ключевых признака в порядке «кто он, за нас или против», чего нет на портале пропускается', () => {
        expect(keyTraitFields(fields).map(field => field.code)).toEqual([
            'ork_is_lpr',
            'ork_contact_garant',
        ]);
        expect(keyTraitFields([])).toEqual([]);
    });
});

describe('traitsProgress', () => {
    it('считает заполненные из всех', () => {
        expect(traitsProgress({ traits: { ork_is_lpr: 'lpr', ork_is_most_user: '' } }, fields)).toEqual({
            filled: 1,
            total: 3,
        });
    });
});
