import { createSelector, createSlice, type PayloadAction } from '@reduxjs/toolkit';
// прямыми путями: баррели периода и слепка тянут thunk'и, а они — этот слайс
import { serviceOfferActions } from '../../service-offer/model/ServiceOfferSlice';
import { snapshotActions } from '../../snapshot/model/SnapshotSlice';
import type { PeriodVariantBuild, PeriodVariants } from '../../snapshot/model/types';
import type { ComplectVariantItem } from '../lib/api/complect-variant-helper';
import { variantDeleteBlocker } from '../lib/delete-variant';
import { isSameOfferComposition, toOfferComposition } from '../lib/offer-composition';
import { selectOfferParticipants, selectParticipants } from '../lib/participants';
import {
    isNextPeriodVariant,
    recordsOfPeriod,
    withVariantEntries,
    withVariantEntry,
} from '../lib/period-variants.util';
import {
    COMPLECT_VARIANT_STAGE,
    isFinalVariantStage,
    resolveVariantStage,
    type ComplectVariantStage,
} from '../lib/stage';
import {
    DEFAULT_COMPLECT_COMPOSITION,
    type ComplectComposition,
    type ComplectMode,
    type ComplectVariantRecordDto,
} from './dto';

export type ComplectVariantStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface ComplectVariantNotice {
    kind: 'error' | 'warning';
    text: string;
}

/** Что у каждого периода отдела сервиса своё: открытый вариант и настройки сборки. */
type PeriodChoice = Pick<
    ComplectVariantState,
    'openVariantSmartId' | 'lastOpenVariantSmartId' | 'autoOpenedVariantSmartId' | 'composition' | 'isNewVariantPending'
>;

/** Варианты, пока открыт следующий период отдела сервиса: наборы и стадии уходят с его слепком. */
export interface NextPeriodVariants extends Pick<PeriodVariants, 'builds' | 'stages' | 'isComplete'> {
    /** С чем конструктор вернётся в текущий период. */
    current: PeriodChoice;
}

export interface ComplectVariantState {
    /**
     * Слепки вариантов сделки, как они лежат на сервере, в порядке создания. Что в
     * них видит открытый период, отдаёт selectVariantRecords.
     */
    records: ComplectVariantRecordDto[];
    /** Элементы смарта в Битриксе: заголовок и стадия (закрытая стадия выводит вариант из документов). */
    items: ComplectVariantItem[];
    /**
     * Активный указатель: вариант, которым прямо сейчас является живое
     * состояние конструктора. Ставится только действиями этой сессии: вариант
     * открыли, создали или сохранили. Его читают запись варианта, документы,
     * запрет удаления и бейдж «Сейчас редактируется».
     */
    openVariantSmartId: number | null;
    /**
     * Подсказка из настроек сделки: какой вариант открывали в прошлый раз.
     * Живое состояние после входа поднято из слепка сделки и этому варианту
     * равно не обязано, поэтому подсказка ничего не пишет и ничего не решает:
     * по ней экран выбора помечает плитку.
     */
    lastOpenVariantSmartId: number | null;
    /** Настройки сборки. null — сделка ведёт себя как раньше. */
    composition: ComplectComposition | null;
    /**
     * Настройки сделки прочитаны хотя бы раз. До этого `composition: null` значит
     * «неизвестно», после — «не заданы» (selectIsSaleModeUnknown).
     */
    isCompositionRead: boolean;
    /**
     * Открыт следующий период отдела сервиса: указатель и настройки выше — его,
     * на сервер они уходят со слепком периода. null — обычная сделка или текущий период.
     */
    nextPeriod: NextPeriodVariants | null;
    /** Слепки и настройки из нашей базы — по ним вход решает, показывать ли варианты */
    status: ComplectVariantStatus;
    /**
     * Элементы смарта из Битрикса (названия и стадии) — приходят позже и вход
     * не держат. Пока грузятся, стадии неизвестны: документы и правки ждут.
     */
    itemsStatus: ComplectVariantStatus;
    /** Идёт запись (создание, стадия, настройки) — кнопки заблокированы. */
    isBusy: boolean;
    /**
     * Менеджер нажал «Новый вариант»: сборка сброшена, открытого варианта нет.
     * Первое сохранение сделки с главной строкой создаёт для неё новый вариант
     * и снимает признак.
     */
    isNewVariantPending: boolean;
    /**
     * Вариант, который вход открыл сам (слепок сделки совпал с записью). Пока
     * указатель стоит на нём и менеджер ничего не выбирал явно, закрытую стадию
     * варианта, пришедшую позже, можно разобрать: указатель снимается.
     */
    autoOpenedVariantSmartId: number | null;
    /**
     * Элемент смарта, созданный автосозданием, но без записи (запись не
     * сохранилась): следующая попытка берёт его же, а не создаёт новый.
     */
    orphanItem: ComplectVariantItem | null;
    /** Сообщение менеджеру (тост), которое ставит автоматика; экран показывает и сбрасывает. */
    notice: ComplectVariantNotice | null;
    /**
     * Текст последней ошибки. Его ставят сбой загрузки (`failed`, список
     * скрыт) и сбой действия (`actionFailed`, список остаётся на экране).
     */
    error: string | null;
}

