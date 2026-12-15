'use client';

import { MicroSelect } from '@workspace/april-ui';
import {
    REPORT_COLUMN_ICONS,
    REPORT_COLUMN_ICON_CODES,
    REPORT_COLUMN_ICON_LABELS,
    isReportColumnIconCode,
    type ReportColumnIconCode,
} from '@/modules/feature/report-table-view';
import { MY_TABLE_ICON_DEFAULT } from '../consts/report-settings-my-table.consts';
import { MY_TABLE_TEXT } from '../consts/report-settings-my-table.texts';
import type { MyTableColumnView } from '../lib/report-settings-my-table';

const T = MY_TABLE_TEXT.icons;

const ICON_OPTIONS = REPORT_COLUMN_ICON_CODES.map(code => ({
    value: code,
    label: REPORT_COLUMN_ICON_LABELS[code],
}));

interface ReportSettingsColumnIconRowProps {
    column: MyTableColumnView;
    onChange: (key: string, icon: ReportColumnIconCode | null) => void;
}

/**
 * Строка показателя: действующая иконка, название и выбор иконки — «по
 * типу показателя» или одна из набора.
 */
export const ReportSettingsColumnIconRow = ({
    column,
    onChange,
}: ReportSettingsColumnIconRowProps) => {
    const current = column.ownIcon ?? column.defaultIcon;
    const Icon = current === null ? null : REPORT_COLUMN_ICONS[current];
    const defaultLabel =
        column.defaultIcon === null
            ? T.noDefault
            : T.byDefault(REPORT_COLUMN_ICON_LABELS[column.defaultIcon]);

    return (
        <div className="flex items-center gap-2 py-0.5">
            <span className="flex size-5 shrink-0 items-center justify-center text-muted-foreground">
                {Icon && <Icon className="size-4" aria-hidden />}
            </span>
            <span
                className="min-w-0 flex-1 truncate text-sm"
                title={column.name}
            >
                {column.name}
            </span>
            <MicroSelect
                value={column.ownIcon ?? MY_TABLE_ICON_DEFAULT}
                options={[
                    { value: MY_TABLE_ICON_DEFAULT, label: defaultLabel },
                    ...ICON_OPTIONS,
                ]}
                onChange={value =>
                    onChange(
                        column.key,
                        isReportColumnIconCode(value) ? value : null,
                    )
                }
                ariaLabel={T.selectLabel(column.name)}
            />
        </div>
    );
};
