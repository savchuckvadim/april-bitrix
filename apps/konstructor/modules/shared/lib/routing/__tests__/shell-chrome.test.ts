import { describe, expect, it } from 'vitest';
import { resolveShellChrome } from '../shell-chrome.util';

const FULL = { header: 'full', stepper: 'full' };
const SLIM = { header: 'slim', stepper: 'slim' };
const HIDDEN = { header: 'hidden', stepper: 'hidden' };

describe('что показывать из оболочки', () => {
    it('вне вкладки карточки всё как есть, ширина окна не важна', () => {
        for (const narrow of [false, true]) {
            for (const pathname of ['/complect', '/prices', '/']) {
                expect(resolveShellChrome(pathname, false, narrow)).toEqual(FULL);
            }
        }
    });

    it('вкладка карточки, окно уже lg, выбор комплекта: шапка и степпер скрыты', () => {
        expect(resolveShellChrome('/complect', true, true)).toEqual(HIDDEN);
    });

    it('вкладка карточки, окно шире lg: выбор комплекта с тонкими шапкой и степпером', () => {
        expect(resolveShellChrome('/complect', true, false)).toEqual(SLIM);
    });

    it('вкладка карточки, остальные шаги: тонкие шапка и степпер', () => {
        for (const pathname of ['/params', '/prices', '/document/offer', '/requisites']) {
            expect(resolveShellChrome(pathname, true, true)).toEqual(SLIM);
        }
    });

    it('экран внимания определяется по маршруту, не по соседним адресам', () => {
        expect(resolveShellChrome('/complect/', true, true)).toEqual(HIDDEN);
        expect(resolveShellChrome('/complectation', true, true)).toEqual(SLIM);
    });
});
