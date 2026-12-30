import type { ComponentProps, FC } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';

/** Новое событие по той же компании. */
export const CreateEventButton: FC<
    Pick<ComponentProps<typeof Button>, 'variant' | 'onClick'>
> = props => (
    <Button size="sm" {...props}>
        <Plus aria-hidden />
        Создать
    </Button>
);
