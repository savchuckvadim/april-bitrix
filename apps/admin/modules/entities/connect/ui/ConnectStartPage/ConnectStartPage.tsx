'use client';

import { useSearchParams } from 'next/navigation';
import { GuideLink } from '@/modules/shared/ui/guide';
import { START_TEXT as TEXT } from '../../consts/connect.const';
import {
    CONNECT_BOARD_PATH,
    CONNECT_CLIENT_PARAM,
} from '../../consts/connect-routes.const';
import { parseClientIdParam } from '../../lib/start-form';
import { StartConnectionForm } from './components/StartConnectionForm';

/**
 * «Новое подключение»: организация и адрес портала, дальше — мастер.
 * Читает `?clientId=` из адреса, поэтому страница оборачивает в `Suspense`.
 */
export const ConnectStartPage = () => {
    const clientId = parseClientIdParam(
        useSearchParams().get(CONNECT_CLIENT_PARAM),
    );

    return (
        <div className="max-w-3xl space-y-6">
            <div className="space-y-2">
                <h1 className="text-3xl font-bold">{TEXT.title}</h1>
                <p className="text-sm text-muted-foreground">{TEXT.intro}</p>
                <GuideLink
                    link={{ title: TEXT.back, href: CONNECT_BOARD_PATH }}
                />
            </div>
            {/* key: другая организация в адресе — форма начинается заново. */}
            <StartConnectionForm key={clientId ?? 'new'} clientId={clientId} />
        </div>
    );
};
