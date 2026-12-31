import type { RootState } from '@/modules/app/model/store';
import { selectSupplyReportFieldsConfig } from '../../app-settings/model/AppSettingsSlice';
import { resolveSupply, selectCatalog } from '../../catalog';
import { selectClientType } from '../../deal';
import { buildDocBody, setComposition, toDocRows } from '../../document-payload';
import { toOfferClientType } from '../../offer-document';
import { findMainRow } from '../../row-set';
import type { SupplyFormItem } from '../model/dto';
import { visibleSupplyItems, type SupplyFormScope } from './supply-form.util';
import { configuredSupplyItems } from './supply-report-fields.util';

/** Тип клиента, каким его ждёт бэк. */
export const reportClientTypeOf = (state: RootState) => toOfferClientType(selectClientType(state));

/**
 * Содержание отчёта из текущей сборки — та же легаси-форма, что у договора;
 * регионы идут от объединённого наполнения общего набора.
 */
export const reportContentOf = (state: RootState) => {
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

export type ReportContent = NonNullable<ReturnType<typeof reportContentOf>>;

/** Область формы: по ней фильтруются поля (тип клиента, договора, поставки). */
export const supplyFormScope = (state: RootState): SupplyFormScope | null => {
    const content = reportContentOf(state);
    if (!content) return null;
    return {
        clientType: reportClientTypeOf(state),
        contractType: content.body.contractType,
        // тип поставки в каталоге — internet | proxima, как и в форме
        supplyType: content.body.supply.type as SupplyFormScope['supplyType'],
    };
};

/** Поля формы «Поставка» на экране: подходят сборке и не скрыты порталом. */
export const shownSupplyItemsOf = (state: RootState): SupplyFormItem[] => {
    const scope = supplyFormScope(state);
    if (!scope) return [];
    return configuredSupplyItems(
        visibleSupplyItems(state.supplyReport.items, scope),
        selectSupplyReportFieldsConfig(state),
    );
};
