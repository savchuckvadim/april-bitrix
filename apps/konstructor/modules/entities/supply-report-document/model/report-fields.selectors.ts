import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/modules/app/model/store';
import { selectSupplyReportFieldsConfig } from '../../app-settings/model/AppSettingsSlice';
import { SUPPLY_REPORT_DEAL_FIELDS } from '../../contract-document/model/types';
import { buildSupplyCompanyFields } from '../lib/supply-company-fields.util';
import { configuredDealFields } from '../lib/supply-report-fields.util';

const configOf = (state: RootState) => selectSupplyReportFieldsConfig(state);

/** Поля «Сделка и поставка» на экране отчёта: без скрытых порталом, со звёздочками по его настройке. */
export const selectSupplyReportDealFields = createSelector([configOf], config =>
    configuredDealFields(SUPPLY_REPORT_DEAL_FIELDS, config),
);

/** Поля компании в блоке «Клиент»; пусто — портал их не включил, блока нет. */
export const selectSupplyCompanyFields = createSelector(
    [
        (state: RootState) => state.portal.current?.company?.bitrixfields ?? null,
        (state: RootState) => state.app.bitrix.company,
        configOf,
    ],
    buildSupplyCompanyFields,
);
