'use client';

import { Files, Plus, RefreshCcw } from 'lucide-react';
import { ActionTile } from '@workspace/april-ui/actions';
import { ToneBadge } from '@workspace/april-ui/badges';
import { Button } from '@workspace/ui/components/button';
import {
    ComplectVariantActions,
    ComplectVariantCreateForm,
    VariantConfirmDialog,
} from '@/modules/features/complect-variant-select';
import { CurrentPeriodDialog } from '@/modules/features/service-period';
import { Screen, ScreenHeader } from '@/modules/shared';
import { useVariantPicker } from '../hooks/use-variant-picker';
import { VariantTileLoading } from './VariantTileLoading';

/**
 * Варианты КП сделки: с каким работать, начать новый, скопировать текущую сборку;
 * под плиткой — закрыть, отклонить, вернуть, удалить.
 */
export const VariantPicker = () => {
    const picker = useVariantPicker();

    return (
        <Screen>
            <ScreenHeader
                title="Варианты КП"
                description={picker.description}
                actions={
                    <>
                        {picker.hasUnboundBuild ? (
                            <Button
                                variant="outline"
                                title="Сборка не привязана ни к одному варианту: правки сохранятся только в сделке"
                                onClick={picker.continueCurrent}
                            >
                                Продолжить без варианта
                            </Button>
                        ) : null}
                        <Button
                            onClick={picker.newVariant.request}
                            disabled={picker.isBusy || !picker.newVariant.isReady}
                        >
                            <Plus aria-hidden />
                            Новый вариант
                        </Button>
                    </>
                }
            />
            <VariantConfirmDialog {...picker.newVariant.dialog} />
            <VariantConfirmDialog {...picker.openDialog} />
            <CurrentPeriodDialog dialog={picker.periodDialog} />
            {picker.error ? (
                <p className="text-sm text-destructive">{picker.error}</p>
            ) : null}
            {picker.reload ? (
                <Button variant="outline" className="self-start" onClick={picker.reload}>
                    <RefreshCcw aria-hidden />
                    Загрузить ещё раз
                </Button>
            ) : null}
            {picker.canCopy ? <ComplectVariantCreateForm variants={picker.variants} /> : null}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {picker.items.map(item =>
                    // названия и стадии идут из Битрикса и приходят позже самих вариантов
                    picker.areDetailsLoading ? (
                        <VariantTileLoading key={item.key} selected={item.isOpen} />
                    ) : (
                        <div key={item.key} className="flex flex-col gap-1">
                            <ActionTile
                                icon={Files}
                                title={item.title}
                                description={item.note}
                                selected={item.isOpen}
                                disabled={picker.isBusy}
                                badge={
                                    <ToneBadge tone={item.stageTone} variant="soft">
                                        {item.stageTitle}
                                    </ToneBadge>
                                }
                                onClick={() => picker.open(item.record)}
                            />
                            <ComplectVariantActions record={item.record} variants={picker.variants} />
                        </div>
                    ),
                )}
            </div>
        </Screen>
    );
};
