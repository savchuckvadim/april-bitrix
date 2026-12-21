import type {
    ClosedSalesDealDto,
    ClosedSalesEmployeeDto,
    ClosedSalesReportDto,
    ClosedSalesTotalsDto,
    HotClientDealDto,
    HotClientsReportDto,
    HotClientsRequestDtoThreshold,
    HotClientsTotalsDto,
} from '@workspace/nest-kpi-report-sales-api';
import type { FinanceSaleSourceFields } from './sale-source.types';

export type {
    FinanceExcelSaleSourceFields,
    FinanceSaleSourceFields,
} from './sale-source.types';

/** Доменные алиасы generated DTO финансовой аналитики. */
/** Закрытая сделка + источники продажи (локальные поля поверх orval). */
export type FinanceClosedDeal = ClosedSalesDealDto & FinanceSaleSourceFields;
export type FinanceClosedTotals = ClosedSalesTotalsDto;
export type FinanceClosedEmployee = Omit<ClosedSalesEmployeeDto, 'deals'> & {
    deals: FinanceClosedDeal[];
};
export type FinanceClosedReport = Omit<ClosedSalesReportDto, 'employees'> & {
    employees: FinanceClosedEmployee[];
};

export type FinanceHotDeal = HotClientDealDto;
export type FinanceHotTotals = HotClientsTotalsDto;
export type FinanceHotReport = HotClientsReportDto;

export type FinanceHotThreshold = HotClientsRequestDtoThreshold;

/** Ссылка на сделку в Битриксе. */
export const bitrixDealUrl = (domain: string, dealId: number): string =>
    `https://${domain}/crm/deal/details/${dealId}/`;

/** Ссылка на компанию в Битриксе. */
export const bitrixCompanyUrl = (
    domain: string,
    companyId: number,
): string => `https://${domain}/crm/company/details/${companyId}/`;
