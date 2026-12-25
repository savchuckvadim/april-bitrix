'use client';

import { useState } from 'react';
import { AButton } from '@workspace/april-ui';
import { ConfirmDialog } from '@/modules/shared/ui/confirm-dialog';
import { APP_WIDGETS_TEXT as TEXT } from '../../../consts/app-widgets.const';
import type { WidgetFormState } from '../../../lib/hooks/use-widget-form';
import { placeOption, placeTitle } from '../../../lib/view/places.view';
import { resetQuestion } from '../../../lib/view/widget-form.view';
import type { AppWidget, WidgetCatalog } from '../../../model';

interface WidgetActionsProps {
    widget: AppWidget;
    catalog: WidgetCatalog;
    form: WidgetFormState;
}

/** «Сохранить», «Вернуть по умолчанию» и отказ сервера, если он был. */
export const WidgetActions = ({
    widget,
    catalog,
    form,
}: WidgetActionsProps) => {
    const [confirming, setConfirming] = useState(false);
    const { isBusy, canSave, canReset, error, submit, reset } = form;

    return (
        <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
                <div>
                    <AButton
                        title={isBusy ? TEXT.saving : TEXT.save}
                        size="small"
                        isActive={canSave && !isBusy}
                        clickHendler={submit}
                    />
                </div>
                {canReset && (
                    <div>
                        <AButton
                            title={TEXT.reset}
                            size="small"
                            color="grey"
                            isActive={!isBusy}
                            clickHendler={() => setConfirming(true)}
                        />
                    </div>
                )}
            </div>
            {error && (
                <p role="alert" className="text-sm text-destructive">
                    {error}
                </p>
            )}
            <ConfirmDialog
                open={confirming}
                onOpenChange={setConfirming}
                title={`${TEXT.reset}?`}
                description={resetQuestion(widget, code =>
                    placeTitle(placeOption(catalog, code)),
                )}
                confirmLabel={TEXT.reset}
                onConfirm={reset}
            />
        </div>
    );
};
