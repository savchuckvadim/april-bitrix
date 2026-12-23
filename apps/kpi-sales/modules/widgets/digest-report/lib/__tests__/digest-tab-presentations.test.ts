import { describe, expect, it } from 'vitest';
import type { DigestSections } from '@/modules/entities/digest';
import { presentationsOf } from '@/modules/entities/digest/__tests__/digest-report.fixture';
import { salesTitleOf } from '../../digest-sales/lib/sales-view.util';
import { DIGEST_TABS } from '../digest-tabs';
import {
    DIGEST_TAB_BODY,
    digestTabBodyState,
    isDigestPresentationsTab,
    isDigestTabLoading,
} from '../digest-tab-sections';

/**
 * Презентации по требованию на экране: отложенные (deferred) — не нули и
 * не «за день нет», а «загружается…» во вкладке; значка загрузки у
 * подписи нет (их ещё не просили); остальные вкладки от них не зависят.
 */

const deferred: DigestSections = { tasks: 'ready', presentations: 'deferred' };

describe('отложенные презентации во вкладках', () => {
    it('«Презентации» и «Продажи» — «загружается…», а не содержимое с нулями', () => {
        expect(digestTabBodyState('presentations', deferred)).toEqual({
            kind: 'pending',
            text: DIGEST_TAB_BODY.presentations!.pending,
        });
        expect(digestTabBodyState('sales', deferred).kind).toBe('pending');
    });

    it('остальные вкладки показывают основу как есть', () => {
        for (const tab of ['hours', 'employees', 'rating', 'plan', 'feed'] as const) {
            expect(digestTabBodyState(tab, deferred)).toEqual({ kind: 'ready' });
        }
    });

    it('у подписей вкладок значка загрузки нет: презентации ещё не просили', () => {
        for (const tab of DIGEST_TABS) {
            expect(isDigestTabLoading(tab.key, deferred)).toBe(false);
        }
    });

    it('«Продажи» без данных — без числа, а не «(0)»; посчитаны — с числом', () => {
        expect(salesTitleOf(null)).toBe('Продажи');
        expect(salesTitleOf(presentationsOf(2))).toBe('Продажи (2)');
        expect(salesTitleOf(presentationsOf(0))).toBe('Продажи (0)');
    });
});

describe('isDigestPresentationsTab — какие вкладки просят презентации сейчас', () => {
    it('«Презентации» и «Продажи» — да, остальные — нет', () => {
        const asking = DIGEST_TABS.filter(tab => isDigestPresentationsTab(tab.key)).map(
            tab => tab.key,
        );
        expect(asking).toEqual(['presentations', 'sales']);
    });
});
