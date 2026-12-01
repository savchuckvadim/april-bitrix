import { describe, expect, it } from 'vitest';
import { CALL_PAGE_API_PATH, callPageApiPath } from '..';

/*
 * Личная страница руководителя передаёт свой ключ в запрос страницы звонка
 * параметром `?lead=` — при «рекомендациях только руководителям» сервер
 * отдаёт их по нему. Обычная ссылка запрашивает страницу как раньше.
 */

describe('callPageApiPath — запрос страницы звонка', () => {
    it('обычная ссылка — без параметров, как раньше', () => {
        expect(callPageApiPath('abc-123')).toBe(`${CALL_PAGE_API_PATH}/abc-123`);
        expect(callPageApiPath('abc-123', null)).toBe(`${CALL_PAGE_API_PATH}/abc-123`);
    });

    it('пустой личный ключ — не ключ', () => {
        expect(callPageApiPath('abc-123', '')).toBe(`${CALL_PAGE_API_PATH}/abc-123`);
    });

    it('личная ссылка — ключ параметром lead', () => {
        expect(callPageApiPath('abc-123', 'eyJ2.sig')).toBe(
            `${CALL_PAGE_API_PATH}/abc-123?lead=eyJ2.sig`,
        );
    });

    it('ссылка и ключ экранируются', () => {
        expect(callPageApiPath('a/b?c', 'x&y=z+1')).toBe(
            `${CALL_PAGE_API_PATH}/a%2Fb%3Fc?lead=x%26y%3Dz%2B1`,
        );
    });
});
