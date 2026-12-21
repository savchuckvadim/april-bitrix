'use client';

import { FC } from 'react';
import { FilterChips, MicroField } from '@workspace/april-ui/fields';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
// Прямой путь: барель отчёта о презентации тянет UI формы.
import { presentationReportEventKey } from '@/modules/features/AfterPresentation/lib/check-presentation.event-key';
import {
    selectIsSaleSourceMissing,
    selectIsSaleSourceRequired,
    selectIsSaleSourceVisible,
    selectSaleSourceOptions,
    selectSaleSourcePlacement,
} from '../lib/sale-source-selectors';
import { SALE_SOURCE_TEXT as TEXT } from '../lib/sale-source-texts';
import { saleSourceActions } from '../model/SaleSourceSlice';

/**
 * Где блок стоит: строкой пульта, отдельным рядом формы дела (источников
 * много) или сам по себе — окно быстрого итога и «Осталось заполнить».
 */
export type SaleSourceFieldPlace = 'pult' | 'row' | 'standalone';

interface SaleSourceFieldProps {
    place?: SaleSourceFieldPlace;
}

/**
 * Блок «Источник продажи» отчёта о продаже: чипы-галочки по источникам
 * каталога портала, можно несколько. Источник с проведённой презентации
 * клиента отмечен заранее — менеджер снимает и ставит руками. Не продажа,
 * постпродажа, ТМЦ или источников в каталоге нет — блока нет.
 *
 * В форме дела блок рисуется ровно в одном месте: строкой пульта, а если
 * источников больше, чем влезает, — отдельным рядом под пультом.
 */
export const SaleSourceField: FC<SaleSourceFieldProps> = ({
    place = 'standalone',
}) => {
    const dispatch = useAppDispatch();
    const isVisible = useAppSelector(selectIsSaleSourceVisible);
    const options = useAppSelector(selectSaleSourceOptions);
    const isRequired = useAppSelector(selectIsSaleSourceRequired);
    const isMissing = useAppSelector(selectIsSaleSourceMissing);
    const placement = useAppSelector(selectSaleSourcePlacement);
    const eventKey = useAppSelector(presentationReportEventKey);

    if (!isVisible || !options.length) return null;
    if (place !== 'standalone' && place !== placement) return null;

    const onToggle = (code: string) => {
        const option = options.find(item => item.code === code);
        if (!option) return;
        dispatch(
            saleSourceActions.setSource({
                eventKey,
                code,
                checked: !option.checked,
            }),
        );
    };

    const chips = (
        <FilterChips
            ariaLabel={TEXT.title}
            items={options.map(option => ({
                id: option.code,
                label: option.title,
                selected: option.checked,
                hint: option.isPreset ? TEXT.presetHint : undefined,
            }))}
            onToggle={onToggle}
        />
    );

    if (place === 'pult') {
        return (
            <MicroField
                label={TEXT.title}
                required={isRequired}
                invalid={isMissing}
            >
                {chips}
            </MicroField>
        );
    }

    return (
        <div className="flex flex-wrap items-center gap-2 px-1" title={TEXT.hint}>
            <span
                className={
                    isMissing
                        ? 'text-xs font-semibold text-destructive'
                        : 'text-xs font-medium text-muted-foreground'
                }
            >
                {isRequired && <span aria-hidden>• </span>}
                {TEXT.title}
            </span>
            {chips}
        </div>
    );
};
