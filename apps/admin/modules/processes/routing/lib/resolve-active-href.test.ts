import { describe, expect, it } from 'vitest';
import { resolveActiveHref } from './resolve-active-href';

const PROVIDER = '/portal/42/provider';
const PROVIDER_IMAGES = '/portal/42/provider/images';

describe('resolveActiveHref', () => {
    it('адрес равен ссылке', () => {
        expect(resolveActiveHref([PROVIDER, PROVIDER_IMAGES], PROVIDER)).toBe(
            PROVIDER,
        );
    });

    it('у вложенной страницы нет своей ссылки — открыта ссылка-родитель', () => {
        expect(
            resolveActiveHref(
                [PROVIDER, '/portal/42/keys'],
                `${PROVIDER}/some-card`,
            ),
        ).toBe(PROVIDER);
    });

    it('подходят две ссылки — открыта самая точная, порядок не важен', () => {
        expect(
            resolveActiveHref([PROVIDER, PROVIDER_IMAGES], PROVIDER_IMAGES),
        ).toBe(PROVIDER_IMAGES);
        expect(
            resolveActiveHref([PROVIDER_IMAGES, PROVIDER], PROVIDER_IMAGES),
        ).toBe(PROVIDER_IMAGES);
    });

    it('страница под точной ссылкой остаётся за ней', () => {
        expect(
            resolveActiveHref(
                [PROVIDER, PROVIDER_IMAGES],
                `${PROVIDER_IMAGES}/extra`,
            ),
        ).toBe(PROVIDER_IMAGES);
    });

    it('сравнение по сегменту: «/contract» не открыт на «/contract-template»', () => {
        expect(
            resolveActiveHref(
                ['/contract', '/contract-template'],
                '/contract-template',
            ),
        ).toBe('/contract-template');
        expect(
            resolveActiveHref(['/contract'], '/contract-template'),
        ).toBeNull();
    });

    it('чужой адрес и пустой путь — ничего', () => {
        expect(resolveActiveHref([PROVIDER], '/portal/42/keys')).toBeNull();
        expect(resolveActiveHref([PROVIDER], null)).toBeNull();
        expect(resolveActiveHref([PROVIDER], '')).toBeNull();
        expect(resolveActiveHref([], PROVIDER)).toBeNull();
    });
});
