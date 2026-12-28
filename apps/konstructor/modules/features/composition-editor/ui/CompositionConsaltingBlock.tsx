'use client';

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@workspace/ui/components/select';
import type { Catalog } from '@/modules/entities/catalog';
import { consaltingChoice, type Composition, type CompositionAction } from '@/modules/entities/composition';
import { CompositionServiceSection } from './CompositionServiceSection';

interface CompositionConsaltingBlockProps {
    composition: Composition;
    catalog: Catalog;
    onApply: (action: CompositionAction) => void;
}

/** Radix Select не принимает пустое значение — «без выбора» кодируем сентинелом. */
const NONE_OPTION = '__none__';

/**
 * Консалтинг комплекта: то, что входит без доплаты (у части комплектов «Советы
 * экспертов»), или одна платная услуга старше входящей.
 */
export const CompositionConsaltingBlock = ({
    composition,
    catalog,
    onApply,
}: CompositionConsaltingBlockProps) => {
    const choice = consaltingChoice(catalog, [composition.complectCode], composition.consalting);
    return (
        <CompositionServiceSection title="Консалтинг">
            <Select
                value={composition.consalting ?? NONE_OPTION}
                onValueChange={value =>
                    onApply({ kind: 'setConsalting', code: value === NONE_OPTION ? null : value })
                }
            >
                <SelectTrigger size="sm" className="w-full" aria-label="Консалтинг">
                    <SelectValue />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={NONE_OPTION}>{choice.baseLabel}</SelectItem>
                    {choice.options.map(service => (
                        <SelectItem key={service.code} value={service.code}>
                            {service.name}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </CompositionServiceSection>
    );
};
