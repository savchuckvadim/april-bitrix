import { describe, expect, it, vi } from 'vitest';
import type { AppDispatch, AppGetState } from '@/modules/app/model/store';
import { openPresentationLeadLink } from './PresentationLeadLinkThunk';

/** Связи клиента подменяем: thunk ensureRelatedDetails отдаёт их сразу. */
const relatedLeads = vi.hoisted(() => ({
    current: [] as Array<Record<string, unknown>>,
}));

vi.mock('@/modules/entities/RelatedCrm/model/RelatedCrmThunk', () => ({
    ensureRelatedDetails: () => async () => ({ leads: relatedLeads.current }),
}));
vi.mock(
    '@/modules/features/LeadRequestCard/lib/api/lead-request-helper',
    () => ({
        LeadRequestHelper: class {},
    }),
);
vi.mock('@/modules/processes/event/model/SendThunk', () => ({
    send: () => ({ type: 'test/send' }),
}));

const openLead = (id: number, regNumber?: string) => ({
    id,
    title: `Лид ${id}`,
    statusSemanticId: 'P',
    regNumber,
});

const run = async (opts: {
    requestsOnly: boolean;
    contextLead?: Record<string, unknown> | null;
    leads: Array<Record<string, unknown>>;
}) => {
    relatedLeads.current = opts.leads;
    const state = {
        app: {
            config: { leadLinksRequestsOnly: opts.requestsOnly },
            bitrix: { lead: opts.contextLead ?? null },
        },
        eventLead: { lead: null },
        leadRequest: { card: null },
        relatedCrm: { status: 'ready' },
    };
    const actions: Array<{ type: string; payload?: unknown }> = [];
    const getState = (() => state) as unknown as AppGetState;
    const dispatch = ((action: unknown) => {
        if (typeof action === 'function') {
            return (action as (d: unknown, g: unknown) => unknown)(
                dispatch,
                getState,
            );
        }
        actions.push(action as { type: string; payload?: unknown });
        return action;
    }) as unknown as AppDispatch;

    await openPresentationLeadLink()(dispatch, getState);
    const loaded = actions.find(a => a.type.endsWith('/candidatesLoaded'));
    return {
        ids: ((loaded?.payload ?? []) as Array<{ id: number }>).map(c => c.id),
        sentWithoutQuestion: actions.some(a => a.type === 'test/send'),
    };
};

describe('openPresentationLeadLink — «только заявки»', () => {
    it('выключено — предлагаются все открытые лиды', async () => {
        const result = await run({
            requestsOnly: false,
            leads: [openLead(1), openLead(2, 'P-2')],
        });
        expect(result.ids).toEqual([1, 2]);
    });

    it('включено — только лиды с «Кодом партнёра»', async () => {
        const result = await run({
            requestsOnly: true,
            leads: [openLead(1), openLead(2, 'P-2')],
        });
        expect(result.ids).toEqual([2]);
    });

    it('лид контекста без кода не предлагается, с кодом — первым', async () => {
        const junk = await run({
            requestsOnly: true,
            contextLead: { ID: 7, TITLE: 'Исходящий вызов' },
            leads: [],
        });
        expect(junk.ids).toEqual([]);

        const request = await run({
            requestsOnly: true,
            contextLead: { ID: 7, TITLE: 'Заявка', UF_CRM_REG_NUMBER: 'P-7' },
            leads: [openLead(2, 'P-2')],
        });
        expect(request.ids).toEqual([7, 2]);
    });

    it('заявок нет — вопрос не задаётся, отправка идёт дальше', async () => {
        const result = await run({
            requestsOnly: true,
            leads: [openLead(1), openLead(3)],
        });
        expect(result.ids).toEqual([]);
        expect(result.sentWithoutQuestion).toBe(true);
    });
});
