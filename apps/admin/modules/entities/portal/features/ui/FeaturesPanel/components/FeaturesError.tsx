import { AButton } from '@workspace/april-ui';
import { russianApiErrorText } from '@/modules/entities/pbx/lib/api-error-text';
import { FEATURES_ERROR_TEXT } from '../../../consts/features-errors.const';
import { FEATURES_TEXT as TEXT } from '../../../consts/features.const';

interface FeaturesErrorProps {
    error: unknown;
    isRetrying: boolean;
    onRetry: () => void;
}

/** Возможности не загрузились: почему, что сделать и «Повторить». */
export const FeaturesError = ({
    error,
    isRetrying,
    onRetry,
}: FeaturesErrorProps) => (
    <div role="alert" className="flex flex-col gap-2">
        <p className="text-sm font-medium text-destructive">{TEXT.failed}</p>
        <p className="text-sm">
            {russianApiErrorText(error, FEATURES_ERROR_TEXT)}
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
