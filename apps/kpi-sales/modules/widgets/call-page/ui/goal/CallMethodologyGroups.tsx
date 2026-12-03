'use client';

import type { CallMethodologyGroupView } from '../../lib/call-methodology-groups';
import { useOpenKeys } from '../../model/use-open-keys';
import { CallMethodologyGroup } from './CallMethodologyGroup';

interface CallMethodologyGroupsProps {
    groups: CallMethodologyGroupView[];
    onOpenHighlight: (id: string | null) => void;
}

/** Пункты методики по группам: все группы свёрнуты, раскрываются нажатием. */
export const CallMethodologyGroups = ({ groups, onOpenHighlight }: CallMethodologyGroupsProps) => {
    const { isOpen, toggle } = useOpenKeys();
    return (
        <ul className="space-y-2">
            {groups.map((group, position) => (
                <CallMethodologyGroup
                    key={group.key}
                    group={group}
                    contentId={`call-methodology-group-${position}`}
                    open={isOpen(group.key)}
                    onToggle={() => toggle(group.key)}
                    onOpenHighlight={onOpenHighlight}
                />
            ))}
        </ul>
    );
};
