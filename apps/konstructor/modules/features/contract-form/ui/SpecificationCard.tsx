'use client';

import { SectionCard } from '@workspace/april-ui/surfaces';
import { Button } from '@workspace/ui/components/button';
import type { SpecificationView } from '../hooks/use-specification-view';
import { SpecificationEditor } from './SpecificationEditor';

export interface SpecificationCardProps {
    spec: SpecificationView;
    description: string;
}

/** Карточка спецификации: основные строки, суммы и состав комплекта. Общая для договора и отчёта о поставке. */
export const SpecificationCard = ({ spec, description }: SpecificationCardProps) => (
    <SectionCard
        title="Спецификация"
        description={description}
        tone="complect"
        state={spec.error ? 'error' : undefined}
        message={spec.error}
        actions={
            spec.error ? (
                <Button variant="outline" size="sm" onClick={spec.retry}>
                    Повторить
                </Button>
            ) : null
        }
    >
        <SpecificationEditor spec={spec} />
    </SectionCard>
);
