'use client';

import { AButton } from '@workspace/april-ui';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { CONNECT_ERROR_TEXT } from '../../../consts/connect-errors.const';
import { BOARD_TEXT as TEXT } from '../../../consts/connect.const';

interface BoardErrorProps {
    error: unknown;
    isRetrying: boolean;
    onRetry: () => void;
}

/** Доска не загрузилась: почему и «Загрузить ещё раз». */
export const BoardError = ({ error, isRetrying, onRetry }: BoardErrorProps) => (
    <SectionCard title={TEXT.failed} tone="destructive" accent>
        <p className="text-sm">
            {russianApiErrorText(error, CONNECT_ERROR_TEXT)}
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
