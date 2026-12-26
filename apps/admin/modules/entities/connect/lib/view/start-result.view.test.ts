import { describe, expect, it } from 'vitest';
import type {
    StartConnectionResult,
    StartedConnectionOwner,
    StartedOwnerLink,
} from '../../model';
import { startResultView } from './start-result.view';

const link = (patch: Partial<StartedOwnerLink> = {}): StartedOwnerLink => ({
    kind: 'password',
    url: 'https://cabinet.test/set-password/1',
    expiresAt: '2027-01-01T09:30:00.000Z',
    emailSent: true,
    ...patch,
});

const owner = (
    patch: Partial<StartedConnectionOwner> = {},
): StartedConnectionOwner => ({
    membershipId: 'm-1',
    name: 'Петров Иван',
    email: 'ivan@client.ru',
    created: true,
    emailVerified: false,
    link: link(),
    ...patch,
});

const result = (
    patch: Partial<StartConnectionResult> = {},
): StartConnectionResult => ({
    portalId: 42,
    domain: 'client.bitrix24.ru',
    clientId: 7,
    clientName: 'ООО Клиент',
    createdClient: true,
    createdPortal: true,
    owner: owner(),
    ...patch,
});

const lastLine = (patch: Partial<StartConnectionResult>) =>
    startResultView(result(patch)).lines.at(-1);

describe('итог: портал и организация', () => {
    it('всё новое', () => {
        const { title, lines } = startResultView(result());
        expect(title).toBe('Портал client.bitrix24.ru заведён');
        expect(lines).toEqual([
            'Организация «ООО Клиент» создана.',
            'Владелец кабинета — Петров Иван, ivan@client.ru.',
        ]);
    });

    it('портал и организация уже были', () => {
        const { title, lines } = startResultView(
            result({ createdClient: false, createdPortal: false }),
        );
        expect(title).toBe('Портал client.bitrix24.ru уже был заведён');
        expect(lines[0]).toBe(
            'Портал привязан к уже заведённой организации «ООО Клиент».',
        );
    });

    it('на шаге «Клиент» новое — только организация', () => {
        expect(
            startResultView(result({ createdPortal: false }), true).title,
        ).toBe('Организация привязана');
    });
});

describe('итог: владелец', () => {
    it('письмо ушло — кому и зачем', () => {
        const view = startResultView(result()).link;
        expect(view?.isWarning).toBe(false);
        expect(view?.value).toBe('https://cabinet.test/set-password/1');
        expect(view?.note).toBe(
            'Письмо отправлено на ivan@client.ru. По ссылке владелец задаст пароль и этим подтвердит почту.',
        );
    });

    it('письмо не ушло — ссылку передают сами', () => {
        const view = startResultView(
            result({
                owner: owner({
                    link: link({ kind: 'confirm', emailSent: false }),
                }),
            }),
        ).link;
        expect(view?.isWarning).toBe(true);
        expect(view?.note).toContain('Письмо не ушло');
        expect(view?.note).toContain('По ссылке владелец подтвердит почту.');
    });

    it('пароль есть и почта подтверждена — письмо не понадобилось', () => {
        const ready = { owner: owner({ emailVerified: true, link: null }) };
        expect(startResultView(result(ready)).link).toBeNull();
        expect(lastLine(ready)).toContain('письмо не понадобилось');
    });

    it('владельцем уже был он', () => {
        const same = { created: false, link: null };
        expect(
            startResultView(
                result({ owner: owner({ ...same, emailVerified: true }) }),
            ).lines.slice(1),
        ).toEqual(['Владелец уже был назначен — Петров Иван, ivan@client.ru.']);
        expect(lastLine({ owner: owner(same) })).toContain(
            'ещё не подтверждена',
        );
    });

    it('имени нет, сервер назвал по почте — почта один раз', () => {
        expect(lastLine({ owner: owner({ name: 'ivan@client.ru' }) })).toBe(
            'Владелец кабинета — ivan@client.ru.',
        );
    });

    it('не просили или старый сервер — завести можно позже', () => {
        [null, undefined].forEach(none =>
            expect(lastLine({ owner: none })).toContain('не заводили'),
        );
        expect(startResultView(result({ owner: null })).link).toBeNull();
    });
});
