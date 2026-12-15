'use client';

import { GuideLink } from '@/modules/shared/ui/guide';
import { CONNECTION_TEXT as TEXT, portalConnectionHref } from '../../consts/connection.const';

/** Ссылка с вкладки «Кабинет» на пошаговое подключение. */
export const ConnectionFlowNotice = ({ portalId }: { portalId: number }) => (
    <div className="rounded-md border px-3 py-2">
        <GuideLink link={{ title: TEXT.cabinetNotice, href: portalConnectionHref(portalId) }} />
    </div>
);
