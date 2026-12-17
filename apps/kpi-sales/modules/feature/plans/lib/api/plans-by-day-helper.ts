import { customAxios } from '@workspace/nest-kpi-report-sales-api';
import type {
    PlanCalendar,
    PlanCommonNormPreview,
    PlanCommonNormRequest,
    PlanCommonNormResponse,
    PlanDaySaveRequest,
    PlanMirrorRunResponse,
    PlanNormAddRequest,
    PlanNormAddResponse,
    PlanNormsList,
    PlanOverrideSaveRequest,
    PlanPeriodResponse,
} from '../../model/plans-by-day.types';
import { PLANS_BY_DAY_URL } from '../plans-by-day.consts';

/**
 * Портал и кто спрашивает или правит — Bitrix id реального пользователя
 * сессии строкой, как в DTO (бэк сверяет его с сессией портала; в
 * «Смотреть как…» правки запрещены).
 */
export interface PlansByDayScope {
    domain: string;
    requesterUserId: string;
}

const post = <T>(url: string, data: object): Promise<T> =>
    customAxios<T>({
        url,
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        data,
    });

/**
 * Ручки планов по дням — через тот же транспорт `customAxios`, что и
 * generated-клиент kpi-report (как DigestTasksHelper): его перехватчик
 * прикладывает ключ сессии портала и на 401 один раз переоткрывает сессию.
 * Типы — ручные до перегенерации клиента; в каждом запросе — портал и
 * requesterUserId.
 */
export class PlansByDayHelper {
    listNorms(scope: PlansByDayScope): Promise<PlanNormsList> {
        return post(PLANS_BY_DAY_URL.normsList, scope);
    }

    /** Новая норма: всем, одному сотруднику (userId) или нескольким (userIds). */
    addNorm(
        scope: PlansByDayScope,
        norm: PlanNormAddRequest,
    ): Promise<PlanNormAddResponse> {
        return post(PLANS_BY_DAY_URL.normsAdd, { ...scope, ...norm });
    }

    deleteNorm(scope: PlansByDayScope, id: string): Promise<unknown> {
        return post(PLANS_BY_DAY_URL.normsDelete, { ...scope, id });
    }

    /** Одна норма для всех с даты и исключения — одной транзакцией. */
    applyCommonNorm(
        scope: PlansByDayScope,
        request: PlanCommonNormRequest,
    ): Promise<PlanCommonNormResponse> {
        return post(PLANS_BY_DAY_URL.normsApplyCommon, {
            ...scope,
            ...request,
        });
    }

    /** Кого заменит общая норма показателя с даты (без записи). */
    previewCommonNorm(
        scope: PlansByDayScope,
        code: string,
        validFrom: string,
    ): Promise<PlanCommonNormPreview> {
        return post(PLANS_BY_DAY_URL.normsApplyCommonPreview, {
            ...scope,
            code,
            validFrom,
        });
    }

    calendar(
        scope: PlansByDayScope,
        month: string,
        userIds: readonly number[],
        codes: readonly string[],
    ): Promise<PlanCalendar> {
        return post(PLANS_BY_DAY_URL.calendar, {
            ...scope,
            month,
            userIds,
            ...(codes.length ? { codes } : {}),
        });
    }

    saveDay(scope: PlansByDayScope, day: PlanDaySaveRequest): Promise<unknown> {
        return post(PLANS_BY_DAY_URL.daySave, { ...scope, ...day });
    }

    saveOverride(
        scope: PlansByDayScope,
        override: PlanOverrideSaveRequest,
    ): Promise<unknown> {
        return post(PLANS_BY_DAY_URL.overrideSave, { ...scope, ...override });
    }

    deleteOverride(
        scope: PlansByDayScope,
        target: { userId: number; day: string; code: string },
    ): Promise<unknown> {
        return post(PLANS_BY_DAY_URL.overrideDelete, { ...scope, ...target });
    }

    /** «Записать планы в поля сейчас»: задача зеркала в очередь. */
    runMirror(scope: PlansByDayScope): Promise<PlanMirrorRunResponse> {
        return post(PLANS_BY_DAY_URL.mirrorRun, scope);
    }

    period(
        scope: PlansByDayScope,
        userIds: readonly number[],
        from: string,
        to: string,
    ): Promise<PlanPeriodResponse> {
        return post(PLANS_BY_DAY_URL.period, { ...scope, userIds, from, to });
    }
}
