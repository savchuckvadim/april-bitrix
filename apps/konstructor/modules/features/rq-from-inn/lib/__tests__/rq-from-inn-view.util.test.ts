import { describe, expect, it } from 'vitest';
import type { RqLookupParty } from '@/modules/entities/bx-rq/model/dto';
import { buildRqFromInnTypeOptions } from '../rq-from-inn-type.util';
import {
    buildRqFromInnView,
    MANUAL_NOTE,
    openRqFromInnSession,
    PERSON_NOTE,
    type RqFromInnContext,
} from '../rq-from-inn-view.util';

const party = (patch: Partial<RqLookupParty>): RqLookupParty =>
    ({
        type: 'LEGAL',
        branchType: 'MAIN',
        inn: '7707083893',
        kpp: '773601001',
        ogrn: '1027700132195',
        fullName: 'Публичное акционерное общество «Ромашка»',
        shortName: 'ПАО «Ромашка»',
        opf: null,
        address: 'г Москва, ул Вавилова, д 19',
        addressParts: null,
        directorName: null,
        directorPost: null,
        personName: null,
        okpo: null,
        oktmo: null,
        okved: null,
        status: 'ACTIVE',
        registrationDate: null,
        ...patch,
    }) as RqLookupParty;

const OPTIONS = buildRqFromInnTypeOptions([
    { code: 'commerc', name: 'Коммерческие' },
    { code: 'state', name: 'Бюджетники' },
    { code: 'ip', name: 'ИП' },
    { code: 'fiz', name: 'Физ. лицо' },
]);

const ORG: RqFromInnContext = { inn: '7707083893', options: OPTIONS, current: null };
const PERSON: RqFromInnContext = { inn: '500100732259', options: OPTIONS, current: null };

describe('окно «Реквизиты по ИНН»', () => {
    it('найдена организация, тип не задан: сводка, предвыбора нет, ИП и физлицо недоступны', () => {
        const session = openRqFromInnSession({ parties: [party({})], reason: null }, ORG);
        const view = buildRqFromInnView(session, ORG);

        expect(view.party?.title).toBe('ПАО «Ромашка»');
        expect(view.party?.rows).toEqual([
            { label: 'ИНН', value: '7707083893' },
            { label: 'КПП', value: '773601001' },
            { label: 'ОГРН', value: '1027700132195' },
            { label: 'Адрес', value: 'г Москва, ул Вавилова, д 19' },
        ]);
        expect(view.typeValue).toBe('');
        expect(view.canSubmit).toBe(false);
        expect(view.types.filter(type => type.disabled).map(type => type.code)).toEqual(['ip', 'fiz']);
        expect(view.innHint).toContain('10 цифр');
        expect(view.manualNote).toBeNull();
        expect(view.submitLabel).toBe('Создать');

        // менеджер выбрал «Бюджетники»: можно создавать
        expect(buildRqFromInnView({ ...session, typeCode: 'state' }, ORG).canSubmit).toBe(true);
    });

    it('найдена организация, в компании «Коммерческие»: тип остаётся, «Создать» доступна', () => {
        const context = { ...ORG, current: { code: 'commerc', name: 'Коммерческие', source: 'company' as const } };
        const view = buildRqFromInnView(openRqFromInnSession({ parties: [party({})], reason: null }, context), context);
        expect(view.typeValue).toBe('commerc');
        expect(view.mismatchNote).toBeNull();
        expect(view.canSubmit).toBe(true);
    });

    it('найден ИП: строка ОГРНИП, у ИП нет КПП', () => {
        const ip = party({ type: 'INDIVIDUAL', inn: '500100732259', kpp: null, ogrn: '304500116000157', shortName: 'ИП Петров П.П.' });
        const view = buildRqFromInnView(openRqFromInnSession({ parties: [ip], reason: null }, PERSON), PERSON);
        expect(view.party?.rows.map(row => row.label)).toEqual(['ИНН', 'ОГРНИП', 'Адрес']);
        expect(view.typeValue).toBe('ip');
    });

    it('в компании ИП, по реестру организация: пометка, тип выбирает менеджер', () => {
        const context = { ...ORG, current: { code: 'ip', name: 'ИП', source: 'company' as const } };
        const view = buildRqFromInnView(openRqFromInnSession({ parties: [party({})], reason: null }, context), context);
        expect(view.typeValue).toBe('');
        expect(view.canSubmit).toBe(false);
        expect(view.mismatchNote).toBe('В компании указан «ИП», по ИНН это организация.');
    });

    it('найден ИП, менеджер выбрал физлицо: пометка «только ИНН»', () => {
        const ip = party({ type: 'INDIVIDUAL', inn: '500100732259', kpp: null });
        const session = { ...openRqFromInnSession({ parties: [ip], reason: null }, PERSON), typeCode: 'fiz' };
        const view = buildRqFromInnView(session, PERSON);
        expect(view.personNote).toBe(PERSON_NOTE);
        expect(view.canSubmit).toBe(true);
    });

    it('несколько записей: выбор, сводка выбранной', () => {
        const branch = party({ branchType: 'BRANCH', kpp: '773602002' });
        const session = { ...openRqFromInnSession({ parties: [party({}), branch], reason: null }, ORG), partyIndex: 1 };
        const view = buildRqFromInnView(session, ORG);
        expect(view.partyChoices).toHaveLength(2);
        expect(view.partyValue).toBe('1');
        expect(view.party?.rows[1]).toEqual({ label: 'КПП', value: '773602002' });
    });

    it('данных нет: пометка и причина, тип не задан — выбор обязателен, «Продолжить»', () => {
        const session = openRqFromInnSession({ parties: [], reason: 'По этому ИНН в реестре ничего не найдено.' }, ORG);
        const view = buildRqFromInnView(session, ORG);
        expect(view.party).toBeNull();
        expect(view.manualNote).toBe(MANUAL_NOTE);
        expect(view.reason).toBe('По этому ИНН в реестре ничего не найдено.');
        expect(view.typeValue).toBe('');
        expect(view.canSubmit).toBe(false);
        expect(view.submitLabel).toBe('Продолжить');

        expect(buildRqFromInnView({ ...session, typeCode: 'state' }, ORG).canSubmit).toBe(true);
    });

    it('тип, не подходящий к ИНН, отправить нельзя', () => {
        const session = openRqFromInnSession({ parties: [], reason: null }, ORG);
        expect(buildRqFromInnView({ ...session, typeCode: 'ip' }, ORG).canSubmit).toBe(false);
    });
});
