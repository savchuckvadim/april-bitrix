'use client';

import { GuideLink } from '@/modules/shared/ui/guide';
import {
    APP_WIDGETS_TEXT as TEXT,
    OPEN_PORTALS_LINK,
} from '../../../consts/app-widgets.const';
import { nextSteps } from '../../../lib/view/widget-form.view';
import type { WidgetField } from '../../../model';

interface WidgetNextStepsProps {
    /** Поля, сохранённые с открытия страницы. */
    fields: readonly WidgetField[];
}

/** Что сделать после сохранения; ещё не сохраняли — ничего. */
export const WidgetNextSteps = ({ fields }: WidgetNextStepsProps) => {
    const steps = nextSteps(fields);
    if (steps.length === 0) return null;

    return (
        <div
            role="status"
            className="space-y-1 rounded-md border px-3 py-2 text-sm"
        >
            <p className="font-medium">{TEXT.nextTitle}</p>
            {steps.map(step => (
                <p key={step}>{step}</p>
            ))}
            <GuideLink link={OPEN_PORTALS_LINK} />
        </div>
    );
};
