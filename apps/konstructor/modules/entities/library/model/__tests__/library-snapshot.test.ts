import { describe, expect, it } from 'vitest';
import type { RootState } from '@/modules/app/model/store';
import { rootStateWith } from '@/modules/entities/document-payload/lib/__fixtures__/root-state';
import { offerWordTemplate, oneGarantGeneral } from '@/modules/entities/offer-document/lib/__fixtures__/variants-state';
import { offerPdfActions, offerPdfReducer } from '@/modules/entities/offer-pdf/model/OfferPdfSlice';
import { buildLibrarySnapshot } from '../LibraryThunk';

/**
 * Заготовка «Избранного» с экрана КП: сборка, Word-шаблон КП (в том числе
 * подставленный по умолчанию) и стиль PDF-КП; данные сделки в неё не идут.
 */

const base = (): RootState => rootStateWith(oneGarantGeneral());

/** Шаблон, что уходит в КП (selectedTemplate); `loaded` — список шаблонов загружен экраном КП. */
const withSelectedTemplate = (state: RootState, id: string | null, loaded = true): RootState => ({
    ...state,
    offerTemplateWord: {
        ...state.offerTemplateWord,
        isInitialized: loaded,
        isFetched: loaded,
        selectedTemplate: id === null ? null : { ...offerWordTemplate, id },
    },
});

/** Слепок помнит шаблон (выбор менеджера прошлой сессии или восстановленная сделка). */
const withRemembered = (state: RootState, templateId: number): RootState => ({
    ...state,
    snapshot: { ...state.snapshot, templateId },
});

const parsed = (state: RootState): Record<string, unknown> => {
    const payload = buildLibrarySnapshot(state);
    if (!payload?.rows) throw new Error('заготовка не собралась');
    return JSON.parse(payload.rows) as Record<string, unknown>;
};

describe('buildLibrarySnapshot — Word-шаблон КП', () => {
    it('шаблон подставлен по умолчанию — в заготовку идёт он, а не пусто', () => {
        const state = withSelectedTemplate(base(), '7');
        expect(state.snapshot.templateId).toBeNull();
        expect(buildLibrarySnapshot(state)?.templateId).toBe(7);
        expect(parsed(state).templateId).toBe(7);
    });

    it('список загружен, слепок отстал («Создать» в магазине, шаблон удалён) — идёт тот, что уходит в КП', () => {
        const state = withRemembered(withSelectedTemplate(base(), '7'), 42);
        expect(buildLibrarySnapshot(state)?.templateId).toBe(7);
        expect(parsed(state).templateId).toBe(7);
    });

    it('список загружен, шаблона в КП нет — пусто, устаревший слепок не подставляется', () => {
        expect(buildLibrarySnapshot(withRemembered(withSelectedTemplate(base(), null), 42))?.templateId).toBeNull();
    });

    it('список ещё не загружен (сохраняют с «Цен») — запасной вариант из слепка', () => {
        const state = withRemembered(withSelectedTemplate(base(), null, false), 42);
        expect(buildLibrarySnapshot(state)?.templateId).toBe(42);
        expect(parsed(state).templateId).toBe(42);
    });

    it('список не загружен и слепок пуст — templateId пуст', () => {
        expect(buildLibrarySnapshot(base())?.templateId).toBeNull();
    });

    it('у шаблона нечисловой id — templateId пуст, мусор в запись не идёт', () => {
        expect(buildLibrarySnapshot(withSelectedTemplate(base(), 'draft'))?.templateId).toBeNull();
    });
});

describe('buildLibrarySnapshot — стиль PDF-КП', () => {
    it('стиль выбран — в заготовке стиль без письма и номера', () => {
        const state = base();
        const offerPdf = [
            offerPdfActions.selectStyle({ templateCode: 'iskra' }),
            offerPdfActions.setLetter({ appeal: 'Уважаемый Иван!' }),
            offerPdfActions.setDocumentNumber('17'),
        ].reduce((current, action) => offerPdfReducer(current, action), state.offerPdf);
        const pdf = parsed({ ...state, offerPdf }).pdf as Record<string, unknown>;
        expect(pdf).toMatchObject({ templateCode: 'iskra' });
        expect(pdf).not.toHaveProperty('letter');
        expect(pdf).not.toHaveProperty('documentNumber');
    });

    it('последний выбор менеджера (origin manager) — стиль в заготовке', () => {
        const state = base();
        const offerPdf = offerPdfReducer(
            state.offerPdf,
            offerPdfActions.applyManager({ ...state.offerPdf.prefs, templateCode: 'iskra' }),
        );
        expect(offerPdf.origin).toBe('manager');
        expect(parsed({ ...state, offerPdf }).pdf).toMatchObject({ templateCode: 'iskra' });
    });

    it('нетронутые встроенные умолчания (origin default) — стиля в заготовке нет', () => {
        const state = base();
        expect(state.offerPdf.origin).toBe('default');
        expect(parsed(state).pdf ?? null).toBeNull();
    });
});

describe('buildLibrarySnapshot — без данных сделки', () => {
    it('номер сделки и реквизит клиента в заготовку не идут', () => {
        const snapshot = parsed({ ...base(), snapshot: { ...base().snapshot, rqId: 5 } });
        expect(snapshot).toMatchObject({ dealId: null, rqId: null });
    });
});
