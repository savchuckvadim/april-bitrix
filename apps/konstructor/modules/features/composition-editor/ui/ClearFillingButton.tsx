'use client';

import { Eraser, Undo2 } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import type { ClearFillingState } from '../hooks/use-clear-filling';

export interface ClearFillingButtonProps {
    state: ClearFillingState;
}

/** «Очистить» наполнение; сразу после очистки та же кнопка возвращает снятое. */
export const ClearFillingButton = ({ state }: ClearFillingButtonProps) => {
    if (!state.visible) return null;
    const Icon = state.canRestore ? Undo2 : Eraser;

    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={state.disabled}
            onClick={state.run}
            title={
                state.canRestore
                    ? 'Вернуть снятые блоки'
                    : 'Снять инфоблоки, энциклопедии решений, регионы и бесплатные блоки. Legal Tech, СТАР и консалтинг останутся'
            }
        >
            <Icon aria-hidden />
            {state.canRestore ? 'Вернуть' : 'Очистить'}
        </Button>
    );
};
