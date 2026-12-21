import { kpiSheetDayProblems } from '../../../lib/kpi-sheet-view';
import { KPI_SHEET_DAY_KIND, type KpiSheetDay } from '../../../model';

/**
 * Под сеткой дней — почему дни не записаны: одна строка на причину с
 * перечнем дней (ошибки — красным, дни в другой таблице — жёлтым).
 */
export const KpiSheetDayProblems = ({
    days,
}: {
    days: readonly KpiSheetDay[];
}) => {
    const problems = kpiSheetDayProblems(days);
    if (problems.length === 0) return null;
    return (
        <ul className="space-y-1 text-xs">
            {problems.map(problem => (
                <li
                    key={`${problem.kind}:${problem.text}`}
                    className={
                        problem.kind === KPI_SHEET_DAY_KIND.error
                            ? 'text-destructive'
                            : 'text-warning'
                    }
                >
                    <b>{problem.days}</b> — {problem.text}
                </li>
            ))}
        </ul>
    );
};
