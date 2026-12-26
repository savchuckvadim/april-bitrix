import { GuideLink } from '@/modules/shared/ui/guide';
import { CABINET_TEXT as TEXT } from '../../../consts/cabinet.const';

/** Домена у портала нет: завести организацию и владельца пока не к чему. */
export const CabinetNoDomain = ({ portalId }: { portalId: number }) => (
    <div className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">{TEXT.noDomain}</p>
        <GuideLink
            link={{
                title: TEXT.noDomainLink,
                href: `/portal/${portalId}/edit`,
            }}
        />
    </div>
);
