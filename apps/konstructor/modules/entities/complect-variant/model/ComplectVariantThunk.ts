import type { AppThunk, RootState } from '@/modules/app/model/store';
import { resolveSupply, selectCatalog } from '../../catalog';
import { getComplectVariantPbxSmartEntityId } from '../../portal';
// строки набора берутся из файла: баррель row-set тянет слушатели стора
import { buildProductRows } from '../../row-set/lib/bitrix/build-product-rows.util';
import { findMainRow } from '../../row-set/lib/set/set-ops.util';
import { rowSetActions } from '../../row-set/model/RowSetSlice';
// прямыми путями: баррель сервисного периода тянет слепок и поставщика
import { selectIsNextPeriodUnsaved } from '../../service-offer/model/period.selectors';
import { selectIsPeriodSwitching } from '../../service-offer/model/ServiceOfferSlice';
import {
    buildCurrentSnapshotV2,
    restoreSnapshotRecord,
    saveSnapshot,
    type SnapshotV2,
} from '../../snapshot';
import {
    ComplectVariantHelper,
    type ComplectVariantItem,
} from '../lib/api/complect-variant-helper';
import type { ComplectVariantDeleteResult } from '../lib/delete-variant';
import { requestErrorText } from '@/modules/shared/lib/request-error.util';
import { mergeComposition } from '../lib/merge-composition';
import { periodBuildOf } from '../lib/period-build.util';
import { buildVariantStageId, type ComplectVariantStage } from '../lib/stage';
import { buildVariantTitle, resolveVariantTitle } from '../lib/variant-title.util';
import { selectIsVariantAwaited } from './auto-variant.selectors';
import {
    complectVariantActions,
    selectComposition,
    selectIsRunningVariant,
    selectVariantDeleteBlocker,
    selectVariantRecords,
} from './ComplectVariantSlice';
import type {
    ComplectComposition,
    ComplectVariantRecordDto,
} from './dto';

const helper = new ComplectVariantHelper();

/** Сборка варианта легла бы поверх сборки периода, который вот-вот откроется. */
const PERIOD_SWITCHING = 'Открывается другой период: повторите через несколько секунд';

/** Вариант следующего периода узнают по элементу периода: без него он попал бы к действующему комплекту. */
const PERIOD_UNSAVED = 'Сначала сохраните сделку: следующий период ещё не создан';

/** Решения по вариантам пишутся со слепком периода, а слепка без строк не бывает. */
const PERIOD_BUILD_EMPTY = 'Сначала соберите комплект или откройте вариант: решение записывается вместе со сборкой';

const errorText = (error: unknown, fallback: string): string =>
    error instanceof Error ? error.message : fallback;

/**
 * Текст отказа, когда правки уходящего варианта не записались: причину
 * (она уже лежит в слайсе от syncOpenComplectVariant) ставим в скобки после
 * названия действия.
 */
const saveBeforeLeaveFailure = (
    action: 'открыт' | 'закрыт' | 'начат',
    reason: string | null,
): string => {
    const base = `Вариант не ${action}: правки текущего варианта не сохранились`;
    return reason ? `${base} (${reason})` : base;
};

/** Название варианта для текстов: заголовок элемента смарта, пока он не загружен — номер. */
const variantTitle = (state: RootState, variantSmartId: number): string =>
    resolveVariantTitle(state.complectVariant.items, variantSmartId);

/**
 * Товарные строки общего набора варианта → элемент смарта в Битриксе. Бэк
 * строки в элемент не записывает. Робот переноса в сервисную сделку копирует
 * строки элемента, поэтому без этой записи вариант переезжает пустым.
 *
 * Запись сопровождает сохранение варианта и его не отменяет: сбой уходит
 * предупреждением в `actionFailed`, список вариантов остаётся на экране.
 * Смарт на портале не установлен — писать некуда, предупреждения нет.
 */
