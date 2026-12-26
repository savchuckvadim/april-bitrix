'use client';

import { SummaryFacts } from '@/modules/features/build-summary';
import { FlowSummary } from '@/modules/features/flow-summary';
import { Screen, ScreenHeader, ScreenSplit } from '@/modules/shared';
// прямым путём: ссылка нужна только шагам экспресс-счёта, в баррель (и стартовый чанк) она не идёт
import { FullBuildLink } from '@/modules/shared/ui/Screen/FullBuildLink';
import { useBuildParams } from '../hooks/use-build-params';
import {
    COMPLECT_TYPE_OPTIONS,
    SUPPLY_KIND_OPTIONS,
} from '../lib/build-params-options';
import { ParamTiles } from './ParamTiles';
import { RegionField } from './RegionField';
import { ToInvoiceButton } from './ToInvoiceButton';

export interface BuildParamsScreenProps {
    /** Шаг экспресс-счёта: в заголовке «К полной сборке» */
    fullBuildLink?: boolean;
    /** Полный поток, экспресс-счёт можно начать: под «Далее» — «Сразу к счёту» */
    onToInvoice?: () => void;
}

/** Шаг 1: регион, линейка, вид доступа (легаси GLOBAL). Тот же экран — первый шаг экспресс-счёта. */
export const BuildParamsScreen = ({ fullBuildLink = false, onToInvoice }: BuildParamsScreenProps) => {
    const params = useBuildParams({ onToInvoice });

    return (
        <Screen>
            <ScreenHeader
                title="Основные параметры"
                description="От них зависят доступные комплекты, поставки и цены."
                actions={fullBuildLink ? <FullBuildLink onClick={params.toFullBuild} /> : null}
            />
            <ScreenSplit
                aside={
                    <FlowSummary
                        title="Параметры"
                        onNext={params.apply}
                        nextDisabled={!params.canApply}
                        afterNext={
                            params.toInvoice ? (
                                <ToInvoiceButton onClick={params.toInvoice} disabled={!params.canApply} />
                            ) : null
                        }
                        hint={
                            params.isUnavailable
                                ? 'Для этой линейки нет поставок выбранного вида доступа.'
                                : !params.draft.regionCode
                                  ? 'Выберите регион — от него зависят цены.'
                                  : null
                        }
                    >
                        <SummaryFacts facts={params.facts} />
                    </FlowSummary>
                }
            >
                <RegionField
                    value={params.draft.regionCode}
                    onChange={params.setRegion}
                />
                <ParamTiles
                    title="Линейка"
                    options={COMPLECT_TYPE_OPTIONS}
                    value={params.draft.complectType}
                    onChange={params.setComplectType}
                />
                <ParamTiles
                    title="Вид доступа"
                    options={SUPPLY_KIND_OPTIONS}
                    value={params.draft.supplyKind}
                    onChange={params.setSupplyKind}
                />
            </ScreenSplit>
        </Screen>
    );
};
