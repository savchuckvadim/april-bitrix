import { FC } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { useAppDispatch } from '@/modules/app/lib/hooks/redux';
import { createNextEvent } from '@/modules/app/model/thunk/AppThunk';
import {
    bxRedirect,
    type RedirectTarget,
} from '@/modules/processes/event/model/redirect-thunk';

const REDIRECTS: ReadonlyArray<{ to: RedirectTarget; label: string }> = [
    { to: 'deal', label: 'К сделкам' },
    { to: 'company', label: 'К компаниям' },
    { to: 'tasks', label: 'К задачам' },
];

/** Куда идти после отправки: разделы портала или ещё одно событие. */
export const FinishActions: FC = () => {
    const dispatch = useAppDispatch();

    return (
        <div className="flex w-full flex-col gap-2">
            {REDIRECTS.map(({ to, label }) => (
                <Button
                    key={to}
                    variant="outline"
                    onClick={() => dispatch(bxRedirect(to))}
                >
                    {label}
                </Button>
            ))}
            <Button onClick={() => dispatch(createNextEvent())}>
                <Plus aria-hidden />
                Создать событие
            </Button>
        </div>
    );
};
