'use client';

import { FC, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@workspace/ui/components/tooltip';
import { cn } from '@workspace/ui/lib/utils';
import { useEventDeal } from '../hook/useEventDeal';
import { ContractDatesForm } from './ContractDatesForm';
import { ContractDatesView } from './ContractDatesView';
import { useContractWarning } from './hooks/use-contract-warning';

/**
 * Полоса «Договор» над страницами: даты действия, срок в месяцах, правка на
 * месте. Пустые даты пульсируют красным: без них отчёт не уйдёт. Сделка не
 * нашлась — полосы нет.
 */
export const DealMiniHeader: FC = () => {
    const {
        isActive,
        contractStart,
        contractEnd,
        failedProp,
        errors,
        handleChange,
        handleOnFocus,
    } = useEventDeal();
    const warning = useContractWarning(errors);
    const [isEdit, setIsEdit] = useState(false);
    const editButtonRef = useRef<HTMLButtonElement>(null);

    if (!isActive) return null;

    const closeEdit = () => {
        // «Готово» исчезает вместе с полями: фокус с клавиатуры возвращаем
        // на даты, иначе он улетел бы в начало страницы.
        flushSync(() => setIsEdit(false));
        editButtonRef.current?.focus();
    };

    const isAlarming = !contractStart || !contractEnd || warning.hasError;

    return (
        <Tooltip open={warning.isOpen}>
            <TooltipTrigger asChild>
                <div
                    className={cn(
                        // Свой слой: иначе страница ниже срезает пульсацию.
                        'relative z-10 mx-2 mt-2 flex min-h-9 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-border bg-card px-3 py-1 text-sm sm:mx-3 sm:mt-3',
                        isAlarming && 'deal-pulse-red',
                    )}
                >
                    <span className="whitespace-nowrap font-semibold">
                        Договор:
                    </span>
                    {isEdit ? (
                        <ContractDatesForm
                            contractStart={contractStart}
                            contractEnd={contractEnd}
                            errors={errors}
                            failedProp={failedProp}
                            onChange={handleChange}
                            onFocus={handleOnFocus}
                            onDone={closeEdit}
                        />
                    ) : (
                        <ContractDatesView
                            contractStart={contractStart}
                            contractEnd={contractEnd}
                            editButtonRef={editButtonRef}
                            onEdit={() => setIsEdit(true)}
                        />
                    )}
                    {failedProp && (
                        <p role="alert" className="text-destructive">
                            Дата не сохранилась. Выберите её ещё раз.
                        </p>
                    )}
                </div>
            </TooltipTrigger>
            <TooltipContent side="bottom">{warning.text}</TooltipContent>
        </Tooltip>
    );
};
