import { describe, expect, it } from 'vitest';
import {
    canStartExpressInvoice,
    expressEntry,
    expressEntryStep,
    expressLockedSteps,
    fullBuildFromParams,
    fullBuildRoute,
    hasNoSavedBuild,
    isExpressApplyStep,
    isExpressDecidable,
    type ExpressStartInput,
} from '../express-flow.util';
import {
    findCurrentFlowRoute,
    findFlowNeighbours,
    flowLockedSteps,
    isFlowNextLocked,
    resolveFlowSteps,
} from '../flow-steps.util';
import { EXPRESS_INVOICE_SURFACE } from '../flow-surface';
import { FLOW_STEPS, KONSTRUCTOR_ROUTE_PATH, ROUTE_KONSTRUCTOR } from '../routes';

/** Новая сделка: слепка нет, вариантов нет, всё прочитано, счета включены. */
const NEW_DEAL: ExpressStartInput = {
    settings: 'ready',
    invoicesEnabled: true,
    hasDeal: true,
    isCompanyDealAbsent: true,
    isExpressActive: false,
    snapshot: 'none',
    snapshotSaved: false,
    isSaving: false,
    isSaveFailed: false,
    portal: 'succeeded',
    hasVariantSmart: true,
    variants: 'ready',
    variantRecordsCount: 0,
};

/**
 * Компания без сделки: слепок и варианты без сделки не читаются никогда
 * (`idle`), портал загружен, смарт вариантов на портале есть.
 */
const COMPANY: ExpressStartInput = {
    ...NEW_DEAL,
    hasDeal: false,
    snapshot: 'idle',
    variants: 'idle',
};

describe('поверхность экспресс-счёта', () => {
    it('два шага: «Параметры → Счёт» на адресах /express/…', () => {
        expect(EXPRESS_INVOICE_SURFACE.steps.map(step => step.label)).toEqual(['Параметры', 'Счёт']);
        expect(EXPRESS_INVOICE_SURFACE.steps.map(step => KONSTRUCTOR_ROUTE_PATH[step.route])).toEqual([
            '/express/params',
            '/express/invoice',
        ]);
        expect(EXPRESS_INVOICE_SURFACE.basePath).toBe('');
    });

    it('«Далее» с параметров ведёт на счёт, «Назад» — на старт', () => {
        const params = findFlowNeighbours('/express/params', EXPRESS_INVOICE_SURFACE);
        expect(params.next?.route).toBe(ROUTE_KONSTRUCTOR.EXPRESS_INVOICE);
        expect(params.prev).toBeNull();
        expect(params.canGoBack).toBe(true);

        const invoice = findFlowNeighbours('/express/invoice', EXPRESS_INVOICE_SURFACE);
        expect(invoice.prev?.route).toBe(ROUTE_KONSTRUCTOR.EXPRESS_PARAMS);
        expect(invoice.next).toBeNull();
    });

    it('адреса полного потока шагам экспресс-счёта не принадлежат, и наоборот', () => {
        expect(findCurrentFlowRoute('/params', EXPRESS_INVOICE_SURFACE)).toBeNull();
        expect(findCurrentFlowRoute('/invoices/new', EXPRESS_INVOICE_SURFACE)).toBeNull();
        expect(findCurrentFlowRoute('/express/params')).toBeNull();
        expect(findCurrentFlowRoute('/express/invoice')).toBeNull();
    });

    it('состояния шагов: на параметрах «Счёт» впереди, на счёте параметры пройдены', () => {
        const steps = resolveFlowSteps('/express/params', false, EXPRESS_INVOICE_SURFACE);
        expect(steps.map(step => step.state)).toEqual(['current', 'upcoming']);
        expect(resolveFlowSteps('/express/invoice', true, EXPRESS_INVOICE_SURFACE).map(step => step.state)).toEqual([
            'done',
            'current',
        ]);
    });
});

describe('клик по «Счёт» со страницы параметров — то же, что «Далее: Счёт»', () => {
    it('сначала применяются параметры', () => {
        expect(isExpressApplyStep(ROUTE_KONSTRUCTOR.EXPRESS_PARAMS, ROUTE_KONSTRUCTOR.EXPRESS_INVOICE)).toBe(true);
    });

    it('назад на параметры и шаги полного потока ничего не применяют', () => {
        expect(isExpressApplyStep(ROUTE_KONSTRUCTOR.EXPRESS_INVOICE, ROUTE_KONSTRUCTOR.EXPRESS_PARAMS)).toBe(false);
        expect(isExpressApplyStep(ROUTE_KONSTRUCTOR.EXPRESS_PARAMS, ROUTE_KONSTRUCTOR.EXPRESS_PARAMS)).toBe(false);
        expect(isExpressApplyStep(ROUTE_KONSTRUCTOR.PARAMS, ROUTE_KONSTRUCTOR.COMPLECT)).toBe(false);
        expect(isExpressApplyStep(null, ROUTE_KONSTRUCTOR.EXPRESS_INVOICE)).toBe(false);
    });
});