const writeVariantProductRows =
    (
        variantSmartId: number,
        title: string,
        snapshot: SnapshotV2,
    ): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const entityTypeId = getComplectVariantPbxSmartEntityId(
            state.portal.current,
        );
        if (!entityTypeId) return;
        try {
            const rows = buildProductRows(snapshot.general, selectCatalog(state));
            await helper.writeProductRows(entityTypeId, variantSmartId, rows);
        } catch (error) {
            dispatch(
                complectVariantActions.actionFailed(
                    `Товары варианта «${title}» не записаны в Битрикс: ${errorText(error, 'причина неизвестна')}`,
                ),
            );
        }
    };

/**
 * Предупреждение, которое поставила запись уходящего варианта (товары не
 * записаны): следующие шаги открытия и закрытия снимают текст ошибки, поэтому
 * после них оно ставится снова. Если шаги поставили свою ошибку, остаётся она.
 */
const keepLeaveWarning =
    (warning: string | null): AppThunk =>
    (dispatch, getState) => {
        if (warning && getState().complectVariant.error === null) {
            dispatch(complectVariantActions.actionFailed(warning));
        }
    };

/**
 * Варианты комплекта текущей сделки: слепки из базы конструктора, элементы из
 * Битрикса (ради стадии) и настройки сборки. Заодно восстанавливает, какой
 * вариант был открыт — это хранится в настройках сделки.
 *
 * Грузится двумя потоками. Слепки и настройки — из нашей базы, быстро: по ним
 * вход решает, вести ли на экран вариантов. Элементы Битрикса (названия,
 * стадии) идут рядом и вход не держат — экран показывает их, когда придут.
 * Сам thunk завершается, когда пришло всё: после правок вызывающий ждёт полное
 * обновление.
 *
 * Указатели сводит редьюсер `loaded`. Вариант из настроек сделки становится
 * подсказкой `lastOpenVariantSmartId` («открывали в прошлый раз»). Активный
 * указатель `openVariantSmartId` на входе пуст: живое состояние поднято из
 * слепка сделки и варианту равно не обязано. Его ставят только действия
 * сессии, а повторное чтение списка его сохраняет.
 *
 * Смарт на портале не установлен — слайс остаётся пустым, конструктор
 * работает как раньше.
 */
/** Последняя начатая загрузка списка: её можно дождаться, не начиная новую. */
let variantsLoading: Promise<void> | null = null;

/**
 * Дождаться загрузки списка, которая уже идёт (статус `loading`). Второго
 * запроса нет; ничего не грузится — сразу.
 */
export const waitComplectVariantsLoading = (): Promise<void> => variantsLoading ?? Promise.resolve();

export const fetchComplectVariants =
    (): AppThunk<Promise<void>> => (dispatch) => {
        const run = dispatch(loadComplectVariants());
        variantsLoading = run;
        const release = () => {
            if (variantsLoading === run) variantsLoading = null;
        };
        void run.then(release, release);
        return run;
    };

const loadComplectVariants =
    (): AppThunk<Promise<void>> => async (dispatch, getState) => {
        const state = getState();
        const { dealId, domain } = state.app;
        const entityTypeId = getComplectVariantPbxSmartEntityId(
            state.portal.current,
        );
        if (!dealId || !domain || !entityTypeId) return;

        dispatch(complectVariantActions.loading());
        const itemsLoading = helper.listItems(entityTypeId, dealId).then(
            items => {
                dispatch(complectVariantActions.itemsLoaded(items));
            },
            (error: unknown) => {
                dispatch(
                    complectVariantActions.failed(
                        errorText(error, 'стадии вариантов не загружены'),
                    ),
                );
            },
        );
        try {
            const [records, composition] = await Promise.all([
                helper.listRecords(domain, dealId),
                helper.getComposition(domain, dealId),
            ]);
            dispatch(complectVariantActions.loaded({ records, composition }));
        } catch (error) {
            dispatch(
                complectVariantActions.failed(
                    errorText(error, 'варианты не загружены'),
                ),
            );
        } finally {
            await itemsLoading;
        }
    };

