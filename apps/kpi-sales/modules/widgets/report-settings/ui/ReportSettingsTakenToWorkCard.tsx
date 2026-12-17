'use client';

import { FilterChips, SectionCard } from '@workspace/april-ui';
import { KPI_COMMERCE_CLIENT_TYPES } from '@/modules/shared/lib/kpi-tag-indicator-codes.util';
import { TAG_INDICATORS_TEXT } from '../consts/report-settings-tag-indicators.texts';
import { ReportSettingsSwitchRow } from './ReportSettingsSwitchRow';

const T = TAG_INDICATORS_TEXT.takenToWork;

interface ReportSettingsTakenToWorkCardProps {
    enabled: boolean;
    onChange: (enabled: boolean) => void;
    /** Коды типов клиента, которые считаются коммерцией. */
    commerceTypes: readonly string[];
    onCommerceTypeChange: (code: string, on: boolean) => void;
}

/**
 * «Взято в работу»: переключатель портала (колонки «всего», «бюджет»,
 * «коммерсы» в конце таблицы событий) и выбор типов клиента, которые
 * считаются коммерцией.
 */
export const ReportSettingsTakenToWorkCard = ({
    enabled,
    onChange,
    commerceTypes,
    onCommerceTypeChange,
}: ReportSettingsTakenToWorkCardProps) => (
    <SectionCard title={T.title} density="compact">
        <ReportSettingsSwitchRow
            id="report-settings-taken-to-work"
            label={T.switchLabel}
            checked={enabled}
            onChange={onChange}
        />
        <p className="text-xs text-muted-foreground">{T.note}</p>
        <p className="text-sm">{T.commerceLabel}</p>
        <FilterChips
            ariaLabel={T.commerceLabel}
            items={KPI_COMMERCE_CLIENT_TYPES.map(type => ({
                id: type.code,
                label: type.name,
                selected: commerceTypes.includes(type.code),
            }))}
            onToggle={code =>
                onCommerceTypeChange(code, !commerceTypes.includes(code))
            }
        />
        <p className="text-xs text-muted-foreground">{T.commerceHint}</p>
        <p className="text-xs text-muted-foreground">{T.columns}</p>
    </SectionCard>
);