describe('закрытые шаги (lockedSteps)', () => {
    it('со сделкой и счетами портала ничего не закрыто', () => {
        const locked = expressLockedSteps({ invoicesEnabled: true, hasDeal: true, isCompanyDealAbsent: true });
        expect(locked).toEqual([]);
        const steps = resolveFlowSteps('/express/params', true, EXPRESS_INVOICE_SURFACE, locked);
        expect(steps.map(step => Boolean(step.disabled))).toEqual([false, false]);
    });

    it('компания без сделки шаг «Счёт» открывает: сделку создаст форма', () => {
        expect(expressLockedSteps({ invoicesEnabled: true, hasDeal: false, isCompanyDealAbsent: true })).toEqual([]);
    });

    it('без сделки и компании или без счетов «Счёт» закрыт даже со сборкой', () => {
        for (const input of [
            { invoicesEnabled: true, hasDeal: false, isCompanyDealAbsent: false },
            { invoicesEnabled: false, hasDeal: true, isCompanyDealAbsent: true },
            { invoicesEnabled: false, hasDeal: false, isCompanyDealAbsent: true },
        ]) {
            const locked = expressLockedSteps(input);
            expect(locked).toEqual([ROUTE_KONSTRUCTOR.EXPRESS_INVOICE]);
            const steps = resolveFlowSteps('/express/params', true, EXPRESS_INVOICE_SURFACE, locked);
            expect(steps.map(step => Boolean(step.disabled))).toEqual([false, true]);
        }
    });

    it('замок полного потока («Документ» без сделки) шаги экспресс-счёта не трогает', () => {
        const steps = resolveFlowSteps('/express/params', true, EXPRESS_INVOICE_SURFACE, [ROUTE_KONSTRUCTOR.DOCUMENT]);
        expect(steps.map(step => Boolean(step.disabled))).toEqual([false, false]);
    });

    it('пока счёт выставляется, закрыты все шаги — и экспресс-счёта, и полного потока', () => {
        const express = flowLockedSteps(EXPRESS_INVOICE_SURFACE.steps, [], true);
        expect(resolveFlowSteps('/express/invoice', true, EXPRESS_INVOICE_SURFACE, express).every(step => step.disabled)).toBe(true);
        expect(flowLockedSteps(EXPRESS_INVOICE_SURFACE.steps, [], false)).toEqual([]);
        expect(flowLockedSteps(FLOW_STEPS, [ROUTE_KONSTRUCTOR.DOCUMENT], true)).toEqual(FLOW_STEPS.map(step => step.route));
    });
});

describe('«Далее» и закрытые шаги', () => {
    const prices = findFlowNeighbours('/prices');
    const expressParams = findFlowNeighbours('/express/params', EXPRESS_INVOICE_SURFACE);

    it('на «Ценах» без сделки «Далее: Документ» открыто: замок степпера его не трогает', () => {
        expect(prices.next?.route).toBe(ROUTE_KONSTRUCTOR.DOCUMENT);
        expect(isFlowNextLocked({ next: prices.next, nextLockedSteps: [], busy: false })).toBe(false);
    });

    it('экспресс без сделки или счетов: «Далее: Счёт» закрыто', () => {
        const nextLockedSteps = expressLockedSteps({ invoicesEnabled: false, hasDeal: true, isCompanyDealAbsent: true });
        expect(isFlowNextLocked({ next: expressParams.next, nextLockedSteps, busy: false })).toBe(true);
    });

    it('экран занят — «Далее» закрыто; последний шаг — закрывать нечего', () => {
        expect(isFlowNextLocked({ next: prices.next, nextLockedSteps: [], busy: true })).toBe(true);
        expect(isFlowNextLocked({ next: null, nextLockedSteps: [], busy: true })).toBe(false);
    });
});

