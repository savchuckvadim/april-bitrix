import { describe, expect, it } from 'vitest';
import { planSchemeTheme, type SchemeThemeInput } from '../theme-memory';

const plan = (input: Partial<SchemeThemeInput>) =>
    planSchemeTheme({
        scheme: 'default',
        theme: 'light',
        saved: null,
        reason: 'select',
        ...input,
    });

describe('память темы на время «Чёрной» и «Социопата»', () => {
    it('выбор «Чёрной» при светлой теме — тёмная, прежняя запомнена', () => {
        expect(plan({ scheme: 'black', theme: 'light' })).toEqual({
            setTheme: 'dark',
            save: 'light',
        });
    });

    it('system запоминается как system, а не как явный режим', () => {
        expect(plan({ scheme: 'black', theme: 'system' })).toEqual({
            setTheme: 'dark',
            save: 'system',
        });
    });

    it('составная тема — суффикс меняется, запоминается целиком', () => {
        expect(plan({ scheme: 'sociopath', theme: 'air-light' })).toEqual({
            setTheme: 'air-dark',
            save: 'air-light',
        });
    });

    it('«Чёрная» → «Социопат»: память не перезаписывается тёмной', () => {
        expect(
            plan({ scheme: 'sociopath', theme: 'dark', saved: 'system' }),
        ).toEqual({});
    });

    it('уход на схему без своего режима — тема возвращается и забывается', () => {
        expect(plan({ scheme: 'coqueta', theme: 'dark', saved: 'system' })).toEqual(
            { setTheme: 'system', clear: true },
        );
        expect(
            plan({
                scheme: 'blue',
                theme: 'dark',
                saved: 'light',
                reason: 'sync',
            }),
        ).toEqual({ setTheme: 'light', clear: true });
    });

    it('без памяти схема без своего режима тему не трогает', () => {
        expect(plan({ scheme: 'blue', theme: 'dark' })).toEqual({});
    });

    it('«Социопат» после загрузки: светлую, выбранную руками, не отбираем', () => {
        expect(
            plan({
                scheme: 'sociopath',
                theme: 'light',
                saved: 'light',
                reason: 'sync',
            }),
        ).toEqual({});
    });

    it('«Чёрная» после загрузки при светлой теме — снова тёмная', () => {
        expect(
            plan({ scheme: 'black', theme: 'light', reason: 'sync' }),
        ).toEqual({ setTheme: 'dark', save: 'light' });
    });

    it('тема уже совпадает с запомненной — только забыть', () => {
        expect(plan({ scheme: 'blue', theme: 'light', saved: 'light' })).toEqual(
            { clear: true },
        );
    });
});
