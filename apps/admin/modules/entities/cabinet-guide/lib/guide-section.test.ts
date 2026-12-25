import { describe, expect, it } from 'vitest';
import { resolveGuideSectionKey } from './guide-section';

const SECTIONS = [{ key: 'overview' }, { key: 'local-app' }];

describe('resolveGuideSectionKey', () => {
    it('якорь с ключом раздела — этот раздел', () => {
        expect(resolveGuideSectionKey('#local-app', SECTIONS)).toBe('local-app');
        expect(resolveGuideSectionKey('local-app', SECTIONS)).toBe('local-app');
    });

    it('якоря нет или раздел незнакомый — первый раздел', () => {
        expect(resolveGuideSectionKey('', SECTIONS)).toBe('overview');
        expect(resolveGuideSectionKey('#', SECTIONS)).toBe('overview');
        expect(resolveGuideSectionKey('#nope', SECTIONS)).toBe('overview');
    });

    it('разделов нет — пустая строка', () => {
        expect(resolveGuideSectionKey('#local-app', [])).toBe('');
    });
});
