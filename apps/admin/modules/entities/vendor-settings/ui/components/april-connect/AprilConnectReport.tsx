'use client';

import { TONE_TEXT, ToneBadge } from '@workspace/april-ui';
import type { AprilConnectReportView } from '../../../lib/view/april-connect-check.util';
import { APRIL_CONNECT_CHECK_TEXT as TEXT } from '../../../model';
import { AprilConnectProbeLine } from './AprilConnectProbeLine';
import { AprilConnectReadyCheckRow } from './AprilConnectReadyCheckRow';

interface AprilConnectReportProps {
    report: AprilConnectReportView;
}

/** Отчёт проверки: итог, сервер и время, строки health/ready, проверки ready. */
export function AprilConnectReport({ report }: AprilConnectReportProps) {
    return (
        <div className="space-y-3">
            <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                    <ToneBadge tone={report.verdict.tone} variant="soft">
                        {report.verdict.label}
                    </ToneBadge>
                    <span>
                        {TEXT.server}: <span className="font-mono">{report.server}</span>
                    </span>
                </div>
                <p className="text-xs text-muted-foreground">{report.checkedAt}</p>
            </div>
            {report.reason && (
                <p className={TONE_TEXT[report.reasonTone]}>
                    {TEXT.notPolled}: {report.reason}
                </p>
            )}
            {report.health && <AprilConnectProbeLine probe={report.health} />}
            {report.ready && <AprilConnectProbeLine probe={report.ready} />}
            {report.checks.length > 0 && (
                <ul className="space-y-1 border-l pl-3">
                    {report.checks.map((check) => (
                        <AprilConnectReadyCheckRow key={check.name} check={check} />
                    ))}
                </ul>
            )}
        </div>
    );
}
