import { describe, expect, it } from 'vitest';
import { applyDraftPatch, blankContactDraft, contactToDraft } from '../contact-draft.util';
import { buildContactCreate, buildContactUpdate, isEmptyWrite } from '../contact-write.util';
import { toTraitFields } from '../contact-traits.util';
import { crmContact, PORTAL_CONTACT_FIELDS } from './fixtures';

const traitFields = toTraitFields(PORTAL_CONTACT_FIELDS);

describe('buildContactCreate', () => {
    it('собирает поля: обрезанные края, телефон без разделителей, компания и ответственный', () => {
        const draft = {
            ...blankContactDraft(traitFields),
            lastName: ' Петров ',
            name: 'Пётр',
            post: ' Главбух',
            phones: [{ id: null, value: '+7 (900) 111-22-33', type: 'MOBILE' }],
            emails: [{ id: null, value: ' p@firm.ru ', type: 'WORK' }],
        };

        expect(buildContactCreate(draft, traitFields, { companyId: 77, assignedById: 5 })).toEqual({
            LAST_NAME: 'Петров',
            NAME: 'Пётр',
            POST: 'Главбух',
            PHONE: [{ VALUE: '+79001112233', VALUE_TYPE: 'MOBILE' }],
            EMAIL: [{ VALUE: 'p@firm.ru', VALUE_TYPE: 'WORK' }],
            COMPANY_ID: 77,
            ASSIGNED_BY_ID: 5,
        });
    });

    it('пустое не отправляется: ни пустая почта, ни пустые поля, ни компания без id', () => {
        const draft = {
            ...blankContactDraft(traitFields),
            name: 'Пётр',
            phones: [{ id: null, value: '89001112233', type: 'WORK' }],
        };
        const fields = buildContactCreate(draft, traitFields, { companyId: null });
        expect(fields).toEqual({
            NAME: 'Пётр',
            PHONE: [{ VALUE: '89001112233', VALUE_TYPE: 'WORK' }],
        });
        expect('EMAIL' in fields).toBe(false);
        expect('COMPANY_ID' in fields).toBe(false);
    });

    it('выбранные признаки пишутся по ключам портала, id значения в Битриксе', () => {
        const draft = {
            ...blankContactDraft(traitFields),
            name: 'Пётр',
            traits: { ork_is_lpr: 'lpr', ork_is_most_user: '', ork_contact_garant: 'enemy' },
        };
        const fields = buildContactCreate(draft, traitFields);
        expect(fields.UF_CRM_ORK_LPR).toBe(103);
        expect(fields.UF_CRM_ORK_GARANT).toBe(303);
        expect('UF_CRM_ORK_MOST' in fields).toBe(false);
    });
});

describe('buildContactUpdate', () => {
    const current = crmContact({
        phones: [
            { id: '10', value: '+79000000001', type: 'MOBILE' },
            { id: '11', value: '+79000000002', type: 'WORK' },
        ],
        emails: [{ id: '20', value: 'old@firm.ru', type: 'WORK' }],
        traits: { ork_is_lpr: 'advice', ork_is_most_user: '', ork_contact_garant: '' },
    });

    it('ничего не менялось: пустой объект, запрос не нужен', () => {
        const patch = contactToDraft(current);
        expect(isEmptyWrite(buildContactUpdate(current, patch, traitFields))).toBe(true);
        expect(isEmptyWrite(buildContactUpdate(current, {}, traitFields))).toBe(true);
    });

    it('уходят только изменённые поля', () => {
        const fields = buildContactUpdate(current, { post: 'Владелец', name: 'Иван' }, traitFields);
        expect(fields).toEqual({ POST: 'Владелец' });
    });

    it('правка телефона идёт с ID записи, остальные записи не затрагиваются', () => {
        const draft = contactToDraft(current);
        draft.phones[0] = { ...draft.phones[0]!, value: '8 900 555-66-77' };
        expect(buildContactUpdate(current, { phones: draft.phones }, traitFields)).toEqual({
            PHONE: [{ ID: '10', VALUE: '89005556677', VALUE_TYPE: 'MOBILE' }],
        });
    });

    it('удаление почты: ID и пустое значение', () => {
        expect(buildContactUpdate(current, { emails: [] }, traitFields)).toEqual({
            EMAIL: [{ ID: '20', VALUE: '' }],
        });
    });

    it('признак: id нового значения, очистка пустой строкой, прежнее значение пропускается', () => {
        const fields = buildContactUpdate(
            current,
            { traits: { ork_is_lpr: '', ork_is_most_user: 'most_yes', ork_contact_garant: '' } },
            traitFields,
        );
        expect(fields).toEqual({ UF_CRM_ORK_LPR: '', UF_CRM_ORK_MOST: 201 });
    });

    it('патч одного признака не трогает остальные', () => {
        const fields = buildContactUpdate(current, { traits: { ork_contact_garant: 'fan' } }, traitFields);
        expect(fields).toEqual({ UF_CRM_ORK_GARANT: 301 });
    });
});

describe('applyDraftPatch', () => {
    it('патч поверх контакта: признаки сливаются по кодам', () => {
        const contact = crmContact({ traits: { ork_is_lpr: 'lpr', ork_contact_garant: 'fan' } });
        const draft = applyDraftPatch(contact, { post: 'Новый', traits: { ork_contact_garant: 'enemy' } });
        expect(draft.post).toBe('Новый');
        expect(draft.name).toBe('Иван');
        expect(draft.traits).toEqual({ ork_is_lpr: 'lpr', ork_contact_garant: 'enemy' });
    });
});

describe('blankContactDraft', () => {
    it('по одной пустой строке телефона и почты, признаки не заданы', () => {
        const draft = blankContactDraft(traitFields);
        expect(draft.phones).toEqual([{ id: null, value: '', type: 'WORK' }]);
        expect(draft.emails).toEqual([{ id: null, value: '', type: 'WORK' }]);
        expect(draft.traits).toEqual({ ork_is_lpr: '', ork_is_most_user: '', ork_contact_garant: '' });
    });
});
