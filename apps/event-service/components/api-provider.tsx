import { setConfig } from '@workspace/api';
import { configureBaseURL } from '@workspace/nest-event-service-api';
import { EVENT_SERVICE_API_URL } from '@/modules/app/consts/backend-url';

// Это серверный компонент, поэтому имеет доступ к process.env
setConfig({
    apiKey: process.env.ONLINE_API_KEY || '',
});

// Бэкенд event-service (back/apps/event-service).
if (EVENT_SERVICE_API_URL) {
    configureBaseURL(EVENT_SERVICE_API_URL);
}

export function ApiProvider({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
