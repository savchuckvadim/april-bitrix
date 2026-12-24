'use client';

import { cn } from '@workspace/ui/lib/utils';
import { DealSendButton } from '@/modules/features/deal-send';
import { COMPLECT_ACTION_CLASS } from '@/modules/features/flow-summary';
import { SaveToLibraryButton } from '@/modules/features/save-to-library';
import { ServicePeriodSwitch } from '@/modules/features/service-period';
import { PriceTableWidget } from '@/modules/widgets/price-table';
import { useDealPriceTable } from '../hooks/use-deal-price-table';
import { SnapshotWarnings } from './SnapshotWarnings';

/**
 * Шаг «Цены» во фрейме сделки: общая таблица плюс всё, что связано со сделкой —
 * вспоминание слепка и кнопки сделки в «Итоге». Поставщик выбирается в шапке
 * приложения, варианты — на странице «Варианты». Со сделкой «Далее: Документ»
 * сразу ведёт к документам и, если сборка менялась, сохраняет сделку в фоне (сбой
 * висит объявлением на экранах документов); «Сохранить сделку» рядом сохраняет
 * без ухода с шага. Без сделки вместо «Далее» стоит «Создать сделку».
 */
export const DealPriceTable = () => {
    const table = useDealPriceTable();

    return (
        <PriceTableWidget
            isPreparing={table.isRestoring}
            notice={
                <>
                    <SnapshotWarnings warnings={table.snapshotWarnings} />
                    <ServicePeriodSwitch />
                </>
            }
            summary={{
                showNext: table.summary.showNext,
                onNext: table.summary.onNext,
                actions: (
                    <>
                        <div className="flex flex-wrap items-start gap-2">
                            <SaveToLibraryButton />
                            {table.summary.nextSavesDeal ? <DealSendButton variant="outline" /> : null}
                        </div>
                        {table.summary.showDealSend ? (
                            <DealSendButton
                                navigateAfter
                                size="default"
                                className={cn('w-full', COMPLECT_ACTION_CLASS)}
                            />
                        ) : null}
                    </>
                ),
            }}
        />
    );
};
