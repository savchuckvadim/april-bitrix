'use client';

import { FC } from 'react';
import { FieldErrorHint, HintTooltip } from '@workspace/april-ui';
import { ChipSelect } from '@workspace/april-ui/fields';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import {
    selectClientTypeView,
    selectIsClientTypeMissing,
} from '../lib/client-type-selectors';
import { clientTypeName } from '../lib/client-type-view';
import { saveClientType } from '../model/ClientTypeThunk';

/** Рамка чипа: разные типы у сделки и компании — жёлтая, не выбран обязательный — красная. */
const chipBorder = (
    isConflict: boolean,
    isMissing: boolean,
): string | undefined => {
    if (isConflict) return 'border-warning/50';
    return isMissing ? 'border-destructive/60' : undefined;
};

interface ClientTypeChipProps {
    /** Текст невыбранного чипа; рядом с подписью поля — короткий. */
    emptyText?: string;
}

/**
 * «Тип клиента» компактным чипом: в шапке рядом с ИНН (владелец 26.10.2026),
 * в форме отчёта (ClientTypeField) и в окне «Осталось заполнить».
 *
 * Значение одно на клиента: выбор пишется и в компанию, и в открытую
 * сделку. Разные значения у сделки и компании — чип пустой с подсказкой
 * «выберите верный». Поля нет на портале — чипа нет (§5 доктрины).
 * Обязателен и не выбран — рамка красная.
 */
export const ClientTypeChip: FC<ClientTypeChipProps> = ({
    emptyText = 'Тип клиента',
}) => {
    const dispatch = useAppDispatch();
    const view = useAppSelector(selectClientTypeView);
    const isMissing = useAppSelector(selectIsClientTypeMissing);
    const isSaving = useAppSelector(s => s.clientType.isSaving);
    const error = useAppSelector(s => s.clientType.error);

    if (!view.available || !view.options.length) return null;

    const onChange = (raw: string) => {
        const option = view.options.find(item => item.code === raw);
        if (option) void dispatch(saveClientType(option.code));
    };

    const chip = (
        <ChipSelect
            value={view.conflict ? undefined : (view.current ?? undefined)}
            options={view.options}
            onChange={onChange}
            disabled={isSaving}
            ariaLabel="Тип клиента"
            placeholder={view.conflict ? 'Тип разный — выберите' : emptyText}
            className={chipBorder(view.conflict, isMissing)}
        />
    );

    return (
        <div className="relative">
            {view.conflict ? (
                <HintTooltip
                    title="Тип клиента в сделке и компании разный"
                    lines={[
                        `В сделке — «${clientTypeName(view.options, view.deal)}», ` +
                            `в компании — «${clientTypeName(view.options, view.company)}».`,
                        'Выберите верный — он запишется и в сделку, и в компанию.',
                    ]}
                >
                    <span>{chip}</span>
                </HintTooltip>
            ) : (
                chip
            )}
            <FieldErrorHint error={error} />
        </div>
    );
};
