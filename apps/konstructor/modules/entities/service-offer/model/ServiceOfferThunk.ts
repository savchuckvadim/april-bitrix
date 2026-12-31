import type { AppThunk } from '@/modules/app/model/store';
import { APP_DEP } from '@/modules/app/model/AppSlice';
import { withAttempts } from '@/modules/shared/lib/with-attempts.util';
// прямым путём: баррель вариантов тянет слепок и период
import { savedPeriodVariantId } from '../../complect-variant/lib/period-variants.util';
import { getServiceOfferPbxSmartEntityId } from '../../portal/lib/portal-util';
// прямым путём: баррель поставщика тянет хуки
import { applyDealProvider } from '../../provider/model/DocumentProviderThunk';
import { SnapshotHelper, parseSnapshotRecord, restoreSnapshotRecord, snapshotActions, type V1Record } from '../../snapshot';
import { latestServiceSmartId, loadCurrentPeriod, loadNextPeriod } from '../lib/load-period.util';
import { parkedBuildOf, parkedProviderOf } from '../lib/parked-build.util';
import { periodSwitchBlocker } from '../lib/period-switch-blocker.util';
import { settlePeriodWrites } from '../lib/settle-period-writes.util';
import { serviceOfferActions } from './ServiceOfferSlice';
import type { ServicePeriodMode } from './types';

const snapshotHelper = new SnapshotHelper();

const WRITES_PENDING = 'Поля документов ещё записываются: переключите период через несколько секунд';
const ITEM_DENIED =
    'Нет прав на элемент следующего периода в Битриксе: его поля не видны, введённое здесь сохранится в сборке';

const errorText = (error: unknown, fallback: string): string =>
    error instanceof Error ? error.message : fallback;

/**
 * Сервисный отдел на входе: какие слепки есть у сделки — обычный («текущий
 * период») и со `serviceSmartId` («следующий период»). Смарта на портале
 * нет или отдел не сервисный — ничего не делаем, конструктор работает как раньше.
 */
export const initServiceOffer = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
    const state = getState();
    const { domain, dealId, department } = state.app;
    if (department !== APP_DEP.SERVICE || !domain || !dealId) return;
    if (!getServiceOfferPbxSmartEntityId(state.portal.current)) return;
    if (state.serviceOffer.status !== 'idle') return;

    dispatch(serviceOfferActions.loading());
    try {
        // список ждёт вход, и по нему же видно, какие варианты принадлежат следующему периоду
        const records = await withAttempts(() => snapshotHelper.listSnapshots(domain, dealId));
        const smartId = latestServiceSmartId(records);
        dispatch(
            serviceOfferActions.loaded({
                smartId,
                hasDealSnapshot: records.some(record => !record.serviceSmartId),
                hasSmartSnapshot: smartId !== null,
            }),
        );
    } catch (error) {
        dispatch(serviceOfferActions.failed(errorText(error, 'слепки сервисной сделки не загружены')));
    }
};

/** Сборка периода → в конструктор; её нет — на экране остаётся прежняя, черновики документов пустые. */
const restorePeriod =
    (record: V1Record | null): AppThunk<Promise<void>> =>
    async dispatch => {
        if (record) await dispatch(restoreSnapshotRecord(record, { isDealSnapshot: true, withDocuments: true }));
        else dispatch(snapshotActions.documentsRestored({}));
    };

/**
 * Переключение периода. Сначала дописываются поля открытого и читается всё, что
 * нужно новому (слепок, а у следующего ещё элемент смарта с его полями); не
 * прочиталось — открытый период и всё введённое остаются на месте. Потом период
 * открывается целиком: сборка, даты и номер договора, счёт, поставщик и блок
 * «Поставка» берутся из его собственных записей, значения другого периода в нём
 * не видны и правками не задеваются. Своей записи у периода ещё нет — он
 * продолжается с того места, где его оставили в этой сессии. Следующий период
 * открыли впервые — его стартом становится текущая сборка (легаси: смарт
 * создавался копией текущей сделки), а поля документов начинаются пустыми.
 */
export const setServicePeriod =
    (mode: ServicePeriodMode): AppThunk<Promise<void>> =>
    async (dispatch, getState) => {
        const state = getState();
        const { domain, dealId } = state.app;
        const entityTypeId = getServiceOfferPbxSmartEntityId(state.portal.current);
        const { mode: opened, smartId, switching } = state.serviceOffer;
        if (opened === mode || switching || !domain || !dealId || !entityTypeId) return;
        const isSameDeal = (): boolean => getState().app.dealId === dealId && getState().app.domain === domain;
        const blocker = periodSwitchBlocker(state);
        if (blocker) {
            dispatch(serviceOfferActions.refused(blocker));
            return;
        }

        dispatch(serviceOfferActions.switching(true));
        let isItemDenied = false;
        try {
            if (!(await settlePeriodWrites(getState))) throw new Error(WRITES_PENDING);
            const next =
                mode === 'smart'
                    ? await loadNextPeriod({ domain, dealId, smartId, entityTypeId, portal: state.portal.current })
                    : null;
            const saved = next ? next.record : await loadCurrentPeriod(domain, dealId);
            // запись, которую не разобрать, не должна оставить конструктор на полпути между периодами
            const own = saved ? parseSnapshotRecord(saved, getState().catalog.catalog) : null;
            if (!isSameDeal()) return;
            isItemDenied = next?.isItemDenied ?? false;
            const variantSmartId =
                next && own && !own.documents?.periodVariants
                    ? savedPeriodVariantId(getState().complectVariant.records, own, next.smartId)
                    : null;
            const parked = getState().serviceOffer.parked[mode];
            dispatch(serviceOfferActions.periodLeft(parkedBuildOf(getState())));
            dispatch(
                serviceOfferActions.periodOpened({
                    hasSnapshot: own !== null,
                    ...(next
                        ? {
                              mode: 'smart',
                              smartId: next.smartId,
                              fields: next.fields,
                              values: next.values,
                              variantSmartId,
                          }
                        : { mode: 'deal' }),
                }),
            );
            // запись поставщика не называет (старая или её нет): остаётся тот, с которым из периода ушли
            const leftProvider = own?.provider ? null : parkedProviderOf(parked);
            if (leftProvider) dispatch(snapshotActions.providerRestored(leftProvider));
            // поставщик периода — до раскладки: налог в ценах слепка сверяется уже с ним
            dispatch(applyDealProvider());
            await dispatch(restorePeriod(own ? saved : (parked ?? saved)));
        } catch (error) {
            if (isSameDeal()) dispatch(serviceOfferActions.refused(errorText(error, 'период не переключён')));
            return;
        }
        dispatch(isItemDenied ? serviceOfferActions.refused(ITEM_DENIED) : serviceOfferActions.switching(false));
    };
