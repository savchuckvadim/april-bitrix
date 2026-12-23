'use client';

import type { ReactNode } from 'react';
import { SectionCard } from '@workspace/april-ui';
import type { DigestTabKey } from '../../lib/digest-tabs';
import { useDigestSection } from '../hooks/use-digest-section';
import { DigestSectionState } from './DigestSectionState';

interface DigestSectionProps {
    widget: DigestTabKey;
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    children: ReactNode;
}

/**
 * Карточка виджета дайджеста (подвкладка). Пока раздел, из которого она
 * целиком состоит, ещё считается — «загружается…» вместо содержимого, сбой
 * — «не загрузилось»; шапка видна сразу.
 */
export const DigestSection = ({
    widget,
    title,
    description,
    actions,
    children,
}: DigestSectionProps) => {
    const body = useDigestSection(widget);
    return (
        <SectionCard surface="glass" title={title} description={description} actions={actions}>
            {body.kind === 'ready' ? (
                children
            ) : (
                <DigestSectionState pending={body.kind === 'pending'} text={body.text} />
            )}
        </SectionCard>
    );
};