describe('«К полной сборке»', () => {
    it('с параметров — на «Комплект», со счёта — на «Цены»', () => {
        expect(fullBuildRoute({ from: ROUTE_KONSTRUCTOR.EXPRESS_PARAMS, hasMainRow: true })).toBe(ROUTE_KONSTRUCTOR.COMPLECT);
        expect(fullBuildRoute({ from: ROUTE_KONSTRUCTOR.EXPRESS_INVOICE, hasMainRow: true })).toBe(ROUTE_KONSTRUCTOR.PRICES);
    });

    it('главной строки нет — на «Параметры» полного потока', () => {
        expect(fullBuildRoute({ from: ROUTE_KONSTRUCTOR.EXPRESS_PARAMS, hasMainRow: false })).toBe(ROUTE_KONSTRUCTOR.PARAMS);
        expect(fullBuildRoute({ from: ROUTE_KONSTRUCTOR.EXPRESS_INVOICE, hasMainRow: false })).toBe(ROUTE_KONSTRUCTOR.PARAMS);
    });

    it('с параметров: применились — без черновика на «Комплект», нет — черновик уходит на «Параметры»', () => {
        const draft = { regionCode: null, complectType: 'universal', supplyKind: 'proxima' } as const;
        expect(fullBuildFromParams(true, draft)).toEqual({ route: ROUTE_KONSTRUCTOR.COMPLECT, draft: null });
        expect(fullBuildFromParams(false, draft)).toEqual({ route: ROUTE_KONSTRUCTOR.PARAMS, draft });
    });
});

describe('сохранённая сборка сделки', () => {
    it('новая сделка: сборки нет', () => {
        expect(hasNoSavedBuild(NEW_DEAL)).toBe(true);
        expect(hasNoSavedBuild({ ...NEW_DEAL, hasVariantSmart: false, variants: 'idle' })).toBe(true);
    });

    it('слепок прочитан или записан в этой сессии, варианты есть — сборка есть', () => {
        expect(hasNoSavedBuild({ ...NEW_DEAL, snapshot: 'restored' })).toBe(false);
        expect(hasNoSavedBuild({ ...NEW_DEAL, snapshotSaved: true })).toBe(false);
        expect(hasNoSavedBuild({ ...NEW_DEAL, variantRecordsCount: 1 })).toBe(false);
    });

    it('идёт запись («Домой» сохраняет сделку в фоне) — сборка может быть', () => {
        expect(hasNoSavedBuild({ ...NEW_DEAL, isSaving: true })).toBe(false);
    });

    it('запись упала — дошла ли сборка до сделки, неизвестно: сборка может быть', () => {
        expect(hasNoSavedBuild({ ...NEW_DEAL, isSaveFailed: true })).toBe(false);
    });

    it('портал не загружен или упал — неизвестно, есть ли смарт вариантов: сборка может быть', () => {
        // до initPortal смарта «нет», хотя на портале он может быть
        expect(hasNoSavedBuild({ ...NEW_DEAL, portal: 'loading', hasVariantSmart: false, variants: 'idle' })).toBe(false);
        expect(hasNoSavedBuild({ ...NEW_DEAL, portal: 'failed', hasVariantSmart: false, variants: 'idle' })).toBe(false);
    });

    it('ошибка чтения слепка или вариантов — сборка может быть', () => {
        expect(hasNoSavedBuild({ ...NEW_DEAL, snapshot: 'error' })).toBe(false);
        expect(hasNoSavedBuild({ ...NEW_DEAL, variants: 'error' })).toBe(false);
    });

    it('решать рано, пока что-то дочитывается или пишется', () => {
        expect(isExpressDecidable(NEW_DEAL)).toBe(true);
        expect(isExpressDecidable({ ...NEW_DEAL, snapshot: 'loading' })).toBe(false);
        expect(isExpressDecidable({ ...NEW_DEAL, variants: 'loading' })).toBe(false);
        expect(isExpressDecidable({ ...NEW_DEAL, portal: 'idle', hasVariantSmart: false })).toBe(false);
        expect(isExpressDecidable({ ...NEW_DEAL, settings: 'loading' })).toBe(false);
        expect(isExpressDecidable({ ...NEW_DEAL, isSaving: true })).toBe(false);
        expect(isExpressDecidable({ ...NEW_DEAL, hasVariantSmart: false, variants: 'idle' })).toBe(true);
    });
});

