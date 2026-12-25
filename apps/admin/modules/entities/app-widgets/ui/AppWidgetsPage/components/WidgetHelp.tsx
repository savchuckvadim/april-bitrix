import { GuideLink } from '@/modules/shared/ui/guide';
import {
    APP_WIDGETS_TEXT as TEXT,
    PLACES_DOCS_LINK,
    WIDGET_FIELD_LABEL,
    WIDGET_HELP,
} from '../../../consts/app-widgets.const';

/** «Где взять и как заполнить» — одна подсказка на карточку, свёрнута. */
export const WidgetHelp = () => (
    <details className="text-sm">
        <summary className="cursor-pointer rounded-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {TEXT.howTo}
        </summary>
        <div className="mt-2 space-y-2 text-muted-foreground">
            {WIDGET_HELP.map(({ field, text }) => (
                <p key={field}>
                    <span className="font-medium text-foreground">
                        {WIDGET_FIELD_LABEL[field]}
                    </span>{' '}
                    — {text}
                </p>
            ))}
            <GuideLink link={PLACES_DOCS_LINK} />
        </div>
    </details>
);
