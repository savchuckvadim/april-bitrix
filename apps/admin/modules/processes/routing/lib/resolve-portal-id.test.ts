import { describe, expect, it } from 'vitest';
import { resolvePortalId } from './resolve-portal-id';

describe('resolvePortalId', () => {
    it.each(['/portal/42', '/portal/42/keys', '/portal/42/pbx/smart/a/b'])(
        '%s — карточка портала 42',
        pathname => {
            expect(resolvePortalId(pathname)).toBe('42');
        },
    );

    it.each([
        '/portal/list',
        '/portal/list/new',
        // Номер портала в адресе есть, но это мастер и заявка, а не карточка.
        '/connect/portal/42',
        '/marketplace/applications/42',
        '/dashboard',
        '',
    ])('«%s» — не карточка портала', pathname => {
        expect(resolvePortalId(pathname)).toBeNull();
    });

    it('без адреса — null', () => {
        expect(resolvePortalId(null)).toBeNull();
    });
});
