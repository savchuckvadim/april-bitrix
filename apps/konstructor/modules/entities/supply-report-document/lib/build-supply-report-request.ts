import { salesFlowFields } from '@/modules/app/lib/sales-flow.util';
import type { RootState } from '@/modules/app/model/store';
import { resolveSupply, selectCatalog } from '../../catalog';
import { selectVariantStagesLoading } from '../../complect-variant';
import {
    SUPPLY_REPORT_DEAL_FIELDS,
    buildContractLt,
    buildDocRegions,
    contractRequestBlocker,
    emptyContractBxRq,
    missingDealFields,
    missingRequisites,
    toContractBxRq,
} from '../../contract-document';
import { selectCrmContacts, selectCrmTraitFields } from '../../crm-contact/model/selectors';
import { selectClientType } from '../../deal';
import { buildDocBody, setComposition, toDocRows } from '../../document-payload';
import { findUfKey } from '@workspace/pbx';
import { selectModeVariantsPayload, skippedVariantsBlocker, toOfferClientType } from '../../offer-document';
import { RQ_TYPE_NAME, RQ_TYPE } from '../../bx-rq/model/types';
import { findMainRow } from '../../row-set';
import { selectServiceSmartId } from '../../service-offer/model/ServiceOfferSlice';
import { selectPeriodFields, selectPeriodValues } from '../../service-offer/model/period-fields.selectors';
import { selectIsCurrentPeriod } from '../../service-offer/model/period.selectors';
import { APP_DEP } from '@/modules/app/model/AppSlice';
import type {
    InitSupplyFile,
    InitSupplyRequest,
    SupplyFormItem,
    SupplyFormRequest,
    SupplyReportGenerateRequest,
} from '../model/dto';
import { RPA_ARM_COMPLECT_CODE, SUPPLY_REPORT_COMPANY_CODES, SUPPLY_REPORT_MANAGER_CODE } from '../model/types';
import { buildPbxEntityItems, buildPresentPbxEntityItems } from './pbx-entity-items.util';
import { toReportContact, toRpaContact } from './supply-contacts.util';
import { isSupplyDraftFile, supplyFileNameOf } from './supply-file-value.util';
import { missingSupplyFields, visibleSupplyItems, type SupplyFormScope } from './supply-form.util';
import { withInternalFreeLt } from './supply-free-lt.util';

const CLIENT_TYPE_NAME: Record<string, string> = {
    [RQ_TYPE.ORGANIZATION]: RQ_TYPE_NAME.ORGANIZATION,
    [RQ_TYPE.BUDGET]: RQ_TYPE_NAME.BUDGET,
    [RQ_TYPE.IP]: RQ_TYPE_NAME.IP,
    [RQ_TYPE.FIZ]: RQ_TYPE_NAME.FIZ,
};

const clientTypeOf = (state: RootState) =>
    toOfferClientType(
        selectClientType(state),
    );

/**
 * Содержание отчёта из текущей сборки — та же легаси-форма, что у договора;
 * регионы идут от объединённого наполнения общего набора.
 */
const reportBody = (state: RootState) => {
    const catalog = selectCatalog(state);
    const general = state.rowSet.general;
    const main = findMainRow(general);
    const composition = main && setComposition(general, main);
    if (!main || !composition) return null;
    const supply = resolveSupply(catalog, main.refs.supplyCode);
    const body = buildDocBody({ catalog, general, alternative: [] });
    if (!body || !supply) return null;
    const region = catalog.regions.byCode[state.rowSet.context.regionCode ?? ''];
    return {
        catalog,
        general,
        composition,
        supply,
        body: { ...body, rows: toDocRows(catalog, { ...general, collapsed: false }, []) },
        region: region
            ? {
                  number: 0,
                  abs: region.abs,
                  name: region.code,
                  title: region.title,
                  // полное название законодательства региона, как у регионов состава
                  infoblock: region.infoblock || region.title,
              }
            : { number: 0, abs: 1, name: '', title: '', infoblock: '' },
    };
};

/**
 * Спецификация договора для отчёта и заявки: бесплатный LT без пакета своего
 * веса получает пометку «собран нестандартно» (withInternalFreeLt).
 */
