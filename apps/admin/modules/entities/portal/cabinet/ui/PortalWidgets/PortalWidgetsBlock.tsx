'use client';

import { Button } from '@workspace/ui/components/button';
import { APP_WIDGETS_LINK } from '@/modules/entities/app-widgets/consts/app-widgets.const';
import { useAppWidgets } from '@/modules/entities/app-widgets/lib/hooks/use-app-widgets';
import { GuideLink } from '@/modules/shared/ui/guide';
import { PORTAL_WIDGETS_TEXT as TEXT } from '../../consts/portal-widgets.const';
import { widgetChoices } from '../../lib/view/portal-widgets.view';
import type { CabinetAppStatus } from '../../model';
import { PortalWidgetsForm } from './PortalWidgetsForm';

interface PortalWidgetsBlockProps {
    portalId: number;
    app: Pick<CabinetAppStatus, 'installed' | 'widgets'>;
}

/**
 * «Виджеты на портале»: отметить нужные и сразу поставить. Список хранится в
 * настройках портала, названия и места — в «Виджетах приложения».
 */
export const PortalWidgetsBlock = ({
    portalId,
    app,
}: PortalWidgetsBlockProps) => {
    const catalog = useAppWidgets();

    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
                <h4 className="text-sm font-medium">{TEXT.title}</h4>
                <p className="text-sm">{TEXT.intro}</p>
                <GuideLink link={APP_WIDGETS_LINK} />
            </div>
            {catalog.isLoading && (
                <p className="text-sm text-muted-foreground">{TEXT.loading}</p>
            )}
            {catalog.isError && !catalog.data && (
                <div className="flex flex-wrap items-center gap-3">
                    <p className="text-sm text-destructive">{TEXT.failed}</p>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={catalog.isFetching}
                        onClick={() => void catalog.refetch()}
                    >
                        {TEXT.retry}
                    </Button>
                </div>
            )}
            {catalog.data && (
                <PortalWidgetsForm
                    portalId={portalId}
                    app={app}
                    groups={widgetChoices(catalog.data)}
                />
            )}
        </div>
    );
};