/**
 * Настройки и стадии вариантов следующего периода отдела сервиса лежат в его
 * слепке, с ним и пишутся. Сборка пуста (начат новый вариант) — ждёт только
 * указатель (`isPointerOnly`), решение по вариантам записать не с чем. Элемента
 * периода ещё нет — всё ждёт в сторе первого сохранения сделки. Не записалось —
 * ошибка.
 */
const savePeriodVariants =
    ({ isPointerOnly = false }: { isPointerOnly?: boolean } = {}): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        if (!state.rowSet.general.rows.length) {
            if (isPointerOnly) return;
            throw new Error(PERIOD_BUILD_EMPTY);
        }
        if (selectIsNextPeriodUnsaved(state)) return;
        // записи вариантов ведёт само действие: слушателю слепка писать нечего
        if (await dispatch(saveSnapshot({ variantsWrittenByCaller: true }))) return;
        throw new Error(getState().snapshot.saveError ?? 'следующий период не записан');
    };

/**
 * Изменение настроек сборки: в текущем периоде пишем только их, слепок сделки
 * не трогаем; настройки следующего уходят с его слепком.
 */
export const saveComplectComposition =
    (patch: Partial<ComplectComposition>): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const { dealId, domain } = state.app;
        if (!dealId || !domain) return;

        const previous = state.complectVariant.composition;
        const current = selectComposition(state);
        const composition = mergeComposition(current, patch);

        dispatch(complectVariantActions.clearError());
        dispatch(complectVariantActions.setComposition(composition));
        try {
            if (state.complectVariant.nextPeriod) {
                const isPointerOnly = Object.keys(patch).every(key => key === 'openVariantSmartId');
                await dispatch(savePeriodVariants({ isPointerOnly }));
            } else {
                await helper.saveComposition(domain, dealId, composition);
            }
        } catch (error) {
            // не сохранилось — возвращаем прежнее, чтобы экран не показывал
            // выбор, которого нет в базе
            dispatch(complectVariantActions.setComposition(previous));
            dispatch(
                complectVariantActions.actionFailed(
                    errorText(error, 'настройки сборки не сохранены'),
                ),
            );
        }
    };

export type StartNewVariantResult =
    | { ok: true }
    | { ok: false; message: string };

/**
 * Создание варианта из текущей сборки: элемент смарта плюс слепок v2. Состояние
 * сделки не трогается: в том и смысл вариантов. Созданный вариант сразу
 * становится открытым, дальше правки идут в него. Товарные строки общего
 * набора пишутся и в новый элемент смарта (best-effort, см. writeVariantProductRows).
 *
 * Два пути с общим кодом:
 *  - ручной (`manual`, «Создать копию варианта»): список перечитывается,
 *    слепок сделки в конце повторяет состояние нового варианта (после
 *    перезагрузки живое состояние поднимается из слепка сделки и должно
 *    совпасть с открытым вариантом);
 *  - автоматический (`auto`, первый вариант и «новый вариант в работе»): без
 *    перечитывания и без повторного слепка. Запись и элемент добавляются в
 *    список локально, статус списка остаётся `ready`, экраны не мигают. Слепок
 *    сделки в этом пути уже сохранён тем же состоянием (слушатель saveDone) либо
 *    будет сохранён задачей документа. Элемент без записи после сбоя
 *    запоминается и берётся повторно; элемент этой сделки без записи, если
 *    элементы уже загружены, усыновляется.
 * Возвращает, создан ли вариант.
 */
