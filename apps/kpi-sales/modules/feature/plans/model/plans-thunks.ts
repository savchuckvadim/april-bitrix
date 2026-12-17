import type { AppThunk } from '@/modules/app/model/store';
import { checkAccess, EAccessFeature } from '@/modules/shared/access';
import { selectAccessContext } from '@/modules/app/lib/access/use-access';
import { PlansHelper } from '../lib/api/plans-helper';
import { plansErrorText } from '../lib/plans-error.util';
import { PLANS_BY_DAY_ERRORS } from '../lib/plans-by-day.texts';
import { PLANS_SETTINGS_TEXT } from '../lib/plans-settings.texts';
import { plansActions } from './plans-slice';
import { selectPlansRequesterUserId } from './plans.selectors';
import type { PlansConfig, PlanTargetSaveItem } from './index';

const helper = new PlansHelper();

/** Bitrix id всех сотрудников структуры (планы читаем для всех видимых). */
const structureUserIds = (
    items: { ID?: string | number }[] | undefined,
): number[] =>
    [...new Set((items ?? []).map(item => Number(item?.ID)).filter(id => id > 0))];

/**
 * Ленивая загрузка планов (idle-guard): каталог+конфиг портала и цели
 * сотрудников видимой структуры. Публичная /share и выключенная фича —
 * не грузим (блоки и так скрыты гейтами).
 */
export const loadPlansData = (): AppThunk => async (dispatch, getState) => {
    const state = getState();
    if (state.plans.status !== 'idle') return;
    if (!state.app.domain || state.app.isPublic) return;
    if (!checkAccess(EAccessFeature.PLANS_VIEW, selectAccessContext(state))) {
        return;
    }

    dispatch(plansActions.loading());
    try {
        const { catalog, config, byDay } = await helper.getConfig(
            state.app.domain,
        );
        const hasEnabled = config.indicators.some(item => item.enabled);
        // Цели тянем, только если планы настроены и ведутся в полях
        // пользователя: при планах по дням план считает бэк.
        const targetsByUser = hasEnabled && !byDay
            ? await helper.getTargets(
                  state.app.domain,
                  structureUserIds(getState().department.items),
              )
            : {};
        dispatch(
            plansActions.ready({ catalog, config, targetsByUser, byDay }),
        );
    } catch {
        dispatch(plansActions.error());
    }
};

/**
 * Режим планов перед сохранением старым окном (цели в полях
 * пользователя). Признак «планы по дням» читается при загрузке, а вкладка
 * могла быть открыта до их включения — тогда targets/save сервер
 * превратил бы в личные месячные нормы поверх общей. Перечитываем конфиг:
 * планы по дням включены — ничего не шлём, стор как после свежей загрузки
 * (экран переключается на нормы) и объясняем словами; перечитать не
 * удалось — тоже не сохраняем, просим повторить. true — режим прежний,
 * сохранять можно.
 */
const confirmLegacyPlansMode =
    (domain: string): AppThunk<Promise<boolean>> =>
    async dispatch => {
        try {
            const { catalog, config, byDay } = await helper.getConfig(domain);
            if (!byDay) return true;
            dispatch(
                plansActions.ready({
                    catalog,
                    config,
                    targetsByUser: {},
                    byDay,
                }),
            );
            dispatch(
                plansActions.saveError(PLANS_SETTINGS_TEXT.byDayEnabledMeanwhile),
            );
        } catch (error) {
            dispatch(
                plansActions.saveError(
                    plansErrorText(error, PLANS_SETTINGS_TEXT.modeCheckFailed),
                ),
            );
        }
        return false;
    };

/**
 * Сохранение раздела «Планы» (только PLANS_CONFIGURE — гейт UI +
 * повторная проверка здесь): конфиг портала + изменённые цели, затем
 * перечитка целей (правда из Bitrix). От имени реального пользователя
 * сессии (requesterUserId — сервер проверяет право и пишет автора); его
 * нет — запрос не уходит. Отказ сервера — его текстом (403 по праву).
 * При планах по дням цели не шлются: targets/save там стал бы нормами, а
 * планы задают нормы и календарь раздела. Старое окно перед отправкой
 * перечитывает режим (confirmLegacyPlansMode).
 */
export const savePlans =
    (
        config: PlansConfig,
        targets: PlanTargetSaveItem[],
    ): AppThunk<Promise<boolean>> =>
    async (dispatch, getState) => {
        const state = getState();
        const ctx = selectAccessContext(state);
        if (!state.app.domain || state.app.isPublic) return false;
        if (!checkAccess(EAccessFeature.PLANS_CONFIGURE, ctx)) return false;
        const requesterUserId = selectPlansRequesterUserId(state);
        if (!requesterUserId) {
            dispatch(plansActions.saveError(PLANS_BY_DAY_ERRORS.session));
            return false;
        }

        dispatch(plansActions.saving());
        if (
            !state.plans.byDay &&
            !(await dispatch(confirmLegacyPlansMode(state.app.domain)))
        ) {
            return false;
        }
        try {
            const savedConfig = await helper.saveConfig(
                state.app.domain,
                requesterUserId,
                config,
            );
            // Планы по дням: цели в поля пишет бэк (зеркало), здесь — только
            // показатели и названия.
            if (state.plans.byDay) {
                dispatch(
                    plansActions.saved({
                        config: savedConfig,
                        targetsByUser: state.plans.targetsByUser,
                    }),
                );
                return true;
            }
            await helper.saveTargets(
                state.app.domain,
                requesterUserId,
                targets,
            );
            const targetsByUser = await helper.getTargets(
                state.app.domain,
                structureUserIds(getState().department.items),
            );
            dispatch(
                plansActions.saved({ config: savedConfig, targetsByUser }),
            );
            return true;
        } catch (error) {
            dispatch(
                plansActions.saveError(
                    plansErrorText(error, PLANS_SETTINGS_TEXT.saveFailedHint),
                ),
            );
            return false;
        }
    };
