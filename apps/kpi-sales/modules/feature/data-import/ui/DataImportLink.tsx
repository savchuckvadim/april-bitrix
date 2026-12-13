'use client';

import { FileUp } from 'lucide-react';
import { HeaderAction } from '@/modules/shared';
// Прямые пути, не index сущности: в шапке нужны адрес и две строки текста.
import { DATA_IMPORT_PATH } from '@/modules/entities/data-import/lib/data-import.const';
import { DATA_IMPORT_TEXT } from '@/modules/entities/data-import/lib/data-import.texts';
import { useCanOpenDataImport } from '../hooks/use-can-open-data-import';

/**
 * Кнопка-иконка «Загрузка данных» в шапке: ведёт на страницу раздела. Видна
 * всем сотрудникам портала, кроме публичной части; в «Смотреть как…» раздел
 * виден, но кнопки записи там выключены.
 */
export const DataImportLink = () => {
    const canOpen = useCanOpenDataImport();
    if (!canOpen) return null;
    return (
        <HeaderAction
            icon={FileUp}
            label={DATA_IMPORT_TEXT.title}
            hint={DATA_IMPORT_TEXT.navHint}
            href={DATA_IMPORT_PATH}
        />
    );
};
