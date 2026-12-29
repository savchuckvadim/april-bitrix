

import { getOrkReport, GetOrkReportKpiResponseDto, OrkReportKpiData } from '@workspace/nest-kpi-report-service-api';
import type { ReportRequest } from '../model/types/report/report-request.type';


export const getReportDataAPI = async (
    reportData: ReportRequest,
): Promise<OrkReportKpiData[] | null> => {
    let reportResponse: GetOrkReportKpiResponseDto | null = null;


    try {
        const api = getOrkReport()
        console.log('getReportDataAPI api', api);
        console.log('getReportDataAPI reportData', reportData);
        reportResponse = await api.kpiGet({
            domain: reportData.domain,
            filters: reportData.filters,
        })
        console.log('reportResponse', reportResponse);

        return reportResponse.report || [];
    } catch (error) {

        console.error('❌ Proxy error:', error);
    }
    return null;
};
