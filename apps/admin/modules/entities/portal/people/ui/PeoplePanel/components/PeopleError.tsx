import { AButton } from '@workspace/april-ui';
import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { PEOPLE_ERROR_TEXT } from '../../../consts/people-errors.const';
import { PEOPLE_TEXT as TEXT } from '../../../consts/people.const';

interface PeopleErrorProps {
    error: unknown;
    isRetrying: boolean;
    onRetry: () => void;
}

/** Люди не загрузились: почему и «Загрузить ещё раз». */
export const PeopleError = ({
    error,
    isRetrying,
    onRetry,
}: PeopleErrorProps) => (
    <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-destructive">{TEXT.failed}</p>
        <p className="text-sm">
            {russianApiErrorText(error, PEOPLE_ERROR_TEXT)}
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
    </div>
);