const createVariant =
    (title: string, mode: 'manual' | 'auto'): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        const state = getState();
        const { dealId } = state.app;
        const entityTypeId = getComplectVariantPbxSmartEntityId(
            state.portal.current,
        );
        if (!dealId || !entityTypeId) return false;

        const isAuto = mode === 'auto';
        if (!isAuto && selectIsPeriodSwitching(state)) {
            dispatch(complectVariantActions.actionFailed(PERIOD_SWITCHING));
            return false;
        }
        if (selectIsNextPeriodUnsaved(state)) {
            if (!isAuto) dispatch(complectVariantActions.actionFailed(PERIOD_UNSAVED));
            return false;
        }
        const snapshot = buildCurrentSnapshotV2(state);
        if (!snapshot) {
            dispatch(complectVariantActions.actionFailed('Нечего сохранять'));
            return false;
        }

        dispatch(complectVariantActions.clearError());
        dispatch(complectVariantActions.busy(true));
        let item: ComplectVariantItem;
        try {
            const reused = isAuto ? findReusableItem(state) : null;
            if (reused) {
                item = reused;
            } else {
                const created = await helper.createItem(entityTypeId, dealId, title);
                if (!created) throw new Error('Битрикс не создал элемент варианта');
                item = created;
                if (isAuto) dispatch(complectVariantActions.setOrphanItem(created));
            }
            const saved = await helper.saveRecord(snapshot, item.id);
            dispatch(complectVariantActions.setOpenVariant(item.id));
            await dispatch(
                saveComplectComposition({ openVariantSmartId: item.id }),
            );
            if (isAuto) {
                dispatch(complectVariantActions.addCreatedVariant({ record: saved, item }));
            } else {
                await dispatch(fetchComplectVariants());
            }
            // строки пишутся после списка: загрузка списка снимает текст ошибки,
            // и предупреждение о сбое записи пропало бы с экрана
            dispatch(complectVariantActions.busy(true));
            await dispatch(
                writeVariantProductRows(item.id, item.title || title, snapshot),
            );
        } catch (error) {
            const message = errorText(error, 'вариант не создан');
            dispatch(complectVariantActions.actionFailed(message));
            dispatch(complectVariantActions.busy(false));
            if (isAuto) {
                dispatch(
                    complectVariantActions.notify({
                        kind: 'error',
                        text: `Вариант не создан: ${message}`,
                    }),
                );
            }
            return false;
        }

        if (isAuto) {
            dispatch(complectVariantActions.busy(false));
            return true;
        }
        // Слепок сделки сохраняется последним: к этому моменту указатель уже
        // стоит на новом варианте, и слушатель saveDone пишет текущее состояние
        // именно в него. Итог сохранения лежит в слайсе слепка (saveStatus).
        dispatch(complectVariantActions.busy(true));
        try {
            await dispatch(saveSnapshot());
        } finally {
            dispatch(complectVariantActions.busy(false));
        }
        return true;
    };

/**
 * Элемент для автосоздания вместо нового: запомненный сироту (элемент создан,
 * запись не сохранилась) либо элемент этой сделки без записи. Второе работает
 * только когда элементы смарта загружены: иначе неизвестно, есть ли они.
 */
const findReusableItem = (state: RootState): ComplectVariantItem | null => {
    const { orphanItem, items, itemsStatus, records } = state.complectVariant;
    if (orphanItem) return orphanItem;
    if (itemsStatus !== 'ready') return null;
    return (
        items.find(
            item => !records.some(record => record.variantSmartId === item.id),
        ) ?? null
    );
};

/** Ручное создание: «Создать копию варианта» (с перечитыванием списка и слепком сделки). */
export const createComplectVariant =
    (title: string): AppThunk<Promise<void>> =>
    async dispatch => {
        await dispatch(createVariant(title, 'manual'));
    };

