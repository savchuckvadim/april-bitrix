'use client';

import type { WidgetGroupView } from '../../../lib/view/widget-catalog.view';
import type { WidgetCatalog } from '../../../model';
import { WidgetCard } from './WidgetCard';

interface WidgetGroupSectionProps {
    group: WidgetGroupView;
    catalog: WidgetCatalog;
}

/** Виджеты одного отдела сеткой карточек. */
export const WidgetGroupSection = ({
    group,
    catalog,
}: WidgetGroupSectionProps) => (
    <section className="space-y-3">
        <h2 className="text-lg font-semibold">{group.title}</h2>
        <div className="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {group.widgets.map(widget => (
                <WidgetCard
                    key={widget.code}
                    widget={widget}
                    catalog={catalog}
                />
            ))}
        </div>
    </section>
);
