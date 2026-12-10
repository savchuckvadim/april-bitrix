'use client';

import { Trash2 } from 'lucide-react';
import { FilterChips, IconAction, SelectField } from '@workspace/april-ui';
import { BREAKDOWNS_TEXT } from '../consts/report-settings-breakdowns.texts';
import type { TagColumnRowView } from '../lib/report-settings-breakdown-rows';

const T = BREAKDOWNS_TEXT.tagColumns;

interface ReportSettingsTagColumnRowProps {
    row: TagColumnRowView;
    onTagChange: (to: string) => void;
    onRemove: () => void;
    onIndicatorChange: (base: string, on: boolean) => void;
}

/**
 * Строка признака: выбор признака (свой и ещё не занятые), «убрать» и
 * отметки показателей, у которых будет подколонка «в т. ч. <признак>».
 * Без отметок признак не сохранится — под отметками пояснение.
 */
export const ReportSettingsTagColumnRow = ({
    row,
    onTagChange,
    onRemove,
    onIndicatorChange,
}: ReportSettingsTagColumnRowProps) => {
    const selected = new Set(row.indicators.filter(item => item.selected).map(item => item.code));
    return (
        <div className="space-y-2 border-b py-3 last:border-b-0">
            <div className="flex items-end gap-2">
                <SelectField
                    id={`report-settings-tag-${row.tag}`}
                    label={T.tagLabel}
                    options={row.tagOptions}
                    value={row.tag}
                    onChange={onTagChange}
                    className="min-w-0 flex-1 sm:max-w-xs"
                />
                <IconAction icon={Trash2} label={T.remove} hint={T.removeHint} onClick={onRemove} />
            </div>
            {row.indicators.length > 0 ? (
                <FilterChips
                    ariaLabel={T.indicatorsLabel(row.title)}
                    items={row.indicators.map(item => ({
                        id: item.code,
                        label: item.name,
                        selected: item.selected,
                    }))}
                    onToggle={code => onIndicatorChange(code, !selected.has(code))}
                />
            ) : (
                <p className="text-xs text-muted-foreground">{T.noBases}</p>
            )}
            {selected.size === 0 && row.indicators.length > 0 && (
                <p className="text-xs text-muted-foreground">{T.noIndicators}</p>
            )}
        </div>
    );
};
