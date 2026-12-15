'use client';

import { FilterChips, SectionCard } from '@workspace/april-ui';
import { BREAKDOWNS_TEXT } from '../consts/report-settings-breakdowns.texts';
import type { BreakdownChoiceView } from '../lib/report-settings-breakdown-rows';
import { ReportSettingsSwitchRow } from './ReportSettingsSwitchRow';

const T = BREAKDOWNS_TEXT.clientTypeSplit;

interface ReportSettingsClientTypeSplitCardProps {
    choices: readonly BreakdownChoiceView[];
    onChange: (code: string, on: boolean) => void;
    /** «ИП, физлица и адвокаты — коммерция». */
    commerceMerge: boolean;
    onCommerceMergeChange: (on: boolean) => void;
}

/**
 * «Разрез по типу клиента»: отметки колонок (показатели и подколонки
 * признаков из формы), у которых будут подколонки «бюджет / коммерсы /
 * прочие», и переключатель «ИП, физлица и адвокаты — коммерция» (тогда
 * «бюджет / коммерсы / тип не задан»). Подсказка — как собрать «Взял в
 * работу» по типу клиента.
 */
export const ReportSettingsClientTypeSplitCard = ({
    choices,
    onChange,
    commerceMerge,
    onCommerceMergeChange,
}: ReportSettingsClientTypeSplitCardProps) => (
    <SectionCard title={T.title} density="compact">
        <p className="text-xs text-muted-foreground">
            {commerceMerge ? T.noteCommerceMerge : T.note}
        </p>
        {choices.length > 0 ? (
            <FilterChips
                ariaLabel={T.choicesLabel}
                items={choices.map(item => ({
                    id: item.code,
                    label: item.name,
                    selected: item.selected,
                }))}
                onToggle={code =>
                    onChange(
                        code,
                        !choices.some(
                            item => item.code === code && item.selected,
                        ),
                    )
                }
            />
        ) : (
            <p className="text-sm text-muted-foreground">{T.empty}</p>
        )}
        <ReportSettingsSwitchRow
            id="report-settings-client-type-commerce-merge"
            label={T.commerceMergeLabel}
            checked={commerceMerge}
            onChange={onCommerceMergeChange}
        />
        <p className="text-xs text-muted-foreground">{T.commerceMergeHint}</p>
        <p className="text-xs text-muted-foreground">{T.hint}</p>
    </SectionCard>
);
