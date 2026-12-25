import { describe, expect, it } from 'vitest';
import { CONNECT_ERROR_TEXT } from '../consts/connect-errors.const';
import { START_ERROR } from '../consts/connect.const';
import type { StartForm } from '../model';
import {
    clientOptions,
    initialStartForm,
    parseClientIdParam,
    startPayload,
    startResultText,
    startServerError,
    validateStartForm,
} from './start-form';

const newClient: StartForm = {
    mode: 'new',
    clientId: null,
    name: ' ООО Клиент ',
    email: ' info@client.ru ',
    domain: ' https://client.bitrix24.ru/ ',
};
const existing: StartForm = { ...newClient, mode: 'existing', clientId: 7 };

const refusal = (status: number, data: unknown) => ({
    response: { status, data },
});
const badRequest = (reason: string) =>
    refusal(400, {
        resultCode: 1,
        message: 'Validation failed',
        errors: [reason],
    });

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
});

describe('validateStartForm', () => {
    it('заполненная форма — без ошибок', () => {
        expect(validateStartForm(newClient)).toEqual({});
        expect(validateStartForm(existing)).toEqual({});
    });

    it('пустая новая организация — название и домен', () => {
        expect(validateStartForm(initialStartForm(null))).toEqual({
            name: START_ERROR.name,
            domain: START_ERROR.domain,
        });
    });

    it('email необязателен, но с «@»', () => {
        expect(validateStartForm({ ...newClient, email: '' })).toEqual({});
        expect(validateStartForm({ ...newClient, email: 'info' })).toEqual({
            email: START_ERROR.email,
        });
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
    it('новая организация — название и email без пробелов', () => {
        expect(startPayload(newClient)).toEqual({
            domain: 'https://client.bitrix24.ru/',
            clientName: 'ООО Клиент',
            clientEmail: 'info@client.ru',
        });
    });

    it('пустой email не отправляется', () => {
        expect(startPayload({ ...newClient, email: ' ' })).not.toHaveProperty(
            'clientEmail',
        );
    });

    it('существующая — только её номер', () => {
        expect(startPayload(existing)).toEqual({
            domain: 'https://client.bitrix24.ru/',
            clientId: 7,
        });
    });
});

describe('startServerError', () => {
    it('409 — текст сервера у домена', () => {
        const text = 'Портал уже привязан к организации «ООО Другая»';
        expect(
            startServerError(
                refusal(409, { resultCode: 1, message: text }),
                'new',
            ),
        ).toEqual({ field: 'domain', text });
    });

    it.each([
        ['Это не похоже на домен портала', 'new', 'domain'],
        ['Укажите название организации', 'new', 'name'],
        ['Организация не найдена', 'existing', 'client'],
        ['Некорректный email', 'new', 'email'],
        ['Некорректный email', 'existing', 'client'],
        ['Что-то не так', 'new', 'domain'],
    ] as const)('400 «%s» (%s) — поле %s', (reason, mode, field) => {
        expect(startServerError(badRequest(reason), mode)).toEqual({
            field,
            text: reason,
        });
    });

    it('прочее — общей ошибкой, без английского текста', () => {
        expect(
            startServerError(
                refusal(500, { message: 'Internal error' }),
                'new',
            ),
        ).toEqual({ field: null, text: CONNECT_ERROR_TEXT.other(500) });
        expect(startServerError(new Error('Network Error'), 'new')).toEqual({
            field: null,
            text: CONNECT_ERROR_TEXT.network,
        });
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

describe('startResultText', () => {
    const result = {
        portalId: 42,
        domain: 'client.bitrix24.ru',
        clientId: 7,
        clientName: 'ООО Клиент',
        createdClient: true,
        createdPortal: true,
    };

    it('всё новое', () => {
        expect(startResultText(result)).toEqual({
            title: 'Портал client.bitrix24.ru заведён',
            description: 'Организация «ООО Клиент» создана.',
        });
    });

    it('портал и организация уже были', () => {
        expect(
            startResultText({
                ...result,
                createdClient: false,
                createdPortal: false,
            }),
        ).toEqual({
            title: 'Портал client.bitrix24.ru уже был заведён',
            description: 'Привязан к организации «ООО Клиент».',
        });
    });
});
