// Публичная поверхность фичи «Источник продажи» (признаки каталога с типом «sale»).
export { saleSourceReducer, saleSourceActions } from './model/SaleSourceSlice';
export {
    selectIsSaleSourceMissing,
    selectIsSaleSourceRequired,
    selectIsSaleSourceVisible,
    selectReportSaleSources,
    selectSaleSourceNeedsPreset,
} from './lib/sale-source-selectors';
export { toSaleSourcesDto } from './lib/sale-sources-dto';
export type { SaleSourcesDtoPart } from './lib/sale-sources-dto';
export { SALE_SOURCE_TEXT } from './lib/sale-source-texts';
export { SaleSourceField } from './ui/SaleSourceField';
