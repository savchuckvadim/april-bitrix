import { describe, expect, it } from 'vitest';
import type { PBXContactStateItem } from '../../type/pbx-contact-type';
import {
    getContactChanges,
    getContactDraft,
    getDraftErrors,
    type ContactDraft,
} from '../contact-edit';

const MOBILE = { ID: '71', VALUE_TYPE: 'MOBILE', VALUE: '+79001112233' };
const WORK = { ID: '72', VALUE_TYPE: 'WORK', VALUE: '+74951112233' };
const EMAIL = { ID: '73', VALUE_TYPE: 'WORK', VALUE: 'anna@example.com' };

const CONTACT: PBXContactStateItem = {
    ID: 15,
    NAME: 'Анна',
    LAST_NAME: 'Смирнова',
    POST: 'Бухгалтер',
    PHONE: [MOBILE],
    EMAIL: [EMAIL],
    COMMENTS: 'Звонить после обеда',
    fields: [],
};

const typed = (
    change: Partial<ContactDraft>,
    contact: PBXContactStateItem = CONTACT,
): ContactDraft => ({ ...getContactDraft(contact), ...change });

describe('что уходит на портал при правке контакта', () => {
    const getSent = (change: Partial<ContactDraft>, contact = CONTACT) =>
        getContactChanges(contact, typed(change, contact));

    it('ничего не менял — ничего', () => {
        expect(getSent({})).toEqual({});
        expect(getSent({ NAME: ' Анна ', PHONE: '+79001112233 ' })).toEqual({});
    });

    it('поля, которых в Битриксе нет, изменёнными не считаются', () => {
        const empty: PBXContactStateItem = {
            ID: 16,
            NAME: null,
            POST: null,
            fields: [],
        };
        expect(getSent({}, empty)).toEqual({});
        expect(getSent({ PHONE: ' ', EMAIL: '' }, empty)).toEqual({});
    });

    it('сменил телефон — та же запись по ID, тип прежний', () => {
        expect(getSent({ PHONE: '+79004445566' })).toEqual({
            PHONE: [{ ID: '71', VALUE_TYPE: 'MOBILE', VALUE: '+79004445566' }],
        });
    });

    it('телефонов несколько — меняется первый, остальные не трогаем', () => {
        const contact = { ...CONTACT, PHONE: [MOBILE, WORK] };
        expect(getSent({ PHONE: '+79004445566' }, contact).PHONE).toEqual([
            { ID: '71', VALUE_TYPE: 'MOBILE', VALUE: '+79004445566' },
        ]);
    });

    it('телефона не было — новая запись', () => {
        const contact = { ...CONTACT, PHONE: undefined };
        expect(getSent({ PHONE: '+79004445566' }, contact)).toEqual({
            PHONE: [{ VALUE: '+79004445566' }],
        });
    });

    it('стёр почту — запись удаляется по ID', () => {
        expect(getSent({ EMAIL: '' })).toEqual({
            EMAIL: [{ ID: '73', VALUE_TYPE: 'WORK', VALUE: '' }],
        });
    });

    it('изменил описание — только оно', () => {
        expect(getSent({ COMMENTS: 'Звонить до обеда ' })).toEqual({
            COMMENTS: 'Звонить до обеда',
        });
    });

    it('стёр фамилию и должность — уходят пустыми', () => {
        expect(getSent({ LAST_NAME: '', POST: '' })).toEqual({
            LAST_NAME: '',
            POST: '',
        });
    });
});

describe('ошибки в окне правки', () => {
    const getErrors = (change: Partial<ContactDraft>, contact = CONTACT) =>
        getDraftErrors(contact, typed(change, contact));
    const NO_ERRORS = { NAME: '', EMAIL: '' };

    it('имя и фамилию стёрли', () => {
        expect(getErrors({ NAME: ' ', LAST_NAME: '' }).NAME).toBe(
            'Напишите имя контакта',
        );
        expect(getErrors({ NAME: '' })).toEqual(NO_ERRORS);
    });

    it('имени не было и раньше — менять остальное можно', () => {
        const unnamed = { ...CONTACT, NAME: null, LAST_NAME: null };
        expect(getErrors({ POST: 'Директор' }, unnamed)).toEqual(NO_ERRORS);
    });

    it('новая почта с опечаткой', () => {
        expect(getErrors({ EMAIL: 'anna.example.com' }).EMAIL).toBe(
            'Некорректный email',
        );
        expect(getErrors({ EMAIL: '' })).toEqual(NO_ERRORS);
    });

    it('старая почта с опечаткой не мешает сменить телефон', () => {
        const contact = { ...CONTACT, EMAIL: [{ ...EMAIL, VALUE: 'нет' }] };
        expect(getErrors({ PHONE: '+79004445566' }, contact)).toEqual(
            NO_ERRORS,
        );
    });
});
