import { Suspense } from 'react';
import { ConnectStartPage } from '@/modules/entities/connect';

/**
 * Начало подключения: организация и домен портала. `?clientId=` — уже
 * выбранная организация; Suspense — граница для `useSearchParams`.
 */
export default function ConnectNewRoutePage() {
    return (
        <Suspense fallback={null}>
            <ConnectStartPage />
        </Suspense>
    );
}
