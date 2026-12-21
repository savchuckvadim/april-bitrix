import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { resetSwrCacheRuntime, writeSwrCache } from '@workspace/api';

import { getAppConfigCacheKey } from '@/modules/app/lib/cache/app-config-cache';

import {
    DIRECT_CAPABILITY_DEFAULTS,
    buildDirectFlowSettings,
    loadDirectFlowSettings,
} from './direct-capability';
import {
    TEST_DOMAIN,
    mountDefaultKvWindow,
    mountKvWindow,
} from './outbox-test-kit';

/**
 * Карта прав прямого пути и сборка FlowSettings: дефолты доктрины А4 (все
 * опциональные права выключены) и зеркальность бэковым выражениям
 * isTaskChecklistEnabled / resolveFieldPolicySettings.
 */

describe('DIRECT_CAPABILITY_DEFAULTS — карта прав доктрины А4', () => {
    it('все опциональные права выключены (отсутствие права ≡ запрету)', () => {
        expect(DIRECT_CAPABILITY_DEFAULTS).toEqual({
            allowSmartWrites: false,
            allowKpiWrites: false,
            allowPresDealWrites: false,
            allowXoDealWrites: false,
            allowLeadRequestSync: false,
            allowTransferNotify: false,
        });
    });
});

describe('замок писателей сделки и KPI', () => {
    it('KPI, «Презентации» и «ХО» выключены, пока писатели пакета не сняты с бэка полным синком', () => {
        // Включить — только после полного синка писателей основной сделки
        // и KPI / «ОП История» с бэка (см. комментарий у дефолтов). Пока
        // их пишет отложенный исполнитель сервера.
        const { allowKpiWrites, allowPresDealWrites, allowXoDealWrites } =
            DIRECT_CAPABILITY_DEFAULTS;
        expect({ allowKpiWrites, allowPresDealWrites, allowXoDealWrites }).toEqual({
            allowKpiWrites: false,
            allowPresDealWrites: false,
            allowXoDealWrites: false,
        });
        expect(buildDirectFlowSettings(null).capabilities).toMatchObject({
            allowKpiWrites: false,
            allowPresDealWrites: false,
            allowXoDealWrites: false,
        });
    });
});

describe('buildDirectFlowSettings — зеркало бэковых выражений', () => {
    it('без настроек: чек-листы выключены, политики полей — дефолты схемы (undefined)', () => {
        const settings = buildDirectFlowSettings(null);

        expect(settings.withTaskChecklist).toBe(false);
        expect(settings.fieldPolicySettings).toBeUndefined();
        expect(settings.capabilities).toEqual(DIRECT_CAPABILITY_DEFAULTS);
        expect(settings.leadUfDefinitions).toBeUndefined();
    });

    it('значения портала коэрцируются Boolean — как у бэкового use-case', () => {
        const settings = buildDirectFlowSettings({
            withTaskChecklist: true,
            withCalculatedNextEvent: false,
            withFinalFieldsReset: true,
            withRefineStageOnPlan: true,
        });

        expect(settings.withTaskChecklist).toBe(true);
        expect(settings.fieldPolicySettings).toEqual({
            calculatedNextEvent: false,
            resetOnFinal: true,
        });
        expect(settings.stageRuleSettings).toEqual({ refineStageOnPlan: true });
    });

    it('ключа правила стадий нет (кэш прошлой схемы) — undefined, дефолт схемы решает use-case', () => {
        const settings = buildDirectFlowSettings({ withTaskChecklist: false });

        expect(settings.stageRuleSettings).toBeUndefined();
    });

    it('ответ без ключей политик (кэш прошлой схемы) — политики undefined, дефолты схемы решает use-case', () => {
        const settings = buildDirectFlowSettings({ withTaskChecklist: false });

        expect(settings.fieldPolicySettings).toBeUndefined();
    });

    it('каталог признаков событий — разбор JSON настройки; настроек нет — пусто', () => {
        const tag = { code: 'law_forum', title: 'Юрфорум', types: ['presentation'] };

        expect(
            buildDirectFlowSettings({ eventTags: JSON.stringify([tag]) }).eventTags,
        ).toEqual([tag]);
        expect(buildDirectFlowSettings(null).eventTags).toEqual([]);
    });

    it('капабилити — копия дефолтов, а не общая ссылка', () => {
        const settings = buildDirectFlowSettings(null);

        expect(settings.capabilities).not.toBe(DIRECT_CAPABILITY_DEFAULTS);
    });
});

describe('loadDirectFlowSettings — слепок настроек из swr-кэша', () => {
    beforeEach(() => {
        mountDefaultKvWindow();
        resetSwrCacheRuntime();
    });

    afterEach(() => {
        mountKvWindow(null);
        resetSwrCacheRuntime();
    });

    it('читает ту же запись, которой живёт AppConfigThunk', async () => {
        await writeSwrCache(getAppConfigCacheKey(TEST_DOMAIN), {
            withTaskChecklist: true,
            withCalculatedNextEvent: true,
            withFinalFieldsReset: false,
        });

        const settings = await loadDirectFlowSettings(TEST_DOMAIN);

        expect(settings.withTaskChecklist).toBe(true);
        expect(settings.fieldPolicySettings).toEqual({
            calculatedNextEvent: true,
            resetOnFinal: false,
        });
        expect(settings.capabilities).toEqual(DIRECT_CAPABILITY_DEFAULTS);
    });

    it('кэша нет — безопасные дефолты, как у бэка при упавших настройках', async () => {
        const settings = await loadDirectFlowSettings(TEST_DOMAIN);

        expect(settings.withTaskChecklist).toBe(false);
        expect(settings.fieldPolicySettings).toBeUndefined();
        expect(settings.capabilities).toEqual(DIRECT_CAPABILITY_DEFAULTS);
    });
});
