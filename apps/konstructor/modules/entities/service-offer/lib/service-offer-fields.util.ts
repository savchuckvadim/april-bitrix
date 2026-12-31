import { resolveSwrCache, SWR_DAY_MS } from '@workspace/api';
import { PortalHelper } from '../../portal/lib/api/portal-helper';
import { getServiceOfferPbxSmart } from '../../portal/lib/portal-util';
import { PBX_SMART_TYPE, type PBXField, type Portal } from '../../portal/model/dto';

/** Версия схемы полей смарта в кэше: меняем вместе с формой FieldDto. */
const SMART_FIELDS_CACHE_VERSION = 1;

const helper = new PortalHelper();

const fetchFields = async (domain: string): Promise<PBXField[]> => {
    const { smarts } = await helper.fetchParts(domain, {
        parts: ['smarts'],
        smartTypes: [PBX_SMART_TYPE.SERVICE_OFFER],
    });
    return smarts?.[0]?.bitrixfields ?? [];
};

/**
 * Поля смарта «Сервис Предложение» с кодами. На входе конструктор берёт
 * портал без полей смартов, поэтому они читаются отдельно, при первом
 * переходе в следующий период, и лежат в кэше сутки. Портал пришёл полной
 * моделью (запасной путь) — поля уже в нём, запроса нет.
 */
export const loadServiceOfferFields = async (domain: string, portal: Portal | null): Promise<PBXField[]> => {
    const known = getServiceOfferPbxSmart(portal)?.bitrixfields;
    if (known?.length) return known;
    const { value } = await resolveSwrCache<PBXField[]>({
        key: { name: 'service-offer-fields', domain, version: SMART_FIELDS_CACHE_VERSION },
        staleAfterMs: SWR_DAY_MS,
        fetcher: () => fetchFields(domain),
    });
    return value;
};
