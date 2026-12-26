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

export interface BuildParamsScreenProps {
    /** Шаг экспресс-счёта: в заголовке «К полной сборке» */
    fullBuildLink?: boolean;
}

/** Шаг 1: регион, линейка, вид доступа (легаси GLOBAL). Тот же экран — первый шаг экспресс-счёта. */
export const BuildParamsScreen = ({ fullBuildLink = false }: BuildParamsScreenProps) => {
    const params = useBuildParams();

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
