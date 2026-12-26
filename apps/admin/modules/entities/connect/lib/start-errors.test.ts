import { describe, expect, it } from 'vitest';
import { CONNECT_ERROR_TEXT } from '../consts/connect-errors.const';
import type { StartForm } from '../model';
import { startServerError } from './start-errors';

type Sent = Pick<StartForm, 'mode' | 'withOwner' | 'ownerEmployee'>;

const sent = (patch: Partial<Sent> = {}): Sent => ({
    mode: 'new',
    withOwner: true,
    ownerEmployee: 0,
    ...patch,
});

const refusal = (status: number, data: unknown) => ({
    response: { status, data },
});
const badRequest = (reason: string) =>
    refusal(400, {
        resultCode: 1,
        message: 'Validation failed',
        errors: [reason],
    });
const conflict = (message: string) =>
    refusal(409, { resultCode: 1, message });

describe('отказ об организации и портале', () => {
    it.each([
        ['Это не похоже на домен портала', 'new', 'domain'],
        ['Укажите название организации', 'new', 'name'],
        ['Организация не найдена', 'existing', 'client'],
        ['Email вида name@example.ru или пусто', 'new', 'email'],
        ['Email вида name@example.ru или пусто', 'existing', 'client'],
        ['Что-то не так', 'new', 'domain'],
    ] as const)('400 «%s» (%s) — поле %s', (reason, mode, field) => {
        expect(startServerError(badRequest(reason), sent({ mode }))).toEqual({
            field,
            text: reason,
        });
    });

    it('409 — у домена, что бы ни было в названии организации', () => {
        const text =
            'Портал client.bitrix24.ru уже привязан к организации «ООО Владелец» — выберите её или проверьте домен';
        expect(startServerError(conflict(text), sent())).toEqual({
            field: 'domain',
            text,
        });
    });

    it('почта владельца уже у другой организации — у email организации', () => {
        const text =
            'Email владельца уже у организации «ООО Другая» — выберите её из списка или укажите другой email организации';
        expect(startServerError(conflict(text), sent()).field).toBe('email');
    });
});

describe('отказ о владельце', () => {
    const withEmployee = sent({ ownerEmployee: 447 });

    it.each([
        ['Укажите корректный email владельца', 'ownerEmail'],
        ['Укажите фамилию владельца', 'ownerLastName'],
        ['Укажите имя владельца', 'ownerFirstName'],
        ['Укажите имя и фамилию владельца', 'ownerLastName'],
    ] as const)('400 «%s» — поле %s', (reason, field) => {
        expect(startServerError(badRequest(reason), sent()).field).toBe(field);
    });

    it('приставка поля в текст не попадает', () => {
        const error = badRequest('owner.Укажите имя');
        expect(startServerError(error, sent())).toEqual({
            field: 'ownerFirstName',
            text: 'Укажите имя',
        });
    });

    it.each([
        'У портала уже есть владелец — Имаев Пётр. Передать права можно в шаге «Владелец»',
        'Этот email уже используется учётной записью другой организации — укажите другой адрес',
    ])('409 «%s» — у email владельца', text => {
        expect(startServerError(conflict(text), sent())).toEqual({
            field: 'ownerEmail',
            text,
        });
    });

    it('сотрудник занят — у его поля, если его выбирали', () => {
        const error = badRequest(
            'Этот сотрудник Битрикс24 уже привязан к учётке: Петров Иван (сотрудник)',
        );
        expect(startServerError(error, withEmployee).field).toBe(
            'ownerEmployee',
        );
        // Не выбирали — поля может не быть на экране.
        expect(startServerError(error, sent()).field).toBe('ownerEmail');
    });

    it('почта у другого сотрудника — менять нужно почту', () => {
        const error = badRequest(
            'Учётка с этим email уже привязана к другому сотруднику Битрикс24 — укажите другой email или смените связь у неё',
        );
        expect(startServerError(error, withEmployee).field).toBe('ownerEmail');
    });

    it('владельца не заводили — его полей на экране нет', () => {
        const { field } = startServerError(
            conflict('Портал уже привязан, владелец назначен'),
            sent({ withOwner: false }),
        );
        expect(field).toBe('domain');
    });
});

describe('прочие ошибки', () => {
    it('общей ошибкой, русский текст сервера — как есть', () => {
        const text =
            'Организация и портал сохранены, но завести владельца до конца не получилось. Отправьте форму ещё раз';
        expect(
            startServerError(refusal(500, { message: text }), sent()),
        ).toEqual({ field: null, text });
    });

    it('английский текст сервера не показывается', () => {
        expect(
            startServerError(refusal(500, { message: 'Internal' }), sent()),
        ).toEqual({ field: null, text: CONNECT_ERROR_TEXT.other(500) });
        expect(startServerError(new Error('Network Error'), sent())).toEqual({
            field: null,
            text: CONNECT_ERROR_TEXT.network,
        });
    });
});
