import { describe, expect, it } from 'vitest';
import {
    guideAnchorId,
    guideAnchorPrefix,
    resolveGuideSectionKey,
} from './guide-section';

const SECTIONS = [{ key: 'overview' }, { key: 'local-app' }];

describe('resolveGuideSectionKey', () => {
    it('якорь с ключом раздела — этот раздел', () => {
        expect(resolveGuideSectionKey('#local-app', SECTIONS)).toBe(
            'local-app',
        );
        expect(resolveGuideSectionKey('local-app', SECTIONS)).toBe('local-app');
    });

    it('якоря нет или раздел незнакомый — первый раздел', () => {
        expect(resolveGuideSectionKey('', SECTIONS)).toBe('overview');
        expect(resolveGuideSectionKey('#', SECTIONS)).toBe('overview');
        expect(resolveGuideSectionKey('#nope', SECTIONS)).toBe('overview');
    });

    it('якорь заголовка открывает его раздел', () => {
        expect(resolveGuideSectionKey('#local-app/webhook', SECTIONS)).toBe(
            'local-app',
        );
        expect(resolveGuideSectionKey('#nope/webhook', SECTIONS)).toBe(
            'overview',
        );
    });

    it('разделов нет — пустая строка', () => {
        expect(resolveGuideSectionKey('#local-app', [])).toBe('');
    });
});

describe('guideAnchorId', () => {
    it('id заголовка — тот же, что ставит приставка раздела', () => {
        expect(guideAnchorId('#local-app/webhook')).toBe(
            `${guideAnchorPrefix('local-app')}webhook`,
        );
    });

    it('раздел целиком или мусор — прокручивать некуда', () => {
        for (const hash of ['', '#', '#local-app', '#local-app/', '#/x']) {
            expect(guideAnchorId(hash)).toBeNull();
        }
    });
});
