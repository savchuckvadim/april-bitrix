import { FC } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { APP_DISPLAY_MODE } from '@/modules/app/types/app/app-type';
import { FinishActions } from './ui/FinishActions';
import { PageShell } from './ui/PageShell';

/** Отчёт принят. В карточке звонка идти некуда: её закроют вместе со звонком. */
const FinishPage: FC = () => {
    const mode = useAppSelector(state => state.app.display.mode);
    const isCallCard = mode === APP_DISPLAY_MODE.CALL_CARD;

    return (
        <PageShell>
            <div className="mx-auto flex max-w-xs flex-col items-center gap-5 py-10 text-center">
                <div role="status" className="space-y-3">
                    <CheckCircle2
                        aria-hidden
                        className="mx-auto size-12 text-success"
                    />
                    <h1 className="text-lg font-semibold text-foreground">
                        Отчёт отправлен
                    </h1>
                </div>
                {!isCallCard && <FinishActions />}
            </div>
        </PageShell>
    );
};

export default FinishPage;
