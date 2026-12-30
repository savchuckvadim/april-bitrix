'use client';

import { Button } from '@workspace/ui/components/button';

export interface SpecificationLoadErrorProps {
    /** Причина от бэка */
    error: string;
    onRetry: () => void;
}

/** Спецификация варианта не загрузилась: причина и «Повторить» на виду, без неё договор не собрать. */
export const SpecificationLoadError = ({ error, onRetry }: SpecificationLoadErrorProps) => (
    <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-destructive">Спецификация не загрузилась: {error}</span>
        <Button variant="outline" size="sm" onClick={onRetry}>
            Повторить
        </Button>
    </div>
);
