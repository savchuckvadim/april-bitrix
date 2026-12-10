'use client';

import { Plus } from 'lucide-react';
import { IconAction, SectionCard } from '@workspace/april-ui';
import { BREAKDOWNS_TEXT } from '../consts/report-settings-breakdowns.texts';
import type { TagColumnRowView } from '../lib/report-settings-breakdown-rows';
import { ReportSettingsTagColumnRow } from './ReportSettingsTagColumnRow';

const T = BREAKDOWNS_TEXT.tagColumns;

interface ReportSettingsTagColumnsCardProps {
    rows: readonly TagColumnRowView[];
    /** Есть признак, который ещё не добавлен. */
    canAdd: boolean;
    onAdd: () => void;
    onRemove: (tag: string) => void;
    onTagChange: (from: string, to: string) => void;
    onIndicatorChange: (tag: string, base: string, on: boolean) => void;
}

/**
 * «Подколонки по признакам»: по строке на признак — какой признак и у каких
 * показателей подколонка «в т. ч. <признак>». Добавить — кнопкой в шапке
 * (первый свободный признак портала), убрать — в строке.
 */
export const ReportSettingsTagColumnsCard = ({
    rows,
    canAdd,
    onAdd,
    onRemove,
    onTagChange,
    onIndicatorChange,
}: ReportSettingsTagColumnsCardProps) => (
    <SectionCard
        title={T.title}
        density="compact"
        actions={
            <IconAction
                icon={Plus}
                label={T.add}
                hint={canAdd ? T.addHint : T.noFreeTags}
                onClick={onAdd}
                disabled={!canAdd}
                variant="outline"
            />
        }
    >
        <p className="text-xs text-muted-foreground">{T.note}</p>
        {rows.length > 0 ? (
            <div>
                {rows.map(row => (
                    <ReportSettingsTagColumnRow
                        key={row.tag}
                        row={row}
                        onTagChange={to => onTagChange(row.tag, to)}
                        onRemove={() => onRemove(row.tag)}
                        onIndicatorChange={(base, on) => onIndicatorChange(row.tag, base, on)}
                    />
                ))}
            </div>
        ) : (
            <p className="text-sm text-muted-foreground">{T.empty}</p>
        )}
        <p className="text-xs text-muted-foreground">{BREAKDOWNS_TEXT.columnsNote}</p>
    </SectionCard>
);
