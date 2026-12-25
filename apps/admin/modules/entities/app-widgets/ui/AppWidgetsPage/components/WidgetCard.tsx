'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import { APP_WIDGETS_TEXT as TEXT } from '../../../consts/app-widgets.const';
import { useWidgetForm } from '../../../lib/hooks/use-widget-form';
import type { AppWidget, WidgetCatalog } from '../../../model';
import { PlacesField } from './places/PlacesField';
import { WidgetActions } from './WidgetActions';
import { WidgetHelp } from './WidgetHelp';
import { WidgetNextSteps } from './WidgetNextSteps';
import { WidgetTextField } from './WidgetTextField';

interface WidgetCardProps {
    widget: AppWidget;
    catalog: WidgetCatalog;
}

/** Виджет целиком: название, адрес, места и что сделать после сохранения. */
export const WidgetCard = ({ widget, catalog }: WidgetCardProps) => {
    const form = useWidgetForm(widget);
    const { values, errors, isBusy, change } = form;

    return (
        <SectionCard
            density="compact"
            title={
                <span className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-base leading-tight">
                    {widget.title.value}
                    <code className="font-mono text-xs font-normal text-muted-foreground">
                        {widget.code}
                    </code>
                </span>
            }
            description={widget.description ?? undefined}
            contentClassName="space-y-4"
        >
            <WidgetTextField
                widgetCode={widget.code}
                field="title"
                source={widget.title.source}
                value={values.title}
                error={errors.title}
                disabled={isBusy}
                onChange={title => change({ title })}
            />
            <WidgetTextField
                widgetCode={widget.code}
                field="frontUrl"
                source={widget.frontUrl.source}
                value={values.frontUrl}
                error={errors.frontUrl}
                disabled={isBusy}
                onChange={frontUrl => change({ frontUrl })}
            />
            <PlacesField
                widget={widget}
                catalog={catalog}
                selected={values.places}
                error={errors.places}
                disabled={isBusy}
                onChange={places => change({ places })}
            />
            <WidgetActions widget={widget} catalog={catalog} form={form} />
            <WidgetNextSteps fields={form.savedFields} />
            <WidgetHelp />
            {widget.updatedAt && (
                <p className="text-xs text-muted-foreground">
                    {TEXT.updatedAt(widget.updatedAt, widget.updatedBy)}
                </p>
            )}
        </SectionCard>
    );
};