/** Название нового варианта по главной строке сборки; нет строки или названий — «Вариант N». */
export const buildAutoVariantTitle = (state: RootState): string => {
    const main = findMainRow(state.rowSet.general);
    const supply = main?.refs.supplyCode
        ? resolveSupply(selectCatalog(state), main.refs.supplyCode)
        : null;
    const { items, records } = state.complectVariant;
    return buildVariantTitle({
        complectName: main?.names.shortName,
        supplyName: supply?.shortName,
        takenTitles: items.map(item => item.title),
        existingCount: Math.max(items.length, records.length),
    });
};

/** Идущее создание: параллельные вызовы из разных источников saveDone и документного прогона ждут его же. */
let ensuring: Promise<boolean> | null = null;

/**
 * Сохранение само заводит вариант, когда сборке его не хватает:
 *  - у сделки вариантов ещё нет (новая сделка или старая, «усыновление» при
 *    первом сохранении);
 *  - менеджер начал новый вариант (признак `isNewVariantPending`).
 * Условия собраны в shouldCreateVariantOnSave. Создание идёт лёгким путём
 * (createVariant, режим auto). Это single-flight: параллельный вызов получает
 * промис уже идущего создания и тот же итог. Сбой создания: ошибка в слайсе и
 * тост (notice), слепок сделки не перезаписывается, новых попыток в этом же
 * сохранении нет. Возвращает, стал ли открытым вариант.
 */
export const ensureFirstVariant =
    (): AppThunk<Promise<boolean>> => (dispatch, getState) => {
        if (ensuring) return ensuring;
        const state = getState();
        if (!selectIsVariantAwaited(state)) return Promise.resolve(false);

        const run = dispatch(createVariant(buildAutoVariantTitle(state), 'auto')).then(
            () => getState().complectVariant.openVariantSmartId !== null,
        );
        ensuring = run;
        const release = () => {
            ensuring = null;
        };
        void run.then(release, release);
        return run;
    };

/**
 * Начать новый вариант. Порядок:
 * 1. Правки открытого варианта уходят на сервер. Не записались — остаёмся на
 *    месте, ошибка в слайсе (так же, как при открытии другого варианта).
 * 2. Открытый вариант закрывается (указатель и настройка сделки).
 * 3. Сборка сбрасывается с сохранением контекста: регион, налог и сервисный
 *    отдел остаются.
 * 4. Ставится признак «новый вариант в работе»: первое сохранение с главной
 *    строкой создаст для неё вариант (ensureFirstVariant).
 * Следующий период отдела сервиса ещё не сохранён — отказ: пустую сборку при
 * уходе из него отложить нельзя, и с ней пропали бы наборы остальных вариантов.
 * Возвращает итог (StartNewVariantResult): переход на «Параметры» делает
 * вызывающий, при отказе он показывает текст.
 */
export const startNewVariant =
    (): AppThunk<Promise<StartNewVariantResult>> => async (dispatch, getState) => {
        const state = getState();
        if (
            !state.app.dealId ||
            !getComplectVariantPbxSmartEntityId(state.portal.current)
        ) {
            return { ok: false, message: 'Новый вариант недоступен: нет сделки или смарта вариантов' };
        }
        if (selectIsPeriodSwitching(state)) return { ok: false, message: PERIOD_SWITCHING };
        if (selectIsNextPeriodUnsaved(state)) return { ok: false, message: PERIOD_UNSAVED };

        dispatch(complectVariantActions.clearError());
        dispatch(complectVariantActions.busy(true));
        try {
            if (state.complectVariant.openVariantSmartId !== null) {
                const isSaved = await dispatch(syncOpenComplectVariant());
                if (!isSaved) {
                    const message = saveBeforeLeaveFailure(
                        'начат',
                        getState().complectVariant.error,
                    );
                    dispatch(complectVariantActions.actionFailed(message));
                    return { ok: false, message };
                }
            }
            const leaveWarning = getState().complectVariant.error;
            dispatch(complectVariantActions.setOpenVariant(null));
            await dispatch(
                saveComplectComposition({ openVariantSmartId: null }),
            );
            dispatch(rowSetActions.resetBuildKeepContext());
            dispatch(complectVariantActions.setNewVariantPending(true));
            dispatch(keepLeaveWarning(leaveWarning));
            return { ok: true };
        } finally {
            dispatch(complectVariantActions.busy(false));
        }
    };

