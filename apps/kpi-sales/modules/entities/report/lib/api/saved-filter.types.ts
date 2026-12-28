import type {
    ReportFilterSaveRequestDto,
    SavedReportFilterDto,
} from '@workspace/nest-kpi-report-sales-api';
import type { FilterInnerCode } from '../../model/types/report/report-type';

/**
 * Сохранённый фильтр с отметкой про колонки. Поля колонок ручек фильтра
 * описаны здесь до перегенерации клиента API.
 */
export type SavedReportFilter = SavedReportFilterDto & {
    /**
     * Колонки не выбирали лично: действует набор портала (в `actions` сервер
     * уже подставил его, пусто — все колонки). Нет — выбраны лично.
     */
    followsPortalColumns?: boolean;
};

/** Ответ ручки фильтра: личный фильтр и колонки портала по умолчанию. */
export interface SavedFilterAnswer {
    /** null — сотрудник ещё ничего не сохранял. */
    filter: SavedReportFilter | null;
    /** Коды колонок портала; пусто — видны все. */
    defaultActions: FilterInnerCode[];
}

/** Фильтра нет, колонки портала не заданы (и пока ответ не пришёл). */
export const NO_SAVED_FILTER: SavedFilterAnswer = {
    filter: null,
    defaultActions: [],
};

export type SaveReportFilterRequest = Omit<
    ReportFilterSaveRequestDto,
    'filter'
> & { filter: SavedReportFilter };
