import { FC, useEffect, useId, useRef, useState } from 'react';
import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import type { EV_DEAL_PROP } from '../type/event-deal-type';
import { isYearIncomplete } from './lib/contract-date';

export interface ContractDateFieldProps {
    prop: EV_DEAL_PROP;
    /** «с» или «по»: чтец прочтёт «Договор действует с». */
    label: string;
    value: string;
    error: string;
    /** Сделка не приняла дату. */
    isFailed: boolean;
    autoFocus: boolean;
    onChange: (prop: EV_DEAL_PROP, value: string) => void;
    onFocus: (prop: EV_DEAL_PROP, error: string) => void;
}

export const ContractDateField: FC<ContractDateFieldProps> = ({
    prop,
    label,
    value,
    error,
    isFailed,
    autoFocus,
    onChange,
    onFocus,
}) => {
    const id = useId();
    // Дальше значение ведёт сам браузер: смена defaultValue на ходу стирала
    // бы дату, которую ещё набирают.
    const [initialValue] = useState(value);
    const inputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        // Возвращаем дату из сделки: повторный выбор той же самой браузер
        // иначе не считает изменением, и сохранить её было бы нельзя.
        if (isFailed && inputRef.current) inputRef.current.value = value;
    }, [isFailed, value]);

    return (
        <div className="flex items-center gap-1.5">
            <Label htmlFor={id} className="font-normal text-muted-foreground">
                <span className="sr-only">Договор действует </span>
                {label}
            </Label>
            <Input
                ref={inputRef}
                id={id}
                type="date"
                // Без предела браузер ждёт в годе шесть цифр.
                max="9999-12-31"
                defaultValue={initialValue}
                autoFocus={autoFocus}
                aria-invalid={isFailed || Boolean(error)}
                className="h-8 w-36 px-2 text-sm"
                onFocus={() => onFocus(prop, error)}
                onChange={({ target }) => {
                    if (!isYearIncomplete(target.value)) {
                        onChange(prop, target.value);
                    }
                }}
            />
        </div>
    );
};