/**
 * Открыть вариант: его запись раскладывается по стейту тем же путём, что и
 * слепок сделки. Пока вариант открыт, живое состояние — это он, а слепок
 * сделки повторяет его на момент открытия и каждого сохранения.
 *
 * Порядок:
 * 1. Запрошен вариант с активным указателем — состояние остаётся как есть:
 *    живое состояние новее любой записи в списке. Вариант из подсказки
 *    «открывали в прошлый раз» (lastOpenVariantSmartId) активным не считается
 *    и открывается обычным путём, из записи.
 * 2. Открыт другой вариант — его правки сначала уходят на сервер. Сохранение
 *    не удалось — переключения нет, иначе правки пропали бы.
 * 3. Раскладывается свежая запись из списка (после шага 2 в нём лежит всё,
 *    что вариант получил за сеанс); переданная запись служит запасной.
 * 4. Указатель открытого варианта и настройки сохраняются, затем слепок
 *    сделки перезаписывается состоянием открытого варианта.
 *
 * Возвращает, открылся ли вариант, — переход экрана делается по факту.
 */
export const openComplectVariant =
    (record: ComplectVariantRecordDto): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        const { variantSmartId } = record;
        const { openVariantSmartId } = getState().complectVariant;
        if (variantSmartId !== null && variantSmartId === openVariantSmartId) {
            return true;
        }
        if (selectIsPeriodSwitching(getState())) {
            dispatch(complectVariantActions.actionFailed(PERIOD_SWITCHING));
            return false;
        }

        dispatch(complectVariantActions.clearError());
        dispatch(complectVariantActions.busy(true));
        let leaveWarning: string | null = null;
        try {
            if (openVariantSmartId !== null) {
                const isLeavingSaved = await dispatch(
                    syncOpenComplectVariant(),
                );
                if (!isLeavingSaved) {
                    dispatch(
                        complectVariantActions.actionFailed(
                            saveBeforeLeaveFailure(
                                'открыт',
                                getState().complectVariant.error,
                            ),
                        ),
                    );
                    return false;
                }
                leaveWarning = getState().complectVariant.error;
            }

            const fresh =
                selectVariantRecords(getState()).find(
                    candidate => candidate.variantSmartId === variantSmartId,
                ) ?? record;
            await dispatch(restoreSnapshotRecord(fresh));
            dispatch(complectVariantActions.setOpenVariant(variantSmartId));
            await dispatch(
                saveComplectComposition({ openVariantSmartId: variantSmartId }),
            );
            // слепок сделки повторяет открытый вариант: так перезагрузка
            // страницы поднимает то же состояние, на которое указывает настройка.
            // Следующий период отдела сервиса записал его вместе с настройками
            if (!getState().complectVariant.nextPeriod) await dispatch(saveSnapshot());
            dispatch(keepLeaveWarning(leaveWarning));
            return true;
        } catch (error) {
            dispatch(
                complectVariantActions.actionFailed(
                    errorText(error, 'вариант не открыт'),
                ),
            );
            return false;
        } finally {
            dispatch(complectVariantActions.busy(false));
        }
    };

/**
 * Закрыть вариант: дальше сохранение идёт только в саму сделку. Правки
 * варианта записываются до закрытия; не удалось — вариант остаётся открытым,
 * ошибка показана. Возвращает, закрылся ли вариант.
 */
