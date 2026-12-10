import React, { FC } from 'react';
import { KPI } from '../../model/types/report/report-type';
import { colorOfAction } from '../../lib/colors';
import { summaryChartKpis } from '../../lib/chart-series.util';
import { useReport } from '../../model/useReport';
import {
    defaultIndicatorLabeler,
    eventLabelKey,
    type IndicatorLabeler,
} from '@/modules/shared/lib/indicator-labels';

interface ReportInfoProps {
    /** Выводимые названия показателей; по умолчанию — исходные без лишних пробелов. */
    labelOf?: IndicatorLabeler;
}

const ReportInfo: FC<ReportInfoProps> = ({
    labelOf = defaultIndicatorLabeler,
}) => {
    const report = useReport();
    // Легенда к сводному графику: подколонок в нём нет — и здесь тоже.
    const totalKPI = summaryChartKpis(report.totalKPI);
    const mediumKPI = summaryChartKpis(report.mediumKPI);

    return (
        <div className="flex flex-row w-full justify-center">
            <div className="flex flex-row w-3/4 justify-between flex-wrap">
                {/* <p className='text-bold'>Итого</p> */}
                <div className="space-y-2">
                    {totalKPI.map((action, i) => (
                        <ReportInfoItem
                            key={i}
                            action={action}
                            i={i}
                            labelOf={labelOf}
                        />
                    ))}
                </div>
                {/* <div className='w-1 h-full bg-gray-200'></div> */}
                {/* <p className='text-bold mt-2'>В среднем</p> */}
                <div className="space-y-2">
                    {mediumKPI.map((action, i) => (
                        <ReportInfoItem
                            key={i}
                            action={action}
                            i={i}
                            labelOf={labelOf}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

/** Строка легенды: цвет — по коду показателя (как у чартов), не по месту в списке. */
const ReportInfoItem: FC<{
    action: KPI;
    i: number;
    labelOf: IndicatorLabeler;
}> = ({ action, i, labelOf }) => {
    return (
        <div key={i} className="flex items-center text-sm text-foreground">
            <div
                className="w-[30px] h-[11px] mr-3 inline-block"
                style={{ backgroundColor: colorOfAction(action.action.innerCode) }}
            />
            <p>
                –{' '}
                {labelOf(
                    eventLabelKey(action.action.innerCode),
                    action.action.name ?? '',
                )}{' '}
                {action.count}
            </p>
        </div>
    );
};

export default ReportInfo;
