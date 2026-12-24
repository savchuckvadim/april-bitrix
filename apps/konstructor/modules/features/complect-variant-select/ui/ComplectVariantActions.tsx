'use client';

import { Button } from '@workspace/ui/components/button';
import { COMPLECT_VARIANT_STAGE, type ComplectVariantRecordDto } from '@/modules/entities/complect-variant';
import type { ComplectVariantsState } from '../hooks/use-complect-variants';
import { ComplectVariantDeleteAction } from './ComplectVariantDeleteAction';

export interface ComplectVariantActionsProps {
    record: ComplectVariantRecordDto;
    variants: ComplectVariantsState;
}

/**
 * Действия варианта под его плиткой. «Закрыть» есть у открытого варианта (открытый
 * удалить нельзя). «Отклонить» выводит вариант из документов, «Вернуть» ставит
 * отклонённому «Черновик», «Удалить» убирает насовсем с подтверждением.
 */
export const ComplectVariantActions = ({ record, variants }: ComplectVariantActionsProps) => {
    const { variantSmartId } = record;
    if (variantSmartId === null) return null;

    return (
        <div className="flex flex-wrap items-center gap-1">
            {variantSmartId === variants.openVariantSmartId ? (
                <Button
                    size="sm"
                    variant="ghost"
                    title="Закрыть вариант: дальше правки идут только в саму сделку"
                    disabled={variants.isBusy}
                    onClick={() => void variants.close()}
                >
                    Закрыть
                </Button>
            ) : null}
            {variants.canReject(variantSmartId) ? (
                <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    title="Вариант выйдет из КП, договора и поставки"
                    disabled={variants.isBusy}
                    onClick={() => void variants.setStage(variantSmartId, COMPLECT_VARIANT_STAGE.rejected)}
                >
                    Отклонить
                </Button>
            ) : null}
            {variants.canRestore(variantSmartId) ? (
                <Button
                    size="sm"
                    variant="ghost"
                    title="Вернуть вариант в работу: стадия «Черновик»"
                    disabled={variants.isBusy}
                    onClick={() => void variants.setStage(variantSmartId, COMPLECT_VARIANT_STAGE.draft)}
                >
                    Вернуть
                </Button>
            ) : null}
            <ComplectVariantDeleteAction record={record} variants={variants} />
        </div>
    );
};