/** Вариант с таким variantSmartId есть в списке. */
const hasVariant = (
    records: ComplectVariantRecordDto[],
    variantSmartId: number | null,
): variantSmartId is number =>
    variantSmartId !== null &&
    records.some(record => record.variantSmartId === variantSmartId);

/** Указатель, если его вариант есть в списке. */
const existing = (records: ComplectVariantRecordDto[], variantSmartId: number | null): number | null =>
    hasVariant(records, variantSmartId) ? variantSmartId : null;

/** Следующий период закрыт: на экран возвращается выбор текущего. */
const backToCurrentPeriod = (state: ComplectVariantState): void => {
    if (!state.nextPeriod) return;
    Object.assign(state, state.nextPeriod.current);
    state.nextPeriod = null;
};

const initialState: ComplectVariantState = {
    records: [],
    items: [],
    openVariantSmartId: null,
    lastOpenVariantSmartId: null,
    composition: null,
    isCompositionRead: false,
    nextPeriod: null,
    status: 'idle',
    itemsStatus: 'idle',
    isBusy: false,
    isNewVariantPending: false,
    autoOpenedVariantSmartId: null,
    orphanItem: null,
    notice: null,
    error: null,
};

const complectVariantSlice = createSlice({
    name: 'complectVariant',
    initialState,
    reducers: {
        loading(state) {
            state.status = 'loading';
            state.itemsStatus = 'loading';
            state.error = null;
        },
        /**
         * Слепки и настройки пришли; запись закончена, когда пришли и элементы.
         * Заодно сводятся указатели. Подсказка берётся из настроек сделки, если
         * такой вариант есть в списке. Активный указатель остаётся прежним, пока
         * его запись в списке, иначе сбрасывается; на первом входе он пуст.
         * Настройки сделки — про действующий комплект: у открытого следующего периода
         * свои, и эти ждут возврата в текущий. Период открыли раньше, чем они пришли, —
         * он продолжает их, как при открытии. Список не загрузился (`failed` уже
         * был) — берутся одни настройки: режим сделки нужен и без списка, по нему
         * видно, что договор и отчёт на все варианты сейчас не собрать.
         */
        loaded(
            state,
            action: PayloadAction<{
                records: ComplectVariantRecordDto[];
                composition: ComplectComposition | null;
            }>,
        ) {
            const { records, composition } = action.payload;
            const dealChoice: PeriodChoice = state.nextPeriod?.current ?? state;
            dealChoice.composition = composition;
            state.isCompositionRead = true;
            if (state.nextPeriod && state.composition === null && composition) {
                state.composition = { ...composition, openVariantSmartId: state.openVariantSmartId };
            }
            if (state.status === 'error') return;
            state.records = records;
            dealChoice.lastOpenVariantSmartId = existing(records, composition?.openVariantSmartId ?? null);
            dealChoice.openVariantSmartId = existing(records, dealChoice.openVariantSmartId);
            if (state.nextPeriod) {
                const { builds, stages } = state.nextPeriod;
                state.openVariantSmartId = existing(records, state.openVariantSmartId);
                state.nextPeriod.builds = builds.filter(build => hasVariant(records, build.variantSmartId));
                state.nextPeriod.stages = stages.filter(entry => hasVariant(records, entry.variantSmartId));
            }
            state.error = null;
            state.status = 'ready';
            if (state.itemsStatus !== 'loading') state.isBusy = false;
        },
        itemsLoaded(state, action: PayloadAction<ComplectVariantItem[]>) {
            state.items = action.payload;
            state.itemsStatus = 'ready';
            if (state.status !== 'loading') state.isBusy = false;
        },
        /**
         * Сбой любой из загрузок списка: стадий нет — кто участвует в сделке,
         * неизвестно, поэтому варианты не показываем вовсе, конструктор работает
         * как без них. Сбой действия над вариантами сюда не пишется: для него
         * есть `actionFailed`.
         */
        failed(state, action: PayloadAction<string>) {
            state.status = 'error';
            state.itemsStatus = 'error';
            state.records = [];
            state.isBusy = false;
            state.error = action.payload;
        },
        /**
         * Сбой действия с вариантами (открытие, закрытие, создание, стадия,
         * настройки, запись открытого варианта): меняется только текст ошибки.
         * Список и статус остаются как были, иначе отказ сети убрал бы с экрана
         * варианты, с которыми работает менеджер.
         */
        actionFailed(state, action: PayloadAction<string>) {
            state.error = action.payload;
        },
        /** Начинается новое действие с вариантами: прежний текст ошибки снимается. */
        clearError(state) {
            state.error = null;
        },
        busy(state, action: PayloadAction<boolean>) {
            state.isBusy = action.payload;
        },
        /**
         * Свежая запись, которую сервер вернул на сохранение варианта: заменяет
         * старую по variantSmartId, новую добавляет в конец. Без этого список
         * хранит слепки на момент последнего чтения, и повторное открытие
         * варианта поднимает устаревшие данные.
         */
        upsertRecord(state, action: PayloadAction<ComplectVariantRecordDto>) {
            // после сбоя варианты скрыты (records пуст): добавлять в пустой список
            // одну запись значило бы показать неполный набор
            if (state.status === 'error') return;
            const { variantSmartId } = action.payload;
            // запись без variantSmartId — слепок самой сделки, в списке вариантов ей нет места
            if (variantSmartId === null) return;
            const index = state.records.findIndex(
                record => record.variantSmartId === variantSmartId,
            );
            if (index === -1) {
                state.records.push(action.payload);
            } else {
                state.records[index] = action.payload;
            }
        },
        /**
         * Явная смена открытого варианта (открыли, создали, закрыли). Открытие
         * существующего варианта отменяет «новый вариант в работе», закрытие
         * забывает подсказку «открывали в прошлый раз»: иначе «Домой» вернул бы
         * закрытый вариант.
         */
        setOpenVariant(state, action: PayloadAction<number | null>) {
            state.openVariantSmartId = action.payload;
            state.autoOpenedVariantSmartId = null;
            if (action.payload !== null) {
                state.isNewVariantPending = false;
            } else {
                state.lastOpenVariantSmartId = null;
            }
        },
        /**
         * Вход открыл вариант сам: указатель и настройки сделки в сторе
         * согласуются без запроса (запросы КП читают openVariantSmartId из
         * настроек). Запись на сервере обновит первое явное действие.
         */
        autoOpenVariant(state, action: PayloadAction<number>) {
            state.openVariantSmartId = action.payload;
            state.autoOpenedVariantSmartId = action.payload;
            state.composition = {
                ...(state.composition ?? DEFAULT_COMPLECT_COMPOSITION),
                openVariantSmartId: action.payload,
            };
        },
        /** Вариант, открытый входом, оказался закрытым: указатель снимается, сборка остаётся. */
        autoCloseVariant(state, action: PayloadAction<string>) {
            state.openVariantSmartId = null;
            state.autoOpenedVariantSmartId = null;
            state.lastOpenVariantSmartId = null;
            if (state.composition) {
                state.composition = { ...state.composition, openVariantSmartId: null };
            }
            state.notice = {
                kind: 'warning',
                text: `Вариант «${action.payload}» закрыт: выберите вариант`,
            };
        },
        /** Созданный автосозданием элемент ещё без записи (null — запись есть или элемента нет). */
        setOrphanItem(state, action: PayloadAction<ComplectVariantItem | null>) {
            state.orphanItem = action.payload;
        },
        /** Запись и элемент нового варианта в список без перечитывания: статус списка не меняется. */
        addCreatedVariant(
            state,
            action: PayloadAction<{ record: ComplectVariantRecordDto; item: ComplectVariantItem }>,
        ) {
            if (state.status === 'error') return;
            const { record, item } = action.payload;
            const index = state.records.findIndex(
                candidate => candidate.variantSmartId === record.variantSmartId,
            );
            if (index === -1) state.records.push(record);
            else state.records[index] = record;
            if (!state.items.some(candidate => candidate.id === item.id)) {
                state.items.push(item);
            }
            state.orphanItem = null;
        },
        notify(state, action: PayloadAction<ComplectVariantNotice>) {
            state.notice = action.payload;
        },
        clearNotice(state) {
            state.notice = null;
        },
        setNewVariantPending(state, action: PayloadAction<boolean>) {
            state.isNewVariantPending = action.payload;
        },
        setComposition(
            state,
            action: PayloadAction<ComplectComposition | null>,
        ) {
            state.composition = action.payload;
        },
        /** Набор варианта на следующий период: сборка с экрана после сохранения или перед уходом из варианта. */
        keepPeriodBuild(state, action: PayloadAction<PeriodVariantBuild>) {
            if (!state.nextPeriod) return;
            state.nextPeriod.builds = withVariantEntry(state.nextPeriod.builds, action.payload);
        },
        /** Стадия варианта на следующий период, null — своей нет: в элементе смарта остаётся стадия действующего комплекта. */
        setPeriodStage(
            state,
            { payload: { variantSmartId, stage } }: PayloadAction<{ variantSmartId: number; stage: ComplectVariantStage | null }>,
        ) {
            if (!state.nextPeriod) return;
            const { stages } = state.nextPeriod;
            state.nextPeriod.stages =
                stage === null
                    ? stages.filter(entry => entry.variantSmartId !== variantSmartId)
                    : withVariantEntry(stages, { variantSmartId, stage });
        },
        /**
         * Варианты записаны со слепком периода. Тех, кого в нём не открывали, он
         * дальше помнит записанными, как после открытия из слепка: действующий
         * комплект мог с тех пор измениться. Своё остаётся: оно ушло в ту же запись
         * либо изменилось, пока та шла, а открытый вариант ведёт экран.
         */
        periodVariantsSaved(state, { payload }: PayloadAction<PeriodVariants>) {
            if (!state.nextPeriod) return;
            state.nextPeriod.builds = withVariantEntries(payload.builds, state.nextPeriod.builds);
            state.nextPeriod.stages = withVariantEntries(payload.stages, state.nextPeriod.stages);
            if (payload.isComplete) state.nextPeriod.isComplete = true;
        },
        reset() {
            return initialState;
        },
    },
    extraReducers: builder => {
        // Выбор текущего периода ждёт возврата; следующий, пока своего выбора нет, продолжает открытый вариант.
        // Ни один не открыт — и здесь тоже: сборка с экрана заменила бы набор варианта, к которому не относится
        builder.addCase(serviceOfferActions.periodOpened, (state, { payload }) => {
            if (payload.mode === 'deal') {
                backToCurrentPeriod(state);
                return;
            }
            const { openVariantSmartId, lastOpenVariantSmartId, autoOpenedVariantSmartId, composition, isNewVariantPending } =
                state;
            state.nextPeriod = {
                builds: [],
                stages: [],
                current: {
                    openVariantSmartId,
                    lastOpenVariantSmartId,
                    autoOpenedVariantSmartId,
                    composition,
                    isNewVariantPending,
                },
            };
            state.openVariantSmartId = payload.variantSmartId ?? openVariantSmartId;
            // настройки сделки не прочитались: режим неизвестен и здесь
            if (composition || state.openVariantSmartId !== null) {
                state.composition = {
                    ...(composition ?? DEFAULT_COMPLECT_COMPOSITION),
                    openVariantSmartId: state.openVariantSmartId,
                };
            }
            state.lastOpenVariantSmartId = null;
            state.autoOpenedVariantSmartId = null;
            state.isNewVariantPending = false;
        });
        // слепок следующего периода помнит свои варианты; у текущего этот блок достался от прежней сделки
        builder.addCase(snapshotActions.documentsRestored, (state, { payload: { periodVariants: saved } }) => {
            if (!state.nextPeriod || !saved) return;
            // удалённых с тех пор вариантов нет; список не загружен — судить рано, лишнее уберёт loaded
            const isKept = ({ variantSmartId }: { variantSmartId: number }): boolean =>
                state.status !== 'ready' || hasVariant(state.records, variantSmartId);
            const variantSmartId = saved.composition.openVariantSmartId ?? null;
            state.nextPeriod.builds = saved.builds.filter(isKept);
            state.nextPeriod.stages = saved.stages.filter(isKept);
            state.nextPeriod.isComplete = saved.isComplete;
            state.openVariantSmartId = variantSmartId !== null && isKept({ variantSmartId }) ? variantSmartId : null;
            state.composition = { ...saved.composition, openVariantSmartId: state.openVariantSmartId };
        });
        builder.addCase(serviceOfferActions.reset, backToCurrentPeriod);
    },
});

