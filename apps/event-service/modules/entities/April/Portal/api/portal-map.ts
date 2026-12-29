import { getFrontPortal } from '@workspace/nest-event-service-api';
import type { Portal } from '@workspace/pbx';
import { PORTAL_PARTS } from '../type/service-portal';

/**
 * Карта портала — наши поля сделки и контакта — с бэка отдела сервиса. Форма
 * частей та же, что отдавал Laravel. Приведение нужно, потому что она описана
 * дважды: схемой бэка и рукописным типом пакета pbx.
 */
export const fetchPortalMap = async (domain: string): Promise<Portal> => {
    const parts = await getFrontPortal().frontPortalGetPortalParts({
        domain,
        parts: [...PORTAL_PARTS],
    });
    if (!parts) throw new Error('Бэк не вернул карту портала');

    return parts as unknown as Portal;
};
