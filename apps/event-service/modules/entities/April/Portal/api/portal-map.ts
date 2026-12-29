import { getFrontPortal } from '@workspace/nest-event-service-api';
import type { Portal } from '@workspace/pbx';

/**
 * Карта портала — наши поля сделки, компании и контакта — с бэка отдела
 * сервиса. Форма та же, что отдавал Laravel. Приведение нужно, потому что она
 * описана дважды: схемой бэка и рукописным типом пакета pbx.
 */
export const fetchPortalMap = async (domain: string): Promise<Portal> => {
    const { portal } = await getFrontPortal().frontPortalGetPortal({ domain });
    if (!portal) throw new Error('Бэк не вернул карту портала');

    return portal as unknown as Portal;
};