// Деструктуризация вместо экспорта slice.actions целиком — обход TS2742
const {
    loading,
    loaded,
    itemsLoaded,
    failed,
    actionFailed,
    clearError,
    busy,
    upsertRecord,
    setOpenVariant,
    autoOpenVariant,
    autoCloseVariant,
    setOrphanItem,
    addCreatedVariant,
    notify,
    clearNotice,
    setNewVariantPending,
    setComposition,
    keepPeriodBuild,
    setPeriodStage,
    periodVariantsSaved,
    reset,
} = complectVariantSlice.actions;

export const complectVariantActions = {
    loading,
    loaded,
    itemsLoaded,
    failed,
    actionFailed,
    clearError,
    busy,
    upsertRecord,
    setOpenVariant,
    autoOpenVariant,
    autoCloseVariant,
    setOrphanItem,
    addCreatedVariant,
    notify,
    clearNotice,
    setNewVariantPending,
    setComposition,
    keepPeriodBuild,
    setPeriodStage,
    periodVariantsSaved,
    reset,
};
export const complectVariantReducer = complectVariantSlice.reducer;

interface WithComplectVariant {
    complectVariant: ComplectVariantState;
    /** Элемент следующего периода отдела сервиса; у остальных сделок его нет */
    serviceOffer?: { smartId: number | null };
}

