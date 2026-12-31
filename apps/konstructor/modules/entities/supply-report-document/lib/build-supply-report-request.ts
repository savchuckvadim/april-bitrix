import { salesFlowFields } from '@/modules/app/lib/sales-flow.util';
import type { RootState } from '@/modules/app/model/store';
import {
    SUPPLY_REPORT_DEAL_FIELDS,
    buildContractLt,
    buildDocRegions,
    emptyContractBxRq,
    toContractBxRq,
} from '../../contract-document';
import { selectComplectMode } from '../../complect-variant';
import { selectCrmContacts, selectCrmTraitFields } from '../../crm-contact/model/selectors';
import { findUfKey } from '@workspace/pbx';
import { RQ_TYPE_NAME, RQ_TYPE } from '../../bx-rq/model/types';
import { selectServiceSmartId } from '../../service-offer/model/ServiceOfferSlice';
import { selectPeriodFields, selectPeriodValues } from '../../service-offer/model/period-fields.selectors';
import { APP_DEP } from '@/modules/app/model/AppSlice';
import type {
    InitSupplyFile,
    InitSupplyRequest,
    SupplyFormItem,
    SupplyFormRequest,
    SupplyReportGenerateRequest,
} from '../model/dto';
import { selectSupplyReportDealFields } from '../model/report-fields.selectors';
import { RPA_ARM_COMPLECT_CODE, SUPPLY_REPORT_COMPANY_CODES, SUPPLY_REPORT_MANAGER_CODE } from '../model/types';
import { buildPbxEntityItems, buildPresentPbxEntityItems } from './pbx-entity-items.util';
import { toReportContact, toRpaContact } from './supply-contacts.util';
import { isSupplyDraftFile, supplyFileNameOf } from './supply-file-value.util';
import { visibleSupplyItems, type SupplyFormScope } from './supply-form.util';
import { withInternalFreeLt } from './supply-free-lt.util';
import { reportClientTypeOf, reportContentOf, supplyFormScope, type ReportContent } from './supply-report-content';
import { supplyReportBlocker } from './supply-report-checks';
import { openSpecificationOf } from './supply-specification';
import { reportVariantsOf, supplyVariantsOf } from './supply-variants';

const CLIENT_TYPE_NAME: Record<string, string> = {
    [RQ_TYPE.ORGANIZATION]: RQ_TYPE_NAME.ORGANIZATION,
    [RQ_TYPE.BUDGET]: RQ_TYPE_NAME.BUDGET,
    [RQ_TYPE.IP]: RQ_TYPE_NAME.IP,
    [RQ_TYPE.FIZ]: RQ_TYPE_NAME.FIZ,
};

/**
 * Спецификация сборки на экране для отчёта и заявки: бесплатный LT без пакета
 * своего веса получает пометку «собран нестандартно» (withInternalFreeLt).
 */
const reportSpecification = (state: RootState, content: ReportContent) => ({
    items: withInternalFreeLt(
        openSpecificationOf(state),
        buildContractLt(
            content.catalog,
            content.composition,
            Boolean(state.rowSet.context.serviceDepartment),
            'internal',
        ).freePacket,
    ),
});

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

/**
 * Поля «Сделки и поставки» со значениями открытого периода. У смарта следующего
 * периода полей меньше: описание недостающего берётся у сделки, а его значение —
 * только с экрана, чужое из сделки в документ не попадает. Поля, скрытые
 * порталом с экрана, идут сюда со значением из сделки.
 */
const dealItemsOf = (state: RootState) =>
    buildPbxEntityItems({
        fields: [...(selectPeriodFields(state) ?? []), ...(state.portal.current?.bitrixDeal?.bitrixfields ?? [])],
        entity: selectPeriodValues(state),
        codes: SUPPLY_REPORT_DEAL_FIELDS.map(field => field.code),
        overrides: state.contractDocument.dealFields,
        requiredCodes: selectSupplyReportDealFields(state)
            .filter(field => field.required)
            .map(field => field.code),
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

/**
 * Поля формы в payload: те, что подходят сборке (легаси слал всё, бэк читал по
 * коду). Скрытое порталом поле тоже уходит, с тем значением, что у него есть.
 */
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
    const content = reportContentOf(state);
    const scope = supplyFormScope(state);
    const { domain, dealId, bitrix } = state.app;
    const provider = state.documentProvider.current;
    const rq = state.bxrq.current.item;
    if (!content || !scope || !dealId || !provider) return null;
    const { body, catalog, composition, supply, region } = content;
    const clientType = reportClientTypeOf(state);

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
        // проданные вместе варианты и комплекты набора: у каждого свои товары и наполнение
        variants: reportVariantsOf(state),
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
    const content = reportContentOf(state);
    const scope = supplyFormScope(state);
    const { domain, dealId, bitrix } = state.app;
    const provider = state.documentProvider.current;
    const rq = state.bxrq.current.item;
    if (!content || !scope || !dealId || !provider) return null;
    const { body, catalog, composition, region } = content;
    const clientType = reportClientTypeOf(state);
    const variants = supplyVariantsOf(state);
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
        compositionMode: selectComplectMode(state),
        ...salesFlowFields(state.app.department),
    };
};
