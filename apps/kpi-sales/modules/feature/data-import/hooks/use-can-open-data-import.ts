import { selectIsPublic, useAccess, useAppSelector } from '@/modules/app';
import { EAccessFeature } from '@/modules/shared/access';

/**
 * Раздел «Загрузка данных» открыт всем сотрудникам портала (решение
 * владельца 12.12.2026), но не публичной части (общие ссылки /share):
 * там нет сотрудника и ключа сессии портала.
 */
export const useCanOpenDataImport = (): boolean => {
    const canOpen = useAccess(EAccessFeature.DATA_IMPORT);
    const isPublic = useAppSelector(selectIsPublic);
    return canOpen && !isPublic;
};
