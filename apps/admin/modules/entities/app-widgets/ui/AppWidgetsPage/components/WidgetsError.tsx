'use client';

import { AButton } from '@workspace/april-ui';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { APP_WIDGETS_ERROR_TEXT } from '../../../consts/app-widgets-errors.const';
import { APP_WIDGETS_TEXT as TEXT } from '../../../consts/app-widgets.const';

interface WidgetsErrorProps {
    error: unknown;
    isRetrying: boolean;
    onRetry: () => void;
}

/** Виджеты не загрузились: почему и «Загрузить ещё раз». */
export const WidgetsError = ({
    error,
    isRetrying,
    onRetry,
}: WidgetsErrorProps) => (
    <SectionCard title={TEXT.failed} tone="destructive" accent>
        <p className="text-sm">
            {russianApiErrorText(error, APP_WIDGETS_ERROR_TEXT)}
        </p>
        <div className="w-56">
            <AButton
                title={isRetrying ? TEXT.loading : TEXT.retry}
                size="small"
                color="grey"
                isActive={!isRetrying}
                clickHendler={onRetry}
            />
        </div>
    </SectionCard>
);
