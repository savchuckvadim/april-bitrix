'use client';

import React from 'react';
import { Settings2 } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { SectionCard } from '@workspace/april-ui';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { GlassActionStatus } from '@/modules/shared';
import type { usePlansSettings } from '../hooks/use-plans-settings';
import { PLANS_SETTINGS_TEXT as T } from '../lib/plans-settings.texts';
import { PlansIndicatorSettingsRow } from './PlansIndicatorSettingsRow';
import { PlansTargetsGrid } from './PlansTargetsGrid';

interface PlansIndicatorsFormProps {
    settings: ReturnType<typeof usePlansSettings>;
    /**
     * Планы по дням: без периода задания и сетки целей — план задают нормы
     * (поля пользователя бэк обновляет сам).
     */
    byDay: boolean;
}

/**
 * Показатели планов (бывшее окно «Плановые показатели»): включение, свои
 * названия, период задания и цели сотрудников; при планах по дням — только
 * включение и названия. «Сохранить» пишет конфиг портала и изменённые цели.
 */
export const PlansIndicatorsForm: React.FC<PlansIndicatorsFormProps> = ({
    settings,
    byDay,
}) => {
    const catalog = useAppSelector(state => state.plans.catalog);
    const enabledDraft = settings.draftIndicators
        .filter(config => config.enabled)
        .flatMap(config => {
            const meta = catalog.find(item => item.code === config.code);
            return meta ? [{ meta, config }] : [];
        });

    if (settings.saveStatus === 'saving') {
        return (
            <GlassActionStatus
                status="progress"
                title={T.saving}
                description={byDay ? T.savingHintByDay : T.savingHint}
            />
        );
    }
    if (settings.saveStatus === 'saved') {
        return (
            <GlassActionStatus
                status="success"
                title={T.saved}
                description={byDay ? T.savedHintByDay : T.savedHint}
                actions={
                    <Button size="sm" onClick={settings.resetStatus}>
                        {T.done}
                    </Button>
                }
            />
        );
    }
    if (settings.saveStatus === 'error') {
        return (
            <GlassActionStatus
                status="error"
                title={T.saveFailed}
                error={settings.saveError}
                actions={
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={settings.resetStatus}
                    >
                        {T.back}
                    </Button>
                }
            />
        );
    }

    return (
        <SectionCard
            title={T.indicatorsTitle}
            density="compact"
            actions={
                settings.canToggleIndicators ? (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-xs text-muted-foreground"
                        onClick={settings.toggleShowAllIndicators}
                    >
                        <Settings2 className="h-3.5 w-3.5" />
                        {settings.showAllIndicators
                            ? T.showConfigured
                            : T.showAll}
                    </Button>
                ) : undefined
            }
        >
            <p className="text-xs text-muted-foreground">
                {byDay ? T.introByDay : T.introLegacy}
            </p>
            <div className="grid gap-2">
                {settings.visibleIndicators.map(config => {
                    const meta = catalog.find(
                        item => item.code === config.code,
                    );
                    if (!meta) return null;
                    return (
                        <PlansIndicatorSettingsRow
                            key={config.code}
                            meta={meta}
                            config={config}
                            withPeriod={!byDay}
                            onPatch={patch =>
                                settings.patchIndicator(config.code, patch)
                            }
                        />
                    );
                })}
            </div>
            {!byDay && (
                <>
                    <p className="pt-2 text-xs text-muted-foreground">
                        {T.targetsTitle}
                    </p>
                    <PlansTargetsGrid
                        indicators={enabledDraft}
                        employees={settings.employees}
                        valueOf={settings.targetValue}
                        onChange={settings.setTargetValue}
                    />
                </>
            )}
            <div className="flex justify-end">
                <Button size="sm" onClick={settings.save}>
                    {T.save}
                </Button>
            </div>
        </SectionCard>
    );
};