export const selectComplectVariantState = (state: WithComplectVariant) =>
    state.complectVariant;

const selectNextPeriodSmartId = (state: WithComplectVariant): number | null => state.serviceOffer?.smartId ?? null;

/**
 * Записи вариантов открытого периода (recordsOfPeriod): что показывать, с чем
 * сравнивать живую сборку, из чего собирать документы. `records` слайса —
 * записи сервера, они нужны только самим действиям над вариантами.
 */
export const selectVariantRecords = createSelector(
    [
        (state: WithComplectVariant) => state.complectVariant.records,
        (state: WithComplectVariant) => state.complectVariant.nextPeriod?.builds,
        (state: WithComplectVariant) => state.complectVariant.nextPeriod?.isComplete,
        selectNextPeriodSmartId,
    ],
    (records, builds, isComplete, nextPeriodSmartId): ComplectVariantRecordDto[] =>
        recordsOfPeriod(records, builds ? { builds, isComplete } : null, nextPeriodSmartId),
);

/**
 * Открыт следующий период отдела сервиса, а вариант принадлежит действующему
 * комплекту: его запись, товары и стадию элемента следующий период не меняет.
 * Вариант, заведённый в самом следующем периоде, живёт как в обычной сделке.
 */
export const selectIsRunningVariant = createSelector(
    [
        (state: WithComplectVariant) => state.complectVariant.records,
        (state: WithComplectVariant) => state.complectVariant.nextPeriod !== null,
        selectNextPeriodSmartId,
    ],
    (records, isNextPeriod, nextPeriodSmartId) =>
        (variantSmartId: number | null): boolean => {
            const record = records.find(candidate => candidate.variantSmartId === variantSmartId);
            return isNextPeriod && !(record && isNextPeriodVariant(record, nextPeriodSmartId));
        },
);

