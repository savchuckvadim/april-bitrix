'use client';

import { FC } from 'react';
import { MicroField } from '@workspace/april-ui/fields';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { useUiDensity } from '@/modules/app/lib/hooks/use-ui-density';
import {
    selectClientTypeView,
    selectIsClientTypeMissing,
    selectIsClientTypeRequired,
} from '../lib/client-type-selectors';
import { ClientTypeChip } from './ClientTypeChip';

/**
 * «Тип клиента» в форме отчёта — для узкой раскладки (вкладка карточки CRM,
 * карточка звонка): высокой шапки с чипом там нет, и тип не был виден
 * вовсе — ни какой стоит, ни что он обязателен (владелец, 28.12.2026).
 * В широкой раскладке чип стоит в шапке, второй раз его не выводим.
 *
 * Значение то же, что в шапке и в «Осталось заполнить»: выбор пишется в
 * компанию и открытую сделку сразу.
 */
export const ClientTypeField: FC = () => {
    const { isWideDisplay } = useUiDensity();
    const view = useAppSelector(selectClientTypeView);
    const isRequired = useAppSelector(selectIsClientTypeRequired);
    const isMissing = useAppSelector(selectIsClientTypeMissing);

    if (isWideDisplay || !view.available || !view.options.length) return null;

    return (
        <MicroField
            label="Тип клиента"
            required={isRequired}
            invalid={isMissing}
            className="px-1"
        >
            <ClientTypeChip emptyText="Выберите" />
        </MicroField>
    );
};
