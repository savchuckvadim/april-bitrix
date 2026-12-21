import { describe, expect, it } from 'vitest';
import { safeWebUrl } from '../safe-url.util';

describe('safeWebUrl', () => {
    it('http и https проходят, пробелы срезаются', () => {
        expect(safeWebUrl(' https://a.test/x ')).toBe('https://a.test/x');
        expect(safeWebUrl('http://a.test/x')).toBe('http://a.test/x');
    });

    it('httpsOnly отсекает http', () => {
        expect(safeWebUrl('http://a.test/x', { httpsOnly: true })).toBeNull();
        expect(safeWebUrl('https://a.test/x', { httpsOnly: true })).toBe('https://a.test/x');
    });

    it('чужие схемы, относительные адреса и пустое значение отбрасываются', () => {
        expect(safeWebUrl('javascript:alert(1)')).toBeNull();
        expect(safeWebUrl('data:text/html,x')).toBeNull();
        expect(safeWebUrl('/relative')).toBeNull();
        expect(safeWebUrl(null)).toBeNull();
    });
});
