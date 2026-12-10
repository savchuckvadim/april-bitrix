'use client';

import { FC } from 'react';
import { FilterChips } from '@workspace/april-ui/fields';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
// Прямой путь: барель отчёта о презентации тянет UI формы.
import { presentationReportEventKey } from '@/modules/features/AfterPresentation/lib/check-presentation.event-key';
import { selectEventTagOptions } from '../lib/event-tags-selectors';
import { eventTagsActions } from '../model/EventTagsSlice';

const TITLE = 'Признаки';
const HINT =
    'Отметьте, что относится к этому событию. Признак попадёт в отчётность.';

/**
 * Блок «Признаки» формы отчёта: чипы-галочки по каталогу признаков портала
 * для типа этого события. Часть признаков отмечена заранее по полям
 * компании — менеджер снимает и ставит руками. Каталог пуст или признаков
 * для этого типа нет — блока нет.
 */
export const EventTagsBlock: FC = () => {
    const dispatch = useAppDispatch();
    const options = useAppSelector(selectEventTagOptions);
    const eventKey = useAppSelector(presentationReportEventKey);

    if (!options.length) return null;

    const onToggle = (code: string) => {
        const option = options.find(item => item.code === code);
        if (!option) return;
        dispatch(
            eventTagsActions.setTag({
                eventKey,
                code,
                checked: !option.checked,
            }),
        );
    };

    return (
        <div className="flex flex-wrap items-center gap-2 px-1" title={HINT}>
            <span className="text-xs font-medium text-muted-foreground">
                {TITLE}
            </span>
            <FilterChips
                ariaLabel={TITLE}
                items={options.map(option => ({
                    id: option.code,
                    label: option.title,
                    selected: option.checked,
                }))}
                onToggle={onToggle}
            />
        </div>
    );
};
