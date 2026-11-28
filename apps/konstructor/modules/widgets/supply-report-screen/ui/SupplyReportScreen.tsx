'use client';

import { ArrowLeft, PackageOpen } from 'lucide-react';
import { EmptyState } from '@workspace/april-ui/feedback';
import { Button } from '@workspace/ui/components/button';
import { SUPPLY_REPORT_DEAL_FIELDS, SUPPLY_REPORT_DEAL_FIELD_LAYOUT } from '@/modules/entities/contract-document';
import {
    ContractDealFieldsCard,
    ContractRequisitesCard,
    ContractSpecificationCard,
} from '@/modules/features/contract-form';
import { SupplyContactsCard, SupplyReportFieldsCard } from '@/modules/features/supply-report-form';
import { Screen, ScreenHeader, ScreenSplit } from '@/modules/shared';
import { useSupplyReportScreen } from '../hooks/use-supply-report-screen';
import { SUPPLY_REPORT_ANCHOR } from '../lib/supply-report-anchor.util';
import { SupplyReportAside } from './SupplyReportAside';

/**
 * Отчёт о поставке: поля сделки и поставки, реквизиты, форма для отдела
 * сервиса, контакты, спецификация; справа — сборка, а под ней выбор вариантов,
 * поставщик и «Сформировать» (+ процесс поставки RPA). Легаси
 * DocumentSupplyReport. Выбор вариантов показывается, когда незакрытых
 * вариантов два и больше, и определяет, какие варианты идут в отчёт и заявку:
 * та же настройка сделки, что на экране договора.
 */
export const SupplyReportScreen = () => {
    const screen = useSupplyReportScreen();

    if (!screen.hasMainRow) {
        return (
            <Screen width="narrow">
                <EmptyState
                    icon={PackageOpen}
                    title="Сборки ещё нет"
                    description="Отчёт о поставке делается по собранному комплекту и ценам."
                    actions={<Button onClick={screen.toCreate}>Начать сборку</Button>}
                />
            </Screen>
        );
    }

    return (
        <Screen>
            <ScreenHeader
                title="Отчёт о поставке"
                description="Передача клиента в отдел сервиса: даты, ответственные, договор и счёт, заявка RPA."
                actions={
                    <Button variant="ghost" onClick={screen.toHub}>
                        <ArrowLeft aria-hidden />
                        К документам
                    </Button>
                }
            />
            <ScreenSplit aside={<SupplyReportAside />}>
                <div className="grid gap-4 xl:grid-cols-2">
                    <div id={SUPPLY_REPORT_ANCHOR.deal} className="grid scroll-mt-20">
                        <ContractDealFieldsCard
                            fields={SUPPLY_REPORT_DEAL_FIELDS}
                            layout={SUPPLY_REPORT_DEAL_FIELD_LAYOUT}
                            title="Сделка и поставка"
                        />
                    </div>
                    <div className="flex flex-col gap-4">
                        <div id={SUPPLY_REPORT_ANCHOR.requisites} className="grid scroll-mt-20">
                            <ContractRequisitesCard />
                        </div>
                        <div id={SUPPLY_REPORT_ANCHOR.contacts} className="grid scroll-mt-20">
                            <SupplyContactsCard />
                        </div>
                    </div>
                </div>
                <div id={SUPPLY_REPORT_ANCHOR.supply} className="grid scroll-mt-20">
                    <SupplyReportFieldsCard />
                </div>
                <ContractSpecificationCard />
            </ScreenSplit>
        </Screen>
    );
};