describe('плитка «Счёт» на старте', () => {
    it('в сделке без сохранённой сборки при включённых счетах', () => {
        expect(canStartExpressInvoice(NEW_DEAL)).toBe(true);
    });

    it('не видна, пока сделка сохраняется в фоне: клик перезаписал бы сборку', () => {
        expect(canStartExpressInvoice({ ...NEW_DEAL, isSaving: true })).toBe(false);
    });

    it('не видна после упавшей записи; идущий экспресс держит её флагом', () => {
        expect(canStartExpressInvoice({ ...NEW_DEAL, isSaveFailed: true })).toBe(false);
        expect(canStartExpressInvoice({ ...NEW_DEAL, isSaveFailed: true, isExpressActive: true })).toBe(true);
    });

    it('не видна до загрузки портала и при ошибке чтения слепка или вариантов', () => {
        expect(canStartExpressInvoice({ ...NEW_DEAL, portal: 'loading', hasVariantSmart: false })).toBe(false);
        expect(canStartExpressInvoice({ ...NEW_DEAL, snapshot: 'error' })).toBe(false);
        expect(canStartExpressInvoice({ ...NEW_DEAL, variants: 'error' })).toBe(false);
    });

    it('не видна у сделки со своей сборкой («Новый вариант» → старт) и после записанного слепка', () => {
        expect(canStartExpressInvoice({ ...NEW_DEAL, snapshot: 'restored', variantRecordsCount: 2 })).toBe(false);
        expect(canStartExpressInvoice({ ...NEW_DEAL, snapshotSaved: true })).toBe(false);
    });

    it('видна, пока экспресс идёт: возврат с параметров на старт её не прячет', () => {
        expect(canStartExpressInvoice({ ...NEW_DEAL, isExpressActive: true, snapshotSaved: true })).toBe(true);
    });

    it('без сделки и компании или без счетов портала не видна', () => {
        expect(canStartExpressInvoice({ ...COMPANY, isCompanyDealAbsent: false })).toBe(false);
        expect(canStartExpressInvoice({ ...NEW_DEAL, invoicesEnabled: false, isExpressActive: true })).toBe(false);
    });
});

describe('экспресс-счёт из компании без сделки', () => {
    it('плитка есть: сохранённой сборки без сделки быть не может, слепок и варианты не ждём', () => {
        expect(hasNoSavedBuild(COMPANY)).toBe(true);
        expect(isExpressDecidable(COMPANY)).toBe(true);
        expect(canStartExpressInvoice(COMPANY)).toBe(true);
        // строка в памяти (менеджер уже собирал) плитку не прячет
        expect(expressEntry({ ...COMPANY, hasMainRow: true })).toBe('start');
    });

    it('сделка создаётся («Создать сделку») или создание упало — плитки нет', () => {
        expect(canStartExpressInvoice({ ...COMPANY, isSaving: true })).toBe(false);
        expect(canStartExpressInvoice({ ...COMPANY, isSaveFailed: true })).toBe(false);
        // идущий экспресс держит плитку флагом: «Создать сделку и выставить счёт» упала
        expect(canStartExpressInvoice({ ...COMPANY, isSaveFailed: true, isExpressActive: true })).toBe(true);
    });

    it('счета портала выключены — плитки нет, вход уводит', () => {
        expect(canStartExpressInvoice({ ...COMPANY, invoicesEnabled: false })).toBe(false);
        expect(expressEntry({ ...COMPANY, invoicesEnabled: false, hasMainRow: false })).toBe(ROUTE_KONSTRUCTOR.START);
    });

    it('настройки ещё не пришли — ждём на месте', () => {
        expect(expressEntry({ ...COMPANY, settings: 'loading', invoicesEnabled: false, hasMainRow: false })).toBe('wait');
    });

    it('сделку создала форма посреди экспресса: пока флаг стоит, экран остаётся, хотя слепок пишется', () => {
        // сделка только что появилась: слепок и варианты ещё не читались, запись слепка идёт
        const afterCreate = { ...NEW_DEAL, isExpressActive: true, snapshot: 'idle' as const, variants: 'idle' as const };
        expect(isExpressDecidable({ ...afterCreate, isSaving: true })).toBe(false);
        expect(expressEntry({ ...afterCreate, isSaving: true, hasMainRow: true })).toBe('stay');
        expect(expressEntryStep(false, expressEntry({ ...afterCreate, isSaving: true, hasMainRow: true }))).toBe('decide');
    });

    it('счёт выставлен, флаг снят: само условие входа увело бы на «Цены», экран итога держит снятое решение', () => {
        const issued = { ...NEW_DEAL, isExpressActive: false, snapshot: 'none' as const, snapshotSaved: true };
        const entry = expressEntry({ ...issued, hasMainRow: true });
        expect(entry).toBe(ROUTE_KONSTRUCTOR.PRICES);
        expect(expressEntryStep(false, entry)).toBe(ROUTE_KONSTRUCTOR.PRICES);
        expect(expressEntryStep(true, entry)).toBe('none');
    });

    it('поиск открытой сделки компании не дал ответа — экспресса из компании нет', () => {
        const unknown = { ...COMPANY, isCompanyDealAbsent: false };
        expect(canStartExpressInvoice(unknown)).toBe(false);
        expect(expressLockedSteps(unknown)).toEqual([ROUTE_KONSTRUCTOR.EXPRESS_INVOICE]);
        expect(expressEntry({ ...unknown, hasMainRow: true })).toBe(ROUTE_KONSTRUCTOR.START);
    });
});