const reportSpecification = (state: RootState, content: NonNullable<ReturnType<typeof reportBody>>) => ({
    items: withInternalFreeLt(
        state.contractDocument.specification,
        buildContractLt(
            content.catalog,
            content.composition,
            Boolean(state.rowSet.context.serviceDepartment),
            'internal',
        ).freePacket,
    ),
});

/** Область формы: по ней фильтруются поля (тип клиента, договора, поставки). */
export const supplyFormScope = (state: RootState): SupplyFormScope | null => {
    const content = reportBody(state);
    if (!content) return null;
    return {
        clientType: clientTypeOf(state),
        contractType: content.body.contractType,
        // тип поставки в каталоге — internet | proxima, как и в форме
        supplyType: content.body.supply.type as SupplyFormScope['supplyType'],
    };
};

/** Запрос состава формы: домен, поставщик и область. */
export const buildSupplyFormRequest = (state: RootState): SupplyFormRequest | null => {
    const scope = supplyFormScope(state);
    if (!scope || !state.app.domain) return null;
    return {
        domain: state.app.domain,
        providerId: Number(state.documentProvider.current?.id) || undefined,
        contractType: scope.contractType,
        clientType: scope.clientType,
        supplyType: scope.supplyType,
    };
};

/** Отчёт отдела сервиса запускает перезаключение: действующий комплект в него не отправляют. */
const CURRENT_PERIOD_BLOCKER =
    'Отчёт о поставке делается для следующего периода: вернитесь к документам и выберите «Следующий период»';

/**
 * Почему отчёт сейчас не собрать — те же условия, что у договора, и следующий
 * период у отдела сервиса. С заявкой
 * (процесс поставки включён) отчёт ещё и отправляет участников-вариантов в
 * сервисный отдел: участник, которого собрать нельзя, блокирует формирование.
 */
export const supplyReportBlocker = (state: RootState): string | null =>
    (selectIsCurrentPeriod(state) ? CURRENT_PERIOD_BLOCKER : null) ??
    contractRequestBlocker(state) ??
    // стадии вариантов ещё в пути — кто переезжает в отдел сервиса, пока неизвестно
    (selectVariantStagesLoading(state) ? 'Варианты КП ещё загружаются' : null) ??
    // контакты идут в отчёт и в заявку: без них отчёт ушёл бы без людей
    (state.crmContact.status === 'loading' ? 'Контакты ещё загружаются' : null) ??
    (state.supplyReport.needProcess ? skippedVariantsBlocker(selectModeVariantsPayload(state).skipped) : null);

/** Чего не хватает: обязательные поля сделки, реквизиты, обязательные поля формы. */
export const supplyReportValidationErrors = (state: RootState): string[] => {
    const scope = supplyFormScope(state);
    const visible = scope ? visibleSupplyItems(state.supplyReport.items, scope) : [];
    return [
        ...missingDealFields(state.contractDocument.dealFields, SUPPLY_REPORT_DEAL_FIELDS),
        ...missingRequisites(
            selectClientType(state),
            state.bxrq.current.item,
        ),
        ...missingSupplyFields(visible, state.supplyReport.files),
    ];
};

/**
 * Поля «Сделки и поставки» со значениями открытого периода. У смарта следующего
 * периода полей меньше: описание недостающего берётся у сделки, а его значение —
 * только с экрана, чужое из сделки в документ не попадает.
 */
const dealItemsOf = (state: RootState) =>
    buildPbxEntityItems({
        fields: [...(selectPeriodFields(state) ?? []), ...(state.portal.current?.bitrixDeal?.bitrixfields ?? [])],
        entity: selectPeriodValues(state),
        codes: SUPPLY_REPORT_DEAL_FIELDS.map(field => field.code),
        overrides: state.contractDocument.dealFields,
        requiredCodes: SUPPLY_REPORT_DEAL_FIELDS.filter(field => field.required).map(field => field.code),
    });

const companyItemsOf = (state: RootState, overrides?: Record<string, string>) =>
    buildPresentPbxEntityItems({
        fields: state.portal.current?.company?.bitrixfields ?? null,
        entity: state.app.bitrix.company,
        codes: SUPPLY_REPORT_COMPANY_CODES,
        overrides,
    });

/**
 * ID сотрудника в поле компании «Менеджер ОП» (manager_op) — строка
 * «Менеджер» отчёта; поля на портале нет или оно пустое — null.
 */
