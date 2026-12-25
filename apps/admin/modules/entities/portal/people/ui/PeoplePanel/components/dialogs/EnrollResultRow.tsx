import { ToneBadge } from '@workspace/april-ui/badges';
import { ENROLL_RESULT_TEXT as TEXT } from '../../../../consts/enroll.const';
import type { EnrollOutcome } from '../../../../model';
import { IssuedLinkBox } from './IssuedLinkBox';

/** Итог по человеку: заведён со ссылкой или не заведён с причиной. */
export const EnrollResultRow = ({ outcome }: { outcome: EnrollOutcome }) => (
    <li className="flex flex-col gap-2 border-b pb-3 last:border-b-0 last:pb-0">
        <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium">{outcome.name}</span>
            <span className="text-muted-foreground">{outcome.email}</span>
            <ToneBadge
                tone={outcome.ok ? 'success' : 'destructive'}
                variant="soft"
                size="sm"
            >
                {outcome.ok ? TEXT.done : TEXT.failed}
            </ToneBadge>
        </div>
        {outcome.text && <p className="text-sm">{outcome.text}</p>}
        {outcome.link && (
            <>
                <p className="text-sm font-medium">{outcome.link.title}</p>
                <IssuedLinkBox link={outcome.link} />
            </>
        )}
    </li>
);