export const closeComplectVariant =
    (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
        dispatch(complectVariantActions.clearError());
        dispatch(complectVariantActions.busy(true));
        try {
            const isSaved = await dispatch(syncOpenComplectVariant());
            if (!isSaved) {
                dispatch(
                    complectVariantActions.actionFailed(
                        saveBeforeLeaveFailure(
                            'закрыт',
                            getState().complectVariant.error,
                        ),
                    ),
                );
                return false;
            }
            const leaveWarning = getState().complectVariant.error;
            dispatch(complectVariantActions.setOpenVariant(null));
            await dispatch(
                saveComplectComposition({ openVariantSmartId: null }),
            );
            dispatch(keepLeaveWarning(leaveWarning));
            return true;
        } finally {
            dispatch(complectVariantActions.busy(false));
        }
    };

/**
 * Сохранение сделки при открытом варианте пишет и в вариант — менеджеру не
 * нужна отдельная кнопка. Вызывается слушателем после saveSnapshot и перед
 * уходом из варианта (переключение, закрытие).
 *
 * Запись, которую вернул сервер, попадает в список вариантов: повторное
 * открытие и КП по неоткрытым вариантам берут слепки из него.
 *
 * Следом за слепком в элемент смарта варианта пишутся товарные строки его
 * общего набора. Это best-effort: сбой записи строк ставит предупреждение
 * «Товары варианта «…» не записаны в Битрикс: причина» и на результат не влияет.
 *
 * Открыт следующий период отдела сервиса: набор остаётся в сторе и уходит со
 * слепком периода. В запись варианта и в товары его элемента он идёт, только
 * когда вариант завели в этом же периоде, у остальных там действующий комплект.
 *
 * Возвращает true, когда терять нечего: вариант записан либо писать некуда
 * (вариант не открыт) или нечего (в конструкторе ещё нет строк). false —
 * сервер отказал, правки остались только в памяти; ошибка уже в слайсе.
 */
export const syncOpenComplectVariant =
    (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
        const state = getState();
        const variantSmartId = state.complectVariant.openVariantSmartId;
        if (!variantSmartId) return true;
        const snapshot = buildCurrentSnapshotV2(state);
        if (!snapshot) return true;
        if (state.complectVariant.nextPeriod) {
            const build = periodBuildOf(variantSmartId, snapshot, selectCatalog(state));
            dispatch(complectVariantActions.keepPeriodBuild(build));
            if (selectIsRunningVariant(state)(variantSmartId)) return true;
        }
        try {
            const saved = await helper.saveRecord(snapshot, variantSmartId);
            dispatch(complectVariantActions.upsertRecord(saved));
        } catch (error) {
            dispatch(
                complectVariantActions.actionFailed(
                    errorText(error, 'вариант не обновлён'),
                ),
            );
            return false;
        }
        // слепок записан: вариант сохранён. Строки в элемент смарта идут следом
        // и результат не меняют, их сбой остаётся предупреждением
        await dispatch(
            writeVariantProductRows(
                variantSmartId,
                variantTitle(getState(), variantSmartId),
                snapshot,
            ),
        );
        return true;
    };

/**
 * Удалить вариант насовсем: сначала запись в базе конструктора, при успехе —
 * элемент смарта в Битриксе, затем список вариантов перечитывается.
 *
 * Порядок важен. Запись в базе первая: если сервер отказал, в Битриксе
 * ничего не тронуто и вариант остаётся целым. Если Битрикс отказал уже
 * после базы, вариант из конструктора ушёл, элемент остался: итог
 * `bitrix-failed`, человек удалит его в смарте руками.
 *
 * Сбой здесь не пишется в `error` слайса: итог возвращается вызывающему, и
 * экран реагирует по нему (уведомление). Список вариантов при сбое остаётся
 * на экране.
 *
 * Открытый в редакторе вариант не удаляется: он получает правки сделки. Из
 * следующего периода отдела сервиса нельзя удалить вариант действующего комплекта.
 */
