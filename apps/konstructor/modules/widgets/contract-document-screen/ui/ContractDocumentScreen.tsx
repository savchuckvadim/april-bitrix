'use client';

import { PackageOpen } from 'lucide-react';
import { EmptyState } from '@workspace/april-ui/feedback';
import { Button } from '@workspace/ui/components/button';
import {
    ContractDealFieldsCard,
    ContractRequisitesCard,
    ContractSpecificationCard,
    ContractUnitsSection,
} from '@/modules/features/contract-form';
import { Screen, ScreenHeader, ScreenSplit } from '@/modules/shared';
import { useContractDocumentScreen } from '../hooks/use-contract-document-screen';
import { ContractSingleAside } from './ContractSingleAside';
import { ContractUnitsAside } from './ContractUnitsAside';

/**
 * Договор: поля сделки, реквизиты клиента, спецификация; справа итог со
 * сводкой сборки, а под ним варианты комплекта, поставщик, номер договора и
 * «Сформировать договор». Легаси DocumentContract + Options.
 * Когда варианты комплекта продаются вместе, спецификации переезжают в карточки
 * по вариантам. Один договор на все варианты оставляет номер и кнопку в итоге;
 * отдельные договоры уносят номер и «Сформировать» в карточки, а в итоге стоит
 * «Сформировать все договоры».
 * Выбор вариантов в итоге виден при двух и более незакрытых вариантах: та же
 * настройка сделки, что на экране отчёта о поставке.
 */
export const ContractDocumentScreen = () => {
    const screen = useContractDocumentScreen();

    if (!screen.hasMainRow) {
        return (
            <Screen width="narrow">
                <EmptyState
                    icon={PackageOpen}
                    title="Сборки ещё нет"
                    description="Договор делается по собранному комплекту и ценам."
                    actions={<Button onClick={screen.toCreate}>Начать сборку</Button>}
                />
            </Screen>
        );
    }

    return (
        <Screen>
            <ScreenHeader
                title="Договор"
                description="Поля сделки, реквизиты клиента и спецификация. Документ уходит в таймлайн сделки."
            />
            <ScreenSplit
                aside={
                    screen.layout === 'single' ? (
                        <ContractSingleAside parts={screen.summary} />
                    ) : (
                        <ContractUnitsAside
                            unitsCount={screen.unitsCount}
                            isCommon={screen.layout === 'common'}
                            parts={screen.summary}
                        />
                    )
                }
            >
                <div className="grid gap-4 xl:grid-cols-2">
                    <ContractDealFieldsCard />
                    <ContractRequisitesCard />
                </div>
                {screen.layout === 'single' ? (
                    <ContractSpecificationCard />
                ) : (
                    <ContractUnitsSection isCommon={screen.layout === 'common'} />
                )}
            </ScreenSplit>
        </Screen>
    );
};
