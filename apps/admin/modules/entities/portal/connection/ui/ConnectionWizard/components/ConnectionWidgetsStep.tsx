'use client';

import { APP_WIDGETS_LINK } from '@/modules/entities/app-widgets/consts/app-widgets.const';
import { CabinetAppBlock } from '@/modules/entities/portal/cabinet';
import { GuideLink } from '@/modules/shared/ui/guide';
import {
    CONNECTION_TEXT as TEXT,
    connectionLinks,
} from '../../../consts/connection.const';
import { CabinetCardGate } from './CabinetCardGate';

/** Шаг «Виджеты»: выбрать нужные в настройках портала и обновить на портале. */
export const ConnectionWidgetsStep = ({ portalId }: { portalId: number }) => (
    <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
            <p className="text-sm">{TEXT.widgetsText}</p>
            <GuideLink
                link={{
                    title: TEXT.widgetsLink,
                    href: connectionLinks.settings(portalId),
                }}
            />
            <GuideLink link={APP_WIDGETS_LINK} />
        </div>
        <CabinetCardGate portalId={portalId}>
            {card => (
                <CabinetAppBlock
                    portalId={portalId}
                    app={card.app}
                    showAuthMode={false}
                />
            )}
        </CabinetCardGate>
    </div>
);
