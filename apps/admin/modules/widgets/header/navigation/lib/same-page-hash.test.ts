import { describe, expect, it } from 'vitest';
import { samePageHash } from './same-page-hash';

const GUIDE = '/marketplace/cabinet-guide';

describe('samePageHash', () => {
    it('ссылка на раздел открытой страницы — её якорь', () => {
        expect(samePageHash(`${GUIDE}#local-app`, GUIDE)).toBe('#local-app');
    });

    it('другая страница — null', () => {
        expect(samePageHash(`${GUIDE}#local-app`, '/connect')).toBeNull();
        expect(samePageHash(`${GUIDE}#local-app`, null)).toBeNull();
    });

    it('ссылка без якоря или с пустым якорем — null', () => {
        expect(samePageHash(GUIDE, GUIDE)).toBeNull();
        expect(samePageHash(`${GUIDE}#`, GUIDE)).toBeNull();
    });
});
