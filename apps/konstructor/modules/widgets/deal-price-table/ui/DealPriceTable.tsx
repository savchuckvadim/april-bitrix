'use client';

import { ComplectVariantPanel } from '@/modules/features/complect-variant-select';
import { DealSendButton, DealSendStatus } from '@/modules/features/deal-send';
import { SaveToLibraryButton } from '@/modules/features/save-to-library';
import { ServicePeriodSwitch } from '@/modules/features/service-period';
import { PriceTableWidget } from '@/modules/widgets/price-table';
import { useDealPriceTable } from '../hooks/use-deal-price-table';
import { ProviderField } from './ProviderField';
import { SnapshotWarnings } from './SnapshotWarnings';

/**
 * Шаг «Цены» во фрейме сделки: общая таблица плюс всё, что связано со сделкой —
 * вспоминание слепка, варианты КП, поставщик и «Сохранить сделку» в блоке
 * «Текущий комплект» (поля, товары и слепок предложения — одним действием, без
 * ухода с шага). В «Итоге» со сделкой «Далее: Документ» сама сохраняет сделку и
 * переходит к документам, если сохранение удалось; без сделки вместо «Далее»
 * стоит «Создать сделку».
 */
export const DealPriceTable = () => {
    const table = useDealPriceTable();

    return (
        <PriceTableWidget
            isPreparing={table.isRestoring}
            notice={<SnapshotWarnings warnings={table.snapshotWarnings} />}
            beforeSets={<ComplectVariantPanel />}
            header={{
                lead: <ServicePeriodSwitch />,
                fields: <ProviderField />,
                actions: (
                    <>
                        <SaveToLibraryButton />
                        <DealSendButton />
                    </>
                ),
            }}
            summary={{
                showNext: table.summary.showNext,
                onNext: table.summary.onNext,
                nextBusyLabel: table.summary.nextBusyLabel,
                actions: table.summary.showDealSend ? (
                    <DealSendButton navigateAfter size="default" className="w-full" />
                ) : table.summary.nextSavesDeal ? (
                    <DealSendStatus />
                ) : null,
            }}
        />
    );
};
