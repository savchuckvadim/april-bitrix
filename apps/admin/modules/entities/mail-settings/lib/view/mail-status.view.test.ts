import { describe, expect, it } from 'vitest';
import { mailStatusFixture } from './mail-status.fixture';
import { mailStateBadge, mailStatusRows } from './mail-status.view';

const values = (patch: Parameters<typeof mailStatusFixture>[0]) =>
    mailStatusRows(mailStatusFixture(patch)).map((row) => row.value);

describe('состояние почты', () => {
    it('бейдж по configured', () => {
        expect(mailStateBadge(mailStatusFixture()).label).toBe('настроена');
        expect(mailStateBadge(mailStatusFixture({ configured: false })).label).toBe('не настроена');
    });

    it.each([
        ['admin', 'из админки'],
        ['env', 'с сервера'],
        ['none', 'не заданы'],
    ] as const)('источник %s', (source, label) => {
        expect(values({ source })[0]).toBe(label);
    });

    it('незаданное — прочерком', () => {
        const rows = values({ host: null, login: null, from: null, passwordSet: false });
        expect(rows.slice(1)).toEqual(['—', '—', '—', 'не задан']);
    });
});