/** Почему вариант сейчас не удалить (variantDeleteBlocker); null — можно. */
export const selectVariantDeleteBlocker = createSelector(
    [(state: WithComplectVariant) => state.complectVariant.openVariantSmartId, selectIsRunningVariant],
    (openVariantSmartId, isRunning) =>
        (variantSmartId: number | null): string | null =>
            variantDeleteBlocker(variantSmartId, openVariantSmartId, isRunning(variantSmartId)),
);

/** Настройки с подставленными значениями по умолчанию. */
export const selectComposition = (
    state: WithComplectVariant,
): ComplectComposition =>
    state.complectVariant.composition ?? DEFAULT_COMPLECT_COMPOSITION;

/**
 * Варианты есть, а их стадии из Битрикса ещё в пути: кто участвует в сделке,
 * пока неизвестно — документы по вариантам в этот момент собирать нельзя.
 */
export const selectVariantStagesLoading = (state: WithComplectVariant): boolean =>
    state.complectVariant.records.length > 0 &&
    state.complectVariant.itemsStatus === 'loading';

/**
 * Идёт запись или загрузка вариантов. Пока стадии из Битрикса в пути, править
 * варианты и режим рано: стадия на экране ещё не настоящая. Кнопки и выбор
 * режима заблокированы.
 */
