'use client';

import { FC } from 'react';
import { EntityHistoryCard } from '@/modules/entities/EVHistory/ui/EntityHistoryCard';
import { KpiRecordTagsRowActions } from '@/modules/features/KpiRecordTags';

/**
 * История общения по компании во вкладке отчёта.
 *
 * Вся логика (ленивая загрузка при появлении, постраничность, фолбэк на поля
 * клиента) живёт в самой сущности — вкладка её только показывает. Так экран
 * сущности и вкладка не разъезжаются в поведении.
 */
export const HistoryTab: FC = () => (
    // У строк — признаки записи и «Изменить признаки» уже отправленного отчёта.
    <EntityHistoryCard
        fill
        renderRecordActions={record => (
            <KpiRecordTagsRowActions record={record} />
        )}
    />
);
