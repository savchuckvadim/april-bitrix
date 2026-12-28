'use client';

import { PORTAL_WIDGETS_TEXT as TEXT } from '../../consts/portal-widgets.const';
import { usePortalWidgets } from '../../lib/hooks/use-portal-widgets';
import type { WidgetChoiceGroup } from '../../lib/view/portal-widgets.view';
import type { CabinetAppStatus } from '../../model';
import { PortalWidgetsActions } from './PortalWidgetsActions';
import { WidgetChoiceList } from './WidgetChoiceList';

interface PortalWidgetsFormProps {
    portalId: number;
    app: Pick<CabinetAppStatus, 'installed' | 'widgets'>;
    groups: readonly WidgetChoiceGroup[];
}

/** Галочки, что сейчас будет со списком, и кнопки. */
export const PortalWidgetsForm = ({
    portalId,
    app,
    groups,
}: PortalWidgetsFormProps) => {
    const state = usePortalWidgets({
        portalId,
        saved: app.widgets,
        installed: app.installed,
        groups,
    });

    return (
        <div className="flex flex-col gap-3">
            <WidgetChoiceList
                groups={groups}
                picked={state.codes}
                disabled={state.isPending}
                onToggle={state.toggle}
            />
            {state.codes.length === 0 && (
                <p className="text-sm text-muted-foreground">{TEXT.empty}</p>
            )}
            {!app.installed && (
                <p className="text-sm text-warning">{TEXT.notInstalled}</p>
            )}
            {state.changed && (
                <p className="text-sm text-warning">{TEXT.unsaved}</p>
            )}
            <PortalWidgetsActions state={state} groups={groups} />
        </div>
    );
};