export const selectSupplyManagerId = (state: RootState): number | null => {
    const key = findUfKey(state.portal.current?.company?.bitrixfields, SUPPLY_REPORT_MANAGER_CODE);
    const raw: unknown = key ? state.app.bitrix.company?.[key] : undefined;
    const id = Number(Array.isArray(raw) ? raw[0] : raw);
    return Number.isInteger(id) && id > 0 ? id : null;
};

/**
 * Поля компании для печати отчёта: в строке «Менеджер» (поле «Менеджер ОП»)
 * вместо ID — имя сотрудника, если его прочитали при формировании
 * (resolveSupplyManagerName). Имени нет — печатается значение поля, как раньше.
 * Заявка RPA берёт значение компании (companyItemsOf без замены).
 */
const reportCompanyItemsOf = (state: RootState, managerName: string | null) =>
    companyItemsOf(state, managerName ? { [SUPPLY_REPORT_MANAGER_CODE]: managerName } : undefined);

/** Контакты сделки и компании с признаками: в отчёт идут все, у кого они есть. */
const reportContactsOf = (state: RootState) => {
    const traitFields = selectCrmTraitFields(state);
    return selectCrmContacts(state).map(contact => toReportContact(contact, traitFields));
};

/** Поля формы в payload: только видимые менеджеру (легаси слал всё, бэк читал по коду). */
const supplyItemsOf = (state: RootState, scope: SupplyFormScope) =>
    visibleSupplyItems(state.supplyReport.items, scope);

/** Поле для печати отчёта: от файла нужно имя, ссылка с временным ключом Битрикса в запрос не идёт. */
const printedItemOf = (item: SupplyFormItem) =>
    item.type === 'file' ? { ...item, value: supplyFileNameOf(item) || null } : { ...item };

/**
 * Запрос `document-supply-report/generate-document`; блокер или нет сборки — null.
 * Реквизит клиента и ранее созданный договор не нужны: без реквизита бэк
 * печатает прочерки (как у договора, решение владельца 05.11 и 12.11.2026).
 * `managerName` — имя «Менеджера ОП», прочитанное при формировании; null —
 * печатается значение поля компании.
 */
export const buildSupplyReportGenerateRequest = (
    state: RootState,
    managerName: string | null = null,
): SupplyReportGenerateRequest | null => {
    if (supplyReportBlocker(state)) return null;
    const content = reportBody(state);
    const scope = supplyFormScope(state);
    const { domain, dealId, bitrix } = state.app;
    const provider = state.documentProvider.current;
    const rq = state.bxrq.current.item;
    if (!content || !scope || !dealId || !provider) return null;
    const { body, catalog, composition, supply, region } = content;
    const clientType = clientTypeOf(state);

    return {
        domain,
        companyId: String(bitrix.company?.ID ?? ''),
        dealId: String(dealId),
        providerId: Number(provider.id) || 0,
        userId: Number(bitrix.user?.ID) || 0,
        contractType: body.contractType,
        complect: body.complect,
        supply: {
            name: body.supply.name,
            forkp: supply.quantityForKp ?? '',
            number: body.supply.number,
            type: body.supply.type,
        },
        contract: body.contract,
        regions: buildDocRegions(catalog, composition),
        region,
        rows: body.rows,
        arows: body.rows,
        total: body.total,
        contractStart: state.contractDocument.dealFields['contract_start'] ?? '',
        contractEnd: state.contractDocument.dealFields['contract_end'] ?? '',
        contractNumber: state.contractDocument.contractNumber,
        contractCreateDate: state.contractDocument.dealFields['contract_create_date'] ?? '',
        garantClientAssignedName: state.contractDocument.dealFields['garant_client_assigned_name'] ?? '',
        garantClientEmail: state.contractDocument.dealFields['garant_client_email'] ?? '',
        firstPayDate: state.contractDocument.dealFields['first_pay_date'] ?? '',
        clientType,
        bxrq: rq ? toContractBxRq(rq) : emptyContractBxRq(),
        contractSpecificationState: reportSpecification(state, content),
        bxCompanyItems: reportCompanyItemsOf(state, managerName),
        bxContacts: reportContactsOf(state),
        bxDealItems: dealItemsOf(state),
        // generate ждёт свободную форму — интерфейс без индексной сигнатуры разворачиваем
        supplyReport: supplyItemsOf(state, scope).map(printedItemOf),
        contractProviderState: { current: { rq: { fullname: provider.name } } },
        isSupplyReport: true,
        format: state.supplyReport.format,
        rpa_id: state.supplyReport.rpaId ? String(state.supplyReport.rpaId) : undefined,
    };
};

