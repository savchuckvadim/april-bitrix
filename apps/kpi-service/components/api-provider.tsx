import { trackConnection } from '@workspace/april-ui/feedback';
import { configureBaseURL as configureEventServiceURL } from '@workspace/nest-event-service-api';
import {
    $api as kpiSalesApi,
    configureBaseURL as configureKpiSalesURL,
} from '@workspace/nest-kpi-report-sales-api';
import {
    $api as kpiServiceApi,
    configureBaseURL as configureKpiServiceURL,
} from '@workspace/nest-kpi-report-service-api';
import {
    EVENT_SERVICE_API_URL,
    KPI_SALES_API_URL,
    KPI_SERVICE_API_URL,
} from '@/modules/shared/config/backend-urls';

configureKpiServiceURL(KPI_SERVICE_API_URL);
configureKpiSalesURL(KPI_SALES_API_URL);
configureEventServiceURL(EVENT_SERVICE_API_URL);

trackConnection(kpiServiceApi, { id: 'kpi-report-service' });
trackConnection(kpiSalesApi, { id: 'kpi-report-sales' });

export function ApiProvider({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
