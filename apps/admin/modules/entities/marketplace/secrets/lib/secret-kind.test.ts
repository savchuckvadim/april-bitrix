import { describe, expect, it } from 'vitest';
import { filterSecretsByKind, isSecretKind, secretKind } from './secret-kind';

const LOCAL = { code: 'garant_local:client.bitrix24.ru' };
const MARKET = { code: 'garant_manager' };
const OTHER = { code: 'my_garant_local:x' };

describe('secretKind', () => {
    it('код с приставкой garant_local: — локальное приложение портала', () => {
        expect(secretKind(LOCAL.code)).toBe('local');
        expect(secretKind('garant_local:')).toBe('local');
    });

    it('остальные коды — общие ключи', () => {
        expect(secretKind(MARKET.code)).toBe('shared');
        expect(secretKind(OTHER.code)).toBe('shared');
        expect(secretKind('garant_local')).toBe('shared');
        expect(secretKind('')).toBe('shared');
    });
});

describe('filterSecretsByKind', () => {
    it('оставляет записи выбранного вида в прежнем порядке', () => {
        const secrets = [MARKET, LOCAL, OTHER];

        expect(filterSecretsByKind(secrets, 'local')).toEqual([LOCAL]);
        expect(filterSecretsByKind(secrets, 'shared')).toEqual([MARKET, OTHER]);
    });
});

describe('isSecretKind', () => {
    it('узнаёт только известные виды', () => {
        expect(isSecretKind('local')).toBe(true);
        expect(isSecretKind('shared')).toBe(true);
        expect(isSecretKind('all')).toBe(false);
    });
});
