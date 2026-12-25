import { SectionCard } from '@workspace/april-ui/surfaces';
import { GuideLink } from '@/modules/shared/ui/guide';
import type { ConnectMemo } from '../../model';

/** Заметная памятка: то, что легко перепутать или не заметить. */
export const ConnectMemoCard = ({ memo }: { memo: ConnectMemo }) => (
    <SectionCard title={memo.title} tone="warning" accent className="h-full">
        <p className="text-sm">{memo.text}</p>
        {memo.link && <GuideLink link={memo.link} />}
    </SectionCard>
);
