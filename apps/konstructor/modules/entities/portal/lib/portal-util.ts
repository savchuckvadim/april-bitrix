import type { IBXDeal } from '@bitrix/domain';
import {
    PBX_DEAL_CATEGORY,
    PBX_RPA_SUPPLY,
    PBX_SALES_BASE_FINAL_STAGE_CODES,
    PBX_SMART_TYPE,
    type PBXSmart,
    type Portal,
    type SalesFunnelScope,
} from '../model/dto';

/** bitrixId категории приходит строкой («34») — наружу отдаём число. */
const toId = (raw: string | number | null | undefined): number | null => {
    const id = Number(raw);
    return Number.isFinite(id) && id > 0 ? id : null;
};

const findDealCategoryId = (
    portal: Portal | null,
    code: string,
): number | null =>
    toId(
        portal?.bitrixDeal?.categories.find(category => category.code === code)
            ?.bitrixId,
    );

const findSmart = (portal: Portal | null, type: string): PBXSmart | null =>
    portal?.smarts.find(smart => smart.type === type) ?? null;

export const getRpaSupplyTypeId = (portal: Portal | null): number | null =>
    toId(portal?.rpas.find(rpa => rpa.code === PBX_RPA_SUPPLY)?.bitrixId);

export const getSalesCategoryId = (portal: Portal | null): number | null =>
    findDealCategoryId(portal, PBX_DEAL_CATEGORY.SALES);

export const getServiceCategoryId = (portal: Portal | null): number | null =>
    findDealCategoryId(portal, PBX_DEAL_CATEGORY.SERVICE);

/** Воронка «ОП Презентации» (код sales_presentation); нет на портале — null. */
export const getPresentationCategoryId = (portal: Portal | null): number | null =>
    findDealCategoryId(portal, PBX_DEAL_CATEGORY.PRESENTATION);

/**
 * Воронка «ОП Основная» (sales_base) в числах Битрикса и её финальные стадии.
 * Нет слепка или воронки на портале — null. Номер 0 допустим: это общая воронка.
 */
export const getSalesFunnelScope = (
    portal: Portal | null,
): SalesFunnelScope | null => {
    const category = portal?.bitrixDeal?.categories?.find(
        item => item.code === PBX_DEAL_CATEGORY.SALES,
    );
    if (!category?.bitrixId?.trim()) return null;
    const categoryId = Number(category.bitrixId);
    if (!Number.isFinite(categoryId) || categoryId < 0) return null;
    const finalStageIds = new Set(
        category.stages
            .filter(stage => PBX_SALES_BASE_FINAL_STAGE_CODES.has(stage.code))
            .map(stage => String(stage.bitrixId)),
    );
    return { categoryId, finalStageIds };
};

/** Сделка в сервисной воронке — конструктор работает в режиме отдела сервиса. */
export const getIsServiceDepartment = (
    portal: Portal | null,
    deal: IBXDeal | null,
): boolean => {
    const serviceCategoryId = getServiceCategoryId(portal);
    const dealCategoryId = toId(deal?.CATEGORY_ID);
    return (
        serviceCategoryId !== null &&
        dealCategoryId !== null &&
        serviceCategoryId === dealCategoryId
    );
};

/** Смарт «Предложение на будущий период» (сервисный отдел). */
export const getServiceOfferPbxSmart = (portal: Portal | null): PBXSmart | null =>
    findSmart(portal, PBX_SMART_TYPE.SERVICE_OFFER);

export const getServiceOfferPbxSmartEntityId = (
    portal: Portal | null,
): number | null => getServiceOfferPbxSmart(portal)?.entityTypeId || null;

/**
 * Смарт «Варианты комплекта»: несколько собранных предложений внутри одной
 * сделки. Не установлен на портале — null, и конструктор работает как раньше.
 */
export const getComplectVariantPbxSmart = (portal: Portal | null): PBXSmart | null =>
    findSmart(portal, PBX_SMART_TYPE.COMPLECT_VARIANT);

export const getComplectVariantPbxSmartEntityId = (
    portal: Portal | null,
): number | null => getComplectVariantPbxSmart(portal)?.entityTypeId || null;

/** С неё начинается полное имя поля RPA в Битриксе. */
const RPA_FIELD_PREFIX = 'UF_RPA_';

export type RpaSupplyFieldCode = 'rpa_crm_base_deal' | 'service_offer_smart';

const findRpaSupplyField = (portal: Portal | null, fieldCode: RpaSupplyFieldCode) =>
    portal?.rpas.find(item => item.code === PBX_RPA_SUPPLY)?.bitrixfields.find(field => field.code === fieldCode);

/** Поле процесса «Поставка» установлено на портале: по неизвестному полю Битрикс отвечает ошибкой. */
export const hasRpaSupplyField = (portal: Portal | null, fieldCode: RpaSupplyFieldCode): boolean =>
    Boolean(findRpaSupplyField(portal, fieldCode)?.bitrixId);

/**
 * Полный ключ UF-поля RPA «Поставка» по коду поля (`UF_RPA_<typeId>_<fieldId>`).
 * У части порталов поле записано уже полным именем (UF_RPA_1_RPA_CRM_BASE_DEAL):
 * вторая приставка даёт 400 «Unknown field definition». Правило то же, что в
 * PortalModel.getRpaFieldBitrixId на бэке.
 */
export const getRpaFieldId = (
    portal: Portal | null,
    rpaBxEntityTypeId: number,
    fieldCode: RpaSupplyFieldCode,
): string => {
    const fieldId = String(findRpaSupplyField(portal, fieldCode)?.bitrixId ?? '');
    if (fieldId.startsWith(RPA_FIELD_PREFIX)) return fieldId;
    return `${RPA_FIELD_PREFIX}${rpaBxEntityTypeId}_${fieldId}`;
};

/** Чьё поле смотрим: сделки или элемента смарта «Предложение на будущий период» */
export type PortalFieldOwner = 'deal' | 'service_offer';

/**
 * Поле множественное: установка pbx заводит такие поля типом `multiple` (строка
 * со многими значениями), других признаков слепок портала не несёт. Нет поля
 * или слепка — false, и значение пишется как у обычного поля.
 */
export const isPortalFieldMultiple = (
    portal: Portal | null,
    fieldCode: string,
    owner: PortalFieldOwner = 'deal',
): boolean => {
    const fields =
        owner === 'deal'
            ? portal?.bitrixDeal?.bitrixfields
            : findSmart(portal, PBX_SMART_TYPE.SERVICE_OFFER)?.bitrixfields;
    return fields?.some(field => field.code === fieldCode && field.type === 'multiple') ?? false;
};
