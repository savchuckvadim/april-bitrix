import { describe, expect, it } from 'vitest';
import {
    digestPresentationsModeOf,
    isDigestPresentationsDeferred,
    needsDigestPresentations,
} from '../lib/digest-presentations-mode.util';
import { mergeDigestPartial, settleDigestSections } from '../lib/digest-sections.util';
import { digestActions, digestReducer, type DigestState } from '../model/digest-slice';
import { DAY, digestReport, partialAfterBase, partialAfterTasks } from './digest-report.fixture';

/**
 * Презентации по требованию (чистые функции и редьюсеры): режим запроса,
 * «отложено» на экране, слияние и «загружается» после запроса с now.
 */

const KEY = `day|${DAY}|${DAY}|1_2`;

/** Итог без презентаций: запрос onDemand, готовых в кэше не было. */
const deferredFinal = (generatedAt?: string) =>
    digestReport({
        sales: null,
        sections: { tasks: 'ready', presentations: 'deferred' },
        generatedAt,
    });

const initial = (): DigestState => ({
    ...digestReducer(undefined, { type: 'init' }),
    date: DAY,
});

const reduce = (state: DigestState, ...actions: Parameters<typeof digestReducer>[1][]) =>
    actions.reduce(digestReducer, state);

const shown = (data = deferredFinal()) =>
    reduce(
        initial(),
        digestActions.pending({ requestKey: KEY }),
        digestActions.arrived({ requestKey: KEY, data }),
    );

describe('digestPresentationsModeOf — режим запроса', () => {
    const digest = (open: boolean, days: string[] = []) => ({
        date: DAY,
        presentationsOpen: open,
        presentationsDays: days,
    });

    it('обычный запрос — onDemand', () => {
        expect(digestPresentationsModeOf(digest(false))).toBe('onDemand');
    });

    it('подвкладка презентаций открыта — now', () => {
        expect(digestPresentationsModeOf(digest(true))).toBe('now');
    });

    it('подвкладка уже открывалась для этого дня — now, для другого — onDemand', () => {
        expect(digestPresentationsModeOf(digest(false, [DAY]))).toBe('now');
        expect(digestPresentationsModeOf(digest(false, ['2026-12-22']))).toBe('onDemand');
    });
});

describe('отложенные презентации (deferred)', () => {
    it('isDigestPresentationsDeferred — только deferred, без данных — нет', () => {
        expect(isDigestPresentationsDeferred(deferredFinal())).toBe(true);
        expect(isDigestPresentationsDeferred(digestReport())).toBe(false);
        expect(isDigestPresentationsDeferred(partialAfterTasks())).toBe(false);
        expect(isDigestPresentationsDeferred(null)).toBe(false);
        // Старый бэк без sections — презентации посчитаны.
        expect(isDigestPresentationsDeferred({ ...digestReport(), sections: undefined })).toBe(false);
    });

    it('итог с deferred — не «ещё считается» и не «не загрузилось»', () => {
        const sections = { tasks: 'ready', presentations: 'deferred' } as const;
        expect(settleDigestSections(sections, false)).toEqual(sections);
        expect(settleDigestSections(sections, true)).toEqual(sections);
    });

    it('needsDigestPresentations: вкладка открыта, deferred, запрос не в работе', () => {
        const ready = { ...shown(), presentationsOpen: true };
        expect(needsDigestPresentations(ready)).toBe(true);
        expect(needsDigestPresentations({ ...ready, status: 'error' })).toBe(true);
        // Вкладка закрыта и для этого дня не открывалась — не нужны.
        expect(needsDigestPresentations({ ...ready, presentationsOpen: false })).toBe(false);
        expect(
            needsDigestPresentations({
                ...ready,
                presentationsOpen: false,
                presentationsDays: ['2026-12-22'],
            }),
        ).toBe(false);
        // Закрыта, но для этого дня открывалась (ушли с неё до итога) — нужны.
        expect(
            needsDigestPresentations({
                ...ready,
                presentationsOpen: false,
                presentationsDays: [DAY],
            }),
        ).toBe(true);
        // Запрос в работе — ответ ещё придёт.
        expect(needsDigestPresentations({ ...ready, status: 'partial' })).toBe(false);
        expect(needsDigestPresentations({ ...ready, status: 'queued' })).toBe(false);
        // Посчитаны — догружать нечего.
        expect(needsDigestPresentations({ ...ready, data: digestReport() })).toBe(false);
    });

    it('промежуточный (pending) поверх отложенных — «загружается», а не прежнее deferred', () => {
        const merged = mergeDigestPartial(deferredFinal(), partialAfterTasks());
        expect(merged.sections?.presentations).toBe('pending');
    });

    it('промежуточный поверх посчитанных — посчитанные остаются (как раньше)', () => {
        const merged = mergeDigestPartial(digestReport(), partialAfterBase());
        expect(merged.sections?.presentations).toBe('ready');
        expect(merged.presentations).not.toBeNull();
    });
});

describe('digest-slice: презентации по требованию', () => {
    it('открыли подвкладку — открыта, день запомнен; закрыли — день остаётся', () => {
        const opened = reduce(initial(), digestActions.presentationsTabChanged(true));
        expect(opened.presentationsOpen).toBe(true);
        expect(opened.presentationsDays).toEqual([DAY]);

        const closed = reduce(opened, digestActions.presentationsTabChanged(false));
        expect(closed.presentationsOpen).toBe(false);
        expect(closed.presentationsDays).toEqual([DAY]);
    });

    it('день запоминается один раз; смена дня с открытой вкладкой — и новый день', () => {
        const state = reduce(
            initial(),
            digestActions.presentationsTabChanged(true),
            digestActions.presentationsTabChanged(true),
            digestActions.shiftDay(-1),
            digestActions.presentationsTabChanged(true),
        );
        expect(state.presentationsDays).toEqual([DAY, '2026-12-22']);
    });

    it('закрытая вкладка день не запоминает', () => {
        const state = reduce(initial(), digestActions.presentationsTabChanged(false));
        expect(state.presentationsDays).toEqual([]);
    });

    it('presentationsRequested: deferred → «загружается», итог → в работе', () => {
        const state = reduce(shown(), digestActions.presentationsRequested({ requestKey: KEY }));
        expect(state.data?.sections?.presentations).toBe('pending');
        expect(state.status).toBe('partial');
    });

    it('presentationsRequested после ошибки — снова в работе, ошибка снята', () => {
        const state = reduce(
            shown(),
            digestActions.failed({ requestKey: KEY, message: 'сеть' }),
            digestActions.presentationsRequested({ requestKey: KEY }),
        );
        expect(state.status).toBe('partial');
        expect(state.error).toBeNull();
    });

    it('presentationsRequested: «Пересчитать» в работе — статус не трогает', () => {
        const state = reduce(
            shown(),
            digestActions.pending({ requestKey: KEY }),
            digestActions.presentationsRequested({ requestKey: KEY }),
        );
        expect(state.status).toBe('loading');
        expect(state.data?.sections?.presentations).toBe('pending');
    });

    it('presentationsRequested: посчитанные, чужой ключ, нет данных — ничего', () => {
        const ready = shown(digestReport());
        expect(reduce(ready, digestActions.presentationsRequested({ requestKey: KEY }))).toEqual(
            ready,
        );
        const deferred = shown();
        expect(
            reduce(deferred, digestActions.presentationsRequested({ requestKey: 'day|x|x|1' })),
        ).toEqual(deferred);
        const empty = initial();
        expect(reduce(empty, digestActions.presentationsRequested({ requestKey: KEY }))).toEqual(
            empty,
        );
    });
});
