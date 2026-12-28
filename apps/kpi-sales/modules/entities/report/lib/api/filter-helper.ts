import { getSalesReportFilter } from '@workspace/nest-kpi-report-sales-api';
import type { FilterInnerCode } from '../../model/types/report/report-type';
import type {
    SavedFilterAnswer,
    SaveReportFilterRequest,
} from './saved-filter.types';

/**
 * Сохранённые фильтры отчёта — новый бэк kpi-report-sales
 * (замена legacy online API /report/settings/*).
 */
export class ReportFilterHelper {
    private api: ReturnType<typeof getSalesReportFilter>;

    constructor() {
        this.api = getSalesReportFilter();
    }

    /** Старый сервер колонок портала не присылает — видны все. */
    async getSaved(domain: string, userId: number): Promise<SavedFilterAnswer> {
        const response: Partial<SavedFilterAnswer> | undefined =
            await this.api.reportSettingsGetFilter({ domain, userId });
        return {
            filter: response?.filter ?? null,
            defaultActions: (response?.defaultActions ??
                []) as FilterInnerCode[],
        };
    }

    async save(dto: SaveReportFilterRequest): Promise<void> {
        await this.api.reportSettingsSaveFilter(dto);
    }
}
