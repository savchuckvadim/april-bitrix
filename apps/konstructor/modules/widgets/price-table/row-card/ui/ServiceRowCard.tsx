'use client';

import { Trash2 } from 'lucide-react';
import { MicroSelect } from '@workspace/april-ui/fields';
import { academyPackageLabel } from '@/modules/entities/catalog';
import { LtPacketEditButton, RowCompositionButton } from '@/modules/features/composition-editor';
import { rowDocName, type KRow } from '@/modules/entities/row-set';
import { getServiceRefsLabel } from '../../lib/row-display.util';
import { CommercialInputs } from '../../commercial-inputs';
import { RowName } from './RowName';
import { useRowCard } from '../hooks/use-row-card';
import { useServiceRow } from '../hooks/use-service-row';

/** Radix Select не принимает пустое значение — «без выбора» кодируем сентинелом. */
const NONE_OPTION = '__none__';

const PRODUCT_TYPE_LABEL: Record<string, string> = {
    lt: 'Legal Tech',
    lt_other: 'LT доп.',
    consalting: 'Консалтинг',
    star: 'СТАР',
    academy: 'Академия',
};

interface ServiceRowCardProps {
    row: KRow;
    collapsed: boolean;
}

/**
 * Сервисная строка (выводится из наполнения garant-строк). Функциональный
 * паритет с легаси-карточкой: сменить консалтинг/академию или убрать СТАР
 * можно прямо здесь (значение одно на набор: читается из объединённого
 * наполнения, пишется в ведущую строку, у остальных сбрасывается — sync
 * пересоберёт); LT-пакет производен от веса, меняется в наполнении строки,
 * где лежит платный LT; пакет LT-other — своё имя и удаление пишутся в
 * наполнение строки-владельца.
 */
export const ServiceRowCard = ({ row, collapsed }: ServiceRowCardProps) => {
    const card = useRowCard(row, collapsed);
    const service = useServiceRow(row);
    const selectsDisabled = !service.canChangeService || card.isBlurred;

    return (
        <div
            className={`rounded-md border bg-card p-3 transition-opacity ${
                card.isBlurred ? 'opacity-50' : ''
            }`}
        >
            <div className="flex items-center gap-2">
                <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                    {PRODUCT_TYPE_LABEL[row.productType] ?? row.productType}
                </span>
                <RowName
                    displayName={rowDocName(row)}
                    isCustom={Boolean(row.names.alternativeName)}
                    canEdit={!card.isBlurred}
                    onRename={row.productType === 'lt_other' ? service.renameLtOther : card.rename}
                />
                {row.isFree ? (
                    <span className="shrink-0 text-xs text-success">
                        бесплатно
                    </span>
                ) : null}
                <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                    {getServiceRefsLabel(row, card.catalog)}
                </span>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                {row.productType === 'consalting' ? (
                    <MicroSelect
                        ariaLabel="Консалтинг"
                        value={service.currentConsalting ?? NONE_OPTION}
                        disabled={selectsDisabled}
                        options={[
                            { value: NONE_OPTION, label: service.consaltingChoice.baseLabel },
                            ...service.consaltingChoice.options.map(option => ({
                                value: option.code,
                                label: option.name,
                            })),
                        ]}
                        onChange={value =>
                            service.setConsalting(value === NONE_OPTION ? null : value)
                        }
                    />
                ) : null}

                {row.productType === 'academy' ? (
                    <MicroSelect
                        ariaLabel="Пакет академии"
                        value={service.currentAcademy ?? NONE_OPTION}
                        disabled={selectsDisabled}
                        options={[
                            { value: NONE_OPTION, label: 'Без академии' },
                            ...service.academyOptions.map(pkg => ({
                                value: pkg.code,
                                label: academyPackageLabel(pkg),
                            })),
                        ]}
                        onChange={value =>
                            service.setAcademy(value === NONE_OPTION ? null : value)
                        }
                    />
                ) : null}

                {service.ltPacket ? (
                    <span title="Состав пакета меняется в наполнении строки">
                        вес {service.ltPacket.weight}:{' '}
                        {service.ltPacket.services.map(item => item.name).join(', ')}
                    </span>
                ) : null}

                {service.ltOwner && service.ltPacket && !card.isBlurred ? (
                    // доп. пакет — окно только с ним; платный пакет комплекта — наполнение строки
                    row.productType === 'lt_other' && row.refs.packetId ? (
                        <LtPacketEditButton row={service.ltOwner} packetId={row.refs.packetId} />
                    ) : (
                        <RowCompositionButton row={service.ltOwner} />
                    )
                ) : null}

                {row.productType === 'lt_other' && service.ltPacket ? (
                    <>
                        <button
                            type="button"
                            onClick={service.removeLtOther}
                            disabled={card.isBlurred}
                            className="flex items-center gap-1 rounded border px-1.5 py-0.5 hover:bg-destructive/10 hover:text-destructive"
                        >
                            <Trash2 className="h-3 w-3" /> убрать пакет
                        </button>
                    </>
                ) : null}

                {row.productType === 'star' && service.canChangeService ? (
                    <button
                        type="button"
                        onClick={service.removeStar}
                        disabled={card.isBlurred}
                        className="flex items-center gap-1 rounded border px-1.5 py-0.5 hover:bg-destructive/10 hover:text-destructive"
                    >
                        <Trash2 className="h-3 w-3" /> убрать СТАР
                    </button>
                ) : null}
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
