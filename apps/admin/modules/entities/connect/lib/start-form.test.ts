import { describe, expect, it } from 'vitest';
import { START_ERROR } from '../consts/start.const';
import type { StartForm } from '../model';
import {
    clientOptions,
    initialStartForm,
    parseClientIdParam,
    startPayload,
    submitTitle,
    validateStartForm,
} from './start-form';

const newClient: StartForm = {
    mode: 'new',
    clientId: null,
    name: ' ООО Клиент ',
    email: ' info@client.ru ',
    domain: ' https://client.bitrix24.ru/ ',
    withOwner: true,
    ownerEmail: ' ivan@client.ru ',
    ownerLastName: ' Петров ',
    ownerFirstName: ' Иван ',
    ownerEmployee: 0,
};
const existing: StartForm = { ...newClient, mode: 'existing', clientId: 7 };
const noOwnerData = { ownerEmail: '', ownerLastName: '', ownerFirstName: '' };

describe('parseClientIdParam', () => {
    it('целое больше нуля, иначе null', () => {
        expect(parseClientIdParam('7')).toBe(7);
        [null, '', '0', '-1', '1.5', 'abc'].forEach(value =>
            expect(parseClientIdParam(value)).toBeNull(),
        );
    });
});

describe('initialStartForm', () => {
    it('без организации — новая, с организацией — она выбрана', () => {
        expect(initialStartForm(null)).toMatchObject({
            mode: 'new',
            clientId: null,
        });
        expect(initialStartForm(7)).toMatchObject({
            mode: 'existing',
            clientId: 7,
        });
    });

    it('портал заведён — домен вписан, название предложено по нему', () => {
        expect(initialStartForm(null, 'client.bitrix24.ru')).toMatchObject({
            domain: 'client.bitrix24.ru',
            name: 'client',
        });
        expect(initialStartForm(null)).toMatchObject({ domain: '', name: '' });
    });

    it('владельца заводим сразу, сотрудник не выбран', () => {
        expect(initialStartForm(null)).toMatchObject({
            withOwner: true,
            ownerEmployee: 0,
        });
    });
});

describe('validateStartForm', () => {
    it('заполненная форма — без ошибок', () => {
        expect(validateStartForm(newClient)).toEqual({});
        expect(validateStartForm(existing)).toEqual({});
    });

    it('пустая форма — всё обязательное сразу', () => {
        expect(validateStartForm(initialStartForm(null))).toEqual({
            name: START_ERROR.name,
            domain: START_ERROR.domain,
            ownerEmail: START_ERROR.ownerEmail,
            ownerLastName: START_ERROR.ownerLastName,
            ownerFirstName: START_ERROR.ownerFirstName,
        });
    });

    it('владельца сейчас не заводим — его поля не проверяются', () => {
        expect(
            validateStartForm({
                ...newClient,
                ...noOwnerData,
                withOwner: false,
            }),
        ).toEqual({});
    });

    it('email организации необязателен, но с «@»', () => {
        expect(validateStartForm({ ...newClient, email: '' })).toEqual({});
        expect(validateStartForm({ ...newClient, email: 'info' })).toEqual({
            email: START_ERROR.email,
        });
    });

    it('email владельца обязателен и полностью', () => {
        ['', ' ', 'ivan', 'ivan@', 'ivan@client'].forEach(ownerEmail =>
            expect(validateStartForm({ ...newClient, ownerEmail })).toEqual({
                ownerEmail: START_ERROR.ownerEmail,
            }),
        );
    });

    it('существующая не выбрана; поля новой не проверяются', () => {
        expect(
            validateStartForm({
                ...existing,
                clientId: null,
                name: '',
                email: 'info',
            }),
        ).toEqual({ client: START_ERROR.client });
    });
});

describe('startPayload', () => {
    const owner = {
        email: 'ivan@client.ru',
        firstName: 'Иван',
        lastName: 'Петров',
    };

    it('новая организация и владелец — без лишних пробелов', () => {
        expect(startPayload(newClient)).toEqual({
            domain: 'https://client.bitrix24.ru/',
            clientName: 'ООО Клиент',
            clientEmail: 'info@client.ru',
            owner,
        });
    });

    it('пустой email организации не отправляется', () => {
        expect(startPayload({ ...newClient, email: ' ' })).not.toHaveProperty(
            'clientEmail',
        );
    });

    it('существующая — только её номер', () => {
        expect(startPayload(existing)).toEqual({
            domain: 'https://client.bitrix24.ru/',
            clientId: 7,
            owner,
        });
    });

    it('выбран сотрудник Битрикс24 — его номер строкой', () => {
        const { owner: linked } = startPayload({
            ...newClient,
            ownerEmployee: 447,
        });
        expect(linked).toEqual({ ...owner, bitrixUserId: '447' });
    });

    it('переключатель выключен — о владельце ни слова', () => {
        expect(startPayload({ ...newClient, withOwner: false })).toEqual({
            domain: 'https://client.bitrix24.ru/',
            clientName: 'ООО Клиент',
            clientEmail: 'info@client.ru',
        });
    });
});

describe('submitTitle', () => {
    it('у заведённого портала — что сделаем с организацией', () => {
        expect(submitTitle('new', false)).toBe('Начать подключение');
        expect(submitTitle('existing', false)).toBe('Начать подключение');
        expect(submitTitle('new', true)).toBe('Создать и привязать');
        expect(submitTitle('existing', true)).toBe('Привязать');
    });
});

describe('clientOptions', () => {
    it('email — подписью, номер — для поиска', () => {
        expect(
            clientOptions([
                { id: 7, name: 'ООО Клиент', email: 'info@client.ru' },
                { id: 8, name: 'ИП Петров', email: null },
            ]),
        ).toEqual([
            {
                value: '7',
                label: 'ООО Клиент',
                hint: 'info@client.ru',
                keywords: ['7'],
            },
            { value: '8', label: 'ИП Петров', keywords: ['8'] },
        ]);
    });
});
