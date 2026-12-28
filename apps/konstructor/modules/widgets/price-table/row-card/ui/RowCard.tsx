'use client';

import { Trash2 } from 'lucide-react';
import { RowErrorMark } from '@/modules/features/build-errors';
import { RowCompositionButton } from '@/modules/features/composition-editor';
import {
    getComplectAttr,
    getComplectIcon,
    getComplectStyleOverride,
} from '@/modules/entities/catalog';
import { rowDocName, type KRow } from '@/modules/entities/row-set';
import { getRowSupplySuffix } from '../../lib/row-display.util';
import { CommercialInputs } from '../../commercial-inputs';
import { RowName } from './RowName';
import { RowRefsLine } from './RowRefsLine';
import { useRowCard } from '../hooks/use-row-card';

interface RowCardProps {
    row: KRow;
    collapsed: boolean;
}

/**
 * Карточка garant-строки: тема комплекта (data-complect), имя с inline-
 * rename, per-row селекты комплект/ОД (договор общий для набора), коммерческие поля, удаление.
 * «Наполнение» — у каждого Гаранта своё, окном (RowCompositionButton); рядом
 * точка-локатор, если в составе ошибка (RowErrorMark).
 */
export const RowCard = ({ row, collapsed }: RowCardProps) => {
    const card = useRowCard(row, collapsed);
    const Icon = getComplectIcon(row.refs.complectCode);

    return (
        <div
            data-complect={getComplectAttr(row.refs.complectCode)}
            style={getComplectStyleOverride(card.complect)}
            className={`rounded-md border border-l-4 border-l-[var(--complect-current)] bg-card p-3 transition-opacity ${
                card.isBlurred ? 'opacity-50' : ''
            }`}
        >
            <div className="flex items-center gap-2">
                <Icon
                    aria-hidden
                    className="h-4 w-4 shrink-0 text-complect-current"
                />
                <RowName
                    displayName={rowDocName(row)}
                    suffix={getRowSupplySuffix(row, card.catalog)}
                    isCustom={Boolean(row.names.alternativeName)}
                    canEdit={!card.isBlurred}
                    onRename={card.rename}
                />
                {row.role !== 'comparison' ? (
                    <span className="ml-1 shrink-0 rounded bg-complect-current px-1.5 py-0.5 text-[10px] text-complect-current-foreground">
                        {row.role === 'main' ? 'главный' : 'доп.'}
                    </span>
                ) : null}
                <div className="ml-auto flex shrink-0 items-center gap-1">
                    {row.composition && !card.isBlurred ? (
                        <>
                            <RowErrorMark rowKey={row.key} />
                            <RowCompositionButton row={row} />
                        </>
                    ) : null}
                    {card.canDelete ? (
                        <button
                            type="button"
                            onClick={card.remove}
                            aria-label="Удалить строку"
                            className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                    ) : null}
                </div>
            </div>

            <div className="mt-1">
                <RowRefsLine
                    row={row}
                    catalog={card.catalog}
                    allComplects={card.allComplects}
                    availableSupplies={card.availableSupplies}
                    complectLocked={card.complectLocked}
                    contractHint={card.contractHint}
                    canEdit={card.canEditRefs}
                    onChange={card.changeRefs}
                />
            </div>

            <div className="mt-2">
                <CommercialInputs
                    price={row.price}
                    contract={card.contract}
                    disabled={card.commercialDisabled}
                    onCommit={card.commitCommercial}
                    onToggleDiscountMode={card.toggleDiscountMode}
                />
            </div>
        </div>
    );
};
