import { ToneBadge } from '@workspace/april-ui/badges';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { MAIL_STATUS_TEXT as TEXT } from '../consts/mail-settings.const';
import { mailStateBadge, mailStatusRows } from '../lib/view/mail-status.view';
import type { MailSettingsStatus } from '../model';

/** Что действует сейчас, замечания и кто менял. */
export const MailStatusCard = ({ status }: { status: MailSettingsStatus }) => {
    const badge = mailStateBadge(status);
    return (
        <SectionCard
            title={TEXT.title}
            actions={
                <ToneBadge tone={badge.tone} variant="soft">
                    {badge.label}
                </ToneBadge>
            }
        >
            <div className="space-y-2 text-sm">
                <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
                    {mailStatusRows(status).map((row) => (
                        <div key={row.label} className="contents">
                            <dt className="text-muted-foreground">{row.label}</dt>
                            <dd className="break-all">{row.value}</dd>
                        </div>
                    ))}
                </dl>
                {status.warnings.map((warning) => (
                    <p key={warning} className="text-xs text-warning">
                        {warning}
                    </p>
                ))}
                {status.updatedAt && (
                    <p className="text-xs text-muted-foreground">
                        {TEXT.updatedAt(status.updatedAt, status.updatedBy)}
                    </p>
                )}
            </div>
        </SectionCard>
    );
};
