'use client';

import { FC } from 'react';
import { FilterChips, ToneBadge } from '@workspace/april-ui';
import type { KpiTagsEdit } from '../lib/hooks/use-kpi-record-tags-edit';
import { sourceToggleBlock, splitOptions } from '../lib/kpi-record-tags-edit';
import type { KpiRecordTagsOptions } from '../lib/kpi-record-tags.types';
import { KPI_TAGS_TEXT as TEXT } from '../lib/kpi-record-tags-texts';
import { KpiRecordTagsSectionTitle as SectionTitle } from './KpiRecordTagsSectionTitle';

interface KpiRecordTagsFormProps {
    view: KpiRecordTagsOptions;
    edit: KpiTagsEdit;
    /** Правка закрыта (нет права, «Работать как», идёт сохранение). */
    readOnly: boolean;
}

/**
 * Отметки окна «Изменить признаки»: обычные признаки, у «Продажи» — ещё
 * источники продажи (можно несколько; последний обязательный не снять),
 * автоматические — только показать.
 */
export const KpiRecordTagsForm: FC<KpiRecordTagsFormProps> = ({
    view,
    edit,
    readOnly,
}) => {
    const { signs, sources } = splitOptions(view);
    const onToggle = (code: string) => {
        if (!readOnly) edit.toggle(code);
    };
    const chipsOf = (options: typeof signs) =>
        options.map(option => {
            const isChecked = edit.checked.includes(option.code);
            const isLocked =
                isChecked &&
                sourceToggleBlock(view, edit.checked, option.code) !== null;
            return {
                id: option.code,
                label: option.title,
                selected: isChecked,
                hint: isLocked ? TEXT.lastSourceHint : undefined,
            };
        });

    if (!signs.length && !sources.length && !view.autoTags.length) {
        return <p className="text-sm text-muted-foreground">{TEXT.nothing}</p>;
    }

    return (
        <div className="space-y-3">
            {signs.length > 0 && (
                <div className="space-y-1.5">
                    <SectionTitle title={TEXT.signs} />
                    <FilterChips
                        ariaLabel={TEXT.signs}
                        items={chipsOf(signs)}
                        onToggle={onToggle}
                    />
                </div>
            )}

            {sources.length > 0 && (
                <div className="space-y-1.5">
                    <SectionTitle title={TEXT.sources} hint={TEXT.sourcesHint} />
                    <FilterChips
                        ariaLabel={TEXT.sources}
                        items={chipsOf(sources)}
                        onToggle={onToggle}
                    />
                </div>
            )}

            {view.autoTags.length > 0 && (
                <div className="space-y-1.5">
                    <SectionTitle title={TEXT.auto} />
                    <div className="flex flex-wrap gap-1.5">
                        {view.autoTags.map(tag => (
                            <ToneBadge key={tag.code} tone="muted" variant="soft">
                                {tag.title}
                            </ToneBadge>
                        ))}
                    </div>
                </div>
            )}

            {view.keptTags.length > 0 && (
                <p className="text-xs text-muted-foreground">
                    {TEXT.kept(view.keptTags.length)}
                </p>
            )}
        </div>
    );
};
