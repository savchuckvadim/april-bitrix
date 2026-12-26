import { ToneBadge } from '@workspace/april-ui/badges';
import { OWNER_TEXT as TEXT } from '../../../consts/owner.const';
import { memberTitle } from '../../../lib/view/cabinet-role';
import { accountMarks } from '../../../lib/view/owner.view';
import type { CabinetMember } from '../../../model';

/** Кто владелец: имя, email и что с его почтой и паролем. */
export const OwnerIdentity = ({ owner }: { owner: CabinetMember }) => (
    <div className="flex flex-col gap-1.5">
        <div className="text-sm">
            <p className="font-medium">{memberTitle(owner)}</p>
            <p className="text-muted-foreground">
                {owner.email ?? TEXT.noEmail}
            </p>
        </div>
        <div className="flex flex-wrap gap-2">
            {accountMarks(owner).map(mark => (
                <ToneBadge
                    key={mark.label}
                    tone={mark.tone}
                    variant="soft"
                    size="sm"
                >
                    {mark.label}
                </ToneBadge>
            ))}
        </div>
    </div>
);
