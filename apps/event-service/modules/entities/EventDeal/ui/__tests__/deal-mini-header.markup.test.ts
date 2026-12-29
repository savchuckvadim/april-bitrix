import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { setupStore } from '@/modules/app/model/store';
import { eventDealActions } from '../../model/EventDealSlice';
import { DealMiniHeader } from '../DealMiniHeader';

const render = (dates: { start: string; end: string } | null): string => {
    const store = setupStore();
    if (dates) {
        store.dispatch(
            eventDealActions.setInit({
                dealId: 12,
                contractStart: { bitrixId: 'UF_CRM_1', current: dates.start },
                contractEnd: { bitrixId: 'UF_CRM_2', current: dates.end },
            }),
        );
    }
    return renderToStaticMarkup(
        createElement(Provider, {
            store,
            children: createElement(DealMiniHeader),
        }),
    );
};

describe('полоса «Договор»', () => {
    it('сделка не нашлась — полосы нет', () => {
        expect(render(null)).toBe('');
    });

    it('даты и срок; правку открывает кнопка с подписью для чтеца', () => {
        const html = render({ start: '2026-01-01', end: '2026-12-31' });
        expect(html).toContain('01.01.2026 — 31.12.2026');
        expect(html).toContain('· 12 мес.');
        expect(html).toMatch(/<button[^>]*>.*Изменить даты договора: /);
        expect(html).not.toContain('deal-pulse');
    });

    it('даты нет — полоса пульсирует красным, срока нет', () => {
        const html = render({ start: '2026-01-01', end: '' });
        expect(html).toContain('01.01.2026 — —');
        expect(html).toContain('deal-pulse-red');
        expect(html).not.toContain('мес.');
    });

    it('подарочный месяц — жёлтым, подсказка доступна с клавиатуры', () => {
        const html = render({ start: '2026-01-01', end: '2027-01-31' });
        expect(html).toContain('· 13 мес.');
        expect(html).toMatch(/<span[^>]*tabindex="0"[^>]*deal-pulse-gold/i);
        expect(html).not.toContain('deal-pulse-red');
    });
});