export const deleteComplectVariant =
    (variantSmartId: number): AppThunk<Promise<ComplectVariantDeleteResult>> =>
    async (dispatch, getState) => {
        const state = getState();
        const { dealId, domain } = state.app;
        const entityTypeId = getComplectVariantPbxSmartEntityId(
            state.portal.current,
        );
        if (!dealId || !domain || !entityTypeId) {
            return {
                status: 'failed',
                message: 'сделка или смарт «Варианты комплекта» недоступны',
            };
        }
        const blocker = selectVariantDeleteBlocker(state)(variantSmartId);
        if (blocker) return { status: 'blocked', message: blocker };

        dispatch(complectVariantActions.clearError());
        dispatch(complectVariantActions.busy(true));
        try {
            try {
                await helper.deleteRecord({ domain, dealId, variantSmartId });
            } catch (error) {
                return {
                    status: 'failed',
                    message: requestErrorText(
                        error,
                        'сервер не удалил вариант',
                    ),
                };
            }

            let result: ComplectVariantDeleteResult = { status: 'deleted' };
            try {
                await helper.deleteItem(entityTypeId, variantSmartId);
            } catch (error) {
                result = {
                    status: 'bitrix-failed',
                    message: requestErrorText(
                        error,
                        'Битрикс не удалил элемент',
                    ),
                };
            }

            await dispatch(fetchComplectVariants());
            return result;
        } finally {
            dispatch(complectVariantActions.busy(false));
        }
    };

/** Стадия варианта действующего комплекта, но только на следующий период: элемент смарта не меняется. */
const savePeriodStage =
    (variantSmartId: number, stage: ComplectVariantStage): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const stages = getState().complectVariant.nextPeriod?.stages ?? [];
        const previous = stages.find(entry => entry.variantSmartId === variantSmartId)?.stage ?? null;
        dispatch(complectVariantActions.clearError());
        dispatch(complectVariantActions.busy(true));
        dispatch(complectVariantActions.setPeriodStage({ variantSmartId, stage }));
        try {
            await dispatch(savePeriodVariants());
        } catch (error) {
            // только свою: стадии остальных за это время могло записать другое сохранение периода
            dispatch(complectVariantActions.setPeriodStage({ variantSmartId, stage: previous }));
            dispatch(complectVariantActions.actionFailed(errorText(error, 'стадия варианта не изменена')));
        } finally {
            dispatch(complectVariantActions.busy(false));
        }
    };

/**
 * Стадия варианта: «Отклонён» выводит его из документов и из переезда в отдел
 * сервиса, «Черновик» возвращает отклонённый вариант. Кнопками менеджер ставит
 * только эти две, остальные стадии выставляет бэк или менеджер в Битриксе. Стадию
 * считаем от текущего stageId элемента: категорию смарта угадывать нельзя.
 * В следующем периоде отдела сервиса решение по варианту действующего комплекта
 * остаётся за этим периодом; в элемент оно попадает с заявкой (бэк, init-supply).
 */
export const setComplectVariantStage =
    (variantSmartId: number, stage: ComplectVariantStage): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        if (selectIsRunningVariant(state)(variantSmartId)) {
            await dispatch(savePeriodStage(variantSmartId, stage));
            return;
        }
        const entityTypeId = getComplectVariantPbxSmartEntityId(
            state.portal.current,
        );
        const item = state.complectVariant.items.find(
            candidate => candidate.id === variantSmartId,
        );
        const stageId = buildVariantStageId(item?.stageId, stage);
        if (!entityTypeId || !stageId) {
            dispatch(
                complectVariantActions.actionFailed('стадия варианта не построена'),
            );
            return;
        }

        dispatch(complectVariantActions.clearError());
        dispatch(complectVariantActions.busy(true));
        try {
            await helper.updateItemStage(entityTypeId, variantSmartId, stageId);
            await dispatch(fetchComplectVariants());
        } catch (error) {
            dispatch(
                complectVariantActions.actionFailed(
                    errorText(error, 'стадия варианта не изменена'),
                ),
            );
            dispatch(complectVariantActions.busy(false));
        }
    };
