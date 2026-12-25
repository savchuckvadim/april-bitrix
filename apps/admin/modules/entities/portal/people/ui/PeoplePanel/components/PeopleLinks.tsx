import { GuideLink } from '@/modules/shared/ui/guide';
import { peopleLinks } from '../../../consts/people-routes.const';
import { PEOPLE_TEXT as TEXT } from '../../../consts/people.const';

/** Чего нет на этом экране и где это лежит. */
export const PeopleLinks = ({ portalId }: { portalId: number }) => (
    <div className="flex flex-wrap gap-x-6 gap-y-1">
        <GuideLink
            link={{
                title: TEXT.moreLists,
                href: peopleLinks.settings(portalId),
            }}
        />
        <GuideLink
            link={{
                title: TEXT.withoutBitrix,
                href: peopleLinks.withoutBitrix(portalId),
            }}
        />
    </div>
);
