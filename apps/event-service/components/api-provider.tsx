import { setConfig } from '@workspace/api';
import { configureBaseURL } from '@workspace/nest-event-service-api';
import { configurePortalSource } from '@workspace/pbx';
import { EVENT_SERVICE_API_URL } from '@/modules/app/consts/backend-url';
import { fetchPortalMap } from '@/modules/entities/April/Portal/api/portal-map';

// appId попадает в ключ браузерного кэша: «Звонки» открыты на том же адресе,
// и карту портала каждое приложение хранит у себя.
setConfig({ appId: 'event-service' });

// Бэкенд event-service (back/apps/event-service).
if (EVENT_SERVICE_API_URL) {
    configureBaseURL(EVENT_SERVICE_API_URL);
}
configurePortalSource(fetchPortalMap);

export function ApiProvider({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