/** Приложенный файл уже записан в поле периода: запись закончилась без сбоя, и лежит там именно он. */
const isStoredFile = ({ supplyReport }: RootState, code: string, filename: string): boolean => {
    const { saving, saveErrors, draft } = supplyReport;
    const named = draft[code];
    return !saving.includes(code) && !saveErrors[code] && isSupplyDraftFile(named) && named.name === filename;
};

/** Договор и счёт, приложенные в форме: в заявку и в передачу уходят содержимым. */
export const supplyFilesOf = (state: RootState): InitSupplyFile[] =>
    Object.entries(state.supplyReport.files).map(([code, file]) => ({
        code,
        filename: file.filename,
        base64: file.base64,
        ...(isStoredFile(state, code, file.filename) ? { isStored: true } : {}),
    }));

/**
 * Запрос `konstructor/init-supply` после отчёта: заявка RPA, файлы в сделку,
 * таймлайн по участникам. Несёт `salesFlow` у отдела продаж: запуск поставки
 * бэк сообщает в поток продаж.
 */
export const buildInitSupplyRequest = (
    state: RootState,
    fileLink: string,
    files: InitSupplyFile[],
): InitSupplyRequest | null => {
    const content = reportBody(state);
    const scope = supplyFormScope(state);
    const { domain, dealId, bitrix } = state.app;
    const provider = state.documentProvider.current;
    const rq = state.bxrq.current.item;
    if (!content || !scope || !dealId || !provider) return null;
    const { body, catalog, composition, region } = content;
    const clientType = clientTypeOf(state);
    const { variants } = selectModeVariantsPayload(state);
    const dealFields = state.portal.current?.bitrixDeal?.bitrixfields ?? null;
    const armField = dealFields?.find(field => field.code === RPA_ARM_COMPLECT_CODE);
    const armRaw = armField && bitrix.deal ? bitrix.deal[`UF_CRM_${armField.bitrixId}`] : undefined;
    const complectArmIds = Array.isArray(armRaw) ? armRaw.map(String) : armRaw ? [String(armRaw)] : [];

    return {
        domain,
        rpa_id: state.supplyReport.rpaId,
        providerId: Number(provider.id) || 0,
        userId: Number(bitrix.user?.ID) || null,
        companyId: Number(bitrix.company?.ID) || null,
        companyName: bitrix.company?.TITLE ?? '',
        dealId,
        // «следующий период» сервисного отдела — заявка знает свой смарт
        serviceSmartId: selectServiceSmartId(state),
        bxContacts: selectCrmContacts(state).map(toRpaContact),
        contract: body.contract,
        contractType: body.contractType,
        regions: buildDocRegions(catalog, composition),
        region,
        bxrq: rq ? toContractBxRq(rq) : emptyContractBxRq(),
        clientType: { code: clientType, name: CLIENT_TYPE_NAME[clientType] ?? clientType },
        contractSpecificationState: reportSpecification(state, content),
        supplyReport: supplyItemsOf(state, scope),
        bxDealItems: dealItemsOf(state),
        bxCompanyItems: companyItemsOf(state),
        file: fileLink,
        complectArmIds,
        // легаси читал UF_CRM_USER_CARDNUM компании напрямую — кода в pbx-каноне нет
        clientArmId: '',
        supply: body.supply,
        total: [body.total],
        // сервисный отдел — перезаключение, продажи — поставка
        flow: state.app.department === APP_DEP.SERVICE ? 'renewal' : 'supply',
        files,
        // участники по режиму сделки («только открытый вариант» даёт открытый, «все
        // варианты» все незакрытые): бэк ставит в заявке ссылку на вариант и переводит его в «Поставку»
        variants: variants.length > 0 ? variants : undefined,
        ...salesFlowFields(state.app.department),
    };
};