describe('вход на /express/*', () => {
    it('нет сделки, и отсутствие сделки у компании не подтверждено — сразу на старт, без вечного ожидания', () => {
        expect(expressEntry({ ...COMPANY, isCompanyDealAbsent: false, hasMainRow: false })).toBe(ROUTE_KONSTRUCTOR.START);
    });

    it('экспресс начат — остаёмся', () => {
        expect(expressEntry({ ...NEW_DEAL, isExpressActive: true, snapshotSaved: true, hasMainRow: true })).toBe('stay');
    });

    it('адрес открыт без плитки, сборки у сделки нет — экспресс начинается', () => {
        expect(expressEntry({ ...NEW_DEAL, hasMainRow: false })).toBe('start');
    });

    it('«Сразу к счёту» с «Параметров»: флага нет, строка только что собрана — вход начинает экспресс', () => {
        // кнопка видна по тому же условию, по которому вход потом ставит флаг
        expect(canStartExpressInvoice(NEW_DEAL)).toBe(true);
        expect(expressEntry({ ...NEW_DEAL, hasMainRow: true })).toBe('start');
        expect(expressEntryStep(false, 'start')).toBe('start');
        // из компании без сделки — так же
        expect(expressEntry({ ...COMPANY, hasMainRow: true })).toBe('start');
    });

    it('холодный старт: портал, настройки или слепок не пришли, идёт запись — ждём', () => {
        expect(expressEntry({ ...NEW_DEAL, snapshot: 'loading', hasMainRow: false })).toBe('wait');
        expect(expressEntry({ ...NEW_DEAL, portal: 'loading', hasVariantSmart: false, hasMainRow: false })).toBe('wait');
        // счета ещё не пришли: invoicesEnabled пока по умолчанию выключен, выкидывать рано
        expect(expressEntry({ ...NEW_DEAL, settings: 'loading', invoicesEnabled: false, hasMainRow: false })).toBe('wait');
        expect(expressEntry({ ...NEW_DEAL, isSaving: true, hasMainRow: true })).toBe('wait');
    });

    it('у сделки своя сборка («Назад» браузера после счёта) — на «Цены» со строкой, иначе на старт', () => {
        expect(expressEntry({ ...NEW_DEAL, snapshotSaved: true, hasMainRow: true })).toBe(ROUTE_KONSTRUCTOR.PRICES);
        expect(expressEntry({ ...NEW_DEAL, snapshot: 'restored', hasMainRow: true })).toBe(ROUTE_KONSTRUCTOR.PRICES);
        expect(expressEntry({ ...NEW_DEAL, snapshot: 'error', hasMainRow: false })).toBe(ROUTE_KONSTRUCTOR.START);
        expect(expressEntry({ ...NEW_DEAL, invoicesEnabled: false, hasMainRow: false })).toBe(ROUTE_KONSTRUCTOR.START);
    });

    it('запись упала — вход уводит, ждать нечего; идущий экспресс остаётся', () => {
        expect(expressEntry({ ...NEW_DEAL, isSaveFailed: true, hasMainRow: true })).toBe(ROUTE_KONSTRUCTOR.PRICES);
        expect(expressEntry({ ...NEW_DEAL, isSaveFailed: true, hasMainRow: false })).toBe(ROUTE_KONSTRUCTOR.START);
        expect(expressEntry({ ...NEW_DEAL, isSaveFailed: true, isExpressActive: true, hasMainRow: true })).toBe('stay');
    });
});

describe('решение входа снимается один раз (isDecided)', () => {
    it('до решения: начать, снять решение, увести или ждать', () => {
        expect(expressEntryStep(false, 'start')).toBe('start');
        expect(expressEntryStep(false, 'stay')).toBe('decide');
        expect(expressEntryStep(false, ROUTE_KONSTRUCTOR.PRICES)).toBe(ROUTE_KONSTRUCTOR.PRICES);
        expect(expressEntryStep(false, 'wait')).toBe('none');
    });

    it('после решения ничего: снятый после счёта флаг экран итога не уводит', () => {
        // счёт выдан: флаг снят, слепок записан — вход сказал бы «на Цены»
        const entry = expressEntry({ ...NEW_DEAL, snapshotSaved: true, hasMainRow: true });
        expect(entry).toBe(ROUTE_KONSTRUCTOR.PRICES);
        expect(expressEntryStep(true, entry)).toBe('none');
    });
});