export const selectVariantsBusy = (state: WithComplectVariant): boolean =>
    state.complectVariant.isBusy ||
    state.complectVariant.status === 'loading' ||
    state.complectVariant.itemsStatus === 'loading';

/**
 * Стадия варианта по элементу смарта; элемента нет — черновик. Закрыт ли вариант
 * на следующий период отдела сервиса, период решает сам (setPeriodStage); пока
 * вариант в работе в обоих периодах, стадия и здесь по элементу. Функция
 * пересоздаётся только при смене элементов и этих решений, поэтому подписчикам
 * и зависимым селекторам её можно отдавать как есть.
 */
export const selectVariantStageOf = createSelector(
    [
        (state: WithComplectVariant) => state.complectVariant.items,
        (state: WithComplectVariant) => state.complectVariant.nextPeriod?.stages ?? null,
    ],
    (items, periodStages) =>
        (variantSmartId: number | null): ComplectVariantStage => {
            const item = items.find(
                candidate => candidate.id === Number(variantSmartId),
            );
            const live = item
                ? resolveVariantStage(item.stageId)
                : COMPLECT_VARIANT_STAGE.draft;
            const decided = periodStages?.find(entry => entry.variantSmartId === variantSmartId)?.stage;
            return decided && (isFinalVariantStage(decided) || isFinalVariantStage(live)) ? decided : live;
        },
);

/** Режим сделки: кто из вариантов идёт в договор и отчёт о поставке (со значением по умолчанию). */
export const selectComplectMode = (state: WithComplectVariant): ComplectMode =>
    selectComposition(state).mode;

/**
 * Настройки сделки для КП: режим всегда `compare`, остальное как в сделке.
 * Смена режима даёт тот же объект, поэтому запрос КП и ключ превью от неё не
 * пересобираются.
 */
export const selectOfferComposition = createSelector(
    [selectComposition],
    (composition): ComplectComposition => toOfferComposition(composition),
    { memoizeOptions: { resultEqualityCheck: isSameOfferComposition } },
);

/**
 * Участники КП (Word, PDF, оба превью). КП делают по одному варианту: участник
 * открытый незакрытый вариант при любом режиме сделки, режим в селектор не
 * входит (см. selectOfferParticipants).
 */
export const selectOfferVariantParticipants = createSelector(
    [
        selectVariantRecords,
        selectVariantStageOf,
        (state: WithComplectVariant) => state.complectVariant.openVariantSmartId,
    ],
    (records, stageOf, openVariantSmartId): ComplectVariantRecordDto[] =>
        selectOfferParticipants(records, stageOf, openVariantSmartId),
);

/**
 * Участники документов, которые идут по режиму сделки: договор, отчёт о
 * поставке, заявка поставки и товары сделки. Пересчитывается при смене
 * записей, стадий элементов, режима и открытого варианта (см. selectParticipants).
 */
export const selectModeVariantParticipants = createSelector(
    [
        selectVariantRecords,
        selectVariantStageOf,
        selectComplectMode,
        (state: WithComplectVariant) => state.complectVariant.openVariantSmartId,
    ],
    (records, stageOf, mode, openVariantSmartId): ComplectVariantRecordDto[] =>
        selectParticipants(records, stageOf, mode, openVariantSmartId),
);
