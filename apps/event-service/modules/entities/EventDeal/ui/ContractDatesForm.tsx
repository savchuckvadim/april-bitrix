import type { FC } from 'react';
import { Check } from 'lucide-react';
import { IconAction } from '@workspace/april-ui/actions';
import type { EventErrors } from '@/modules/processes/event/lib/event-errors';
import { EV_DEAL_PROP } from '../type/event-deal-type';
import {
    ContractDateField,
    type ContractDateFieldProps,
} from './ContractDateField';
import { ContractMonths } from './ContractMonths';

interface ContractDatesFormProps
    extends Pick<ContractDateFieldProps, 'onChange' | 'onFocus'> {
    contractStart: string;
    contractEnd: string;
    errors: EventErrors;
    failedProp: EV_DEAL_PROP | null;
    onDone: () => void;
}

/**
 * Правка дат договора. Дата сохраняется сразу, «Готово» только закрывает поля.
 * Общей обёртки у полей нет: в узком окне они переносятся вместе с полосой.
 */
export const ContractDatesForm: FC<ContractDatesFormProps> = ({
    contractStart,
    contractEnd,
    errors,
    failedProp,
    onChange,
    onFocus,
    onDone,
}) => {
    // Начинаем с той даты, которой не хватает.
    const isOnlyEndMissing = Boolean(contractStart) && !contractEnd;

    return (
        <>
            <ContractDateField
                prop={EV_DEAL_PROP.CONTRACT_START}
                label="с"
                value={contractStart}
                error={errors[EV_DEAL_PROP.CONTRACT_START]}
                isFailed={failedProp === EV_DEAL_PROP.CONTRACT_START}
                autoFocus={!isOnlyEndMissing}
                onChange={onChange}
                onFocus={onFocus}
            />
            <ContractDateField
                prop={EV_DEAL_PROP.CONTRACT_END}
                label="по"
                value={contractEnd}
                error={errors[EV_DEAL_PROP.CONTRACT_END]}
                isFailed={failedProp === EV_DEAL_PROP.CONTRACT_END}
                autoFocus={isOnlyEndMissing}
                onChange={onChange}
                onFocus={onFocus}
            />
            <ContractMonths
                contractStart={contractStart}
                contractEnd={contractEnd}
            />
            <IconAction
                icon={Check}
                label="Готово"
                variant="outline"
                size="md"
                className="border-success text-success"
                onClick={onDone}
            />
        </>
    );
};
