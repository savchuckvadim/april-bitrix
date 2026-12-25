import { SectionCard } from '@workspace/april-ui/surfaces';
import { GuideLink } from '@/modules/shared/ui/guide';
import { DASHBOARD_GUIDES, DASHBOARD_TEXT } from '../../consts/dashboard.const';

/** Путеводители админки с пояснением, что в каждом. */
export const GuidesCard = () => (
    <SectionCard title={DASHBOARD_TEXT.guides.title}>
        <ul className="space-y-3">
            {DASHBOARD_GUIDES.map(guide => (
                <li key={guide.link.href}>
                    <GuideLink link={guide.link} />
                    <p className="text-sm text-muted-foreground">{guide.text}</p>
                </li>
            ))}
        </ul>
    </SectionCard>
);
