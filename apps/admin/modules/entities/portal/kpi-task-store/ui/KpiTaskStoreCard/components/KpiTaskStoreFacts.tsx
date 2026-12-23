import { ToneBadge } from '@workspace/april-ui/badges';
import type {
    KpiTaskStoreFactView,
    KpiTaskStoreTone,
} from '../../../lib/kpi-task-store-view';

const TEXT_TONE_CLASS: Readonly<Record<KpiTaskStoreTone, string>> = {
    muted: 'text-muted-foreground',
    success: '',
    warning: 'text-warning',
    destructive: 'text-destructive',
};

/** Состояние хранилища задач списком «подпись — значение» в две колонки. */
export const KpiTaskStoreFacts = ({
    facts,
}: {
    facts: readonly KpiTaskStoreFactView[];
}) => (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        {facts.map(fact => (
            <div key={fact.key} className="contents">
                <dt className="text-muted-foreground">{fact.label}</dt>
                <dd title={fact.title}>
                    {fact.badge ? (
                        <ToneBadge
                            tone={fact.tone ?? 'muted'}
                            variant="soft"
                            size="sm"
                        >
                            {fact.value}
                        </ToneBadge>
                    ) : (
                        <span className={fact.tone ? TEXT_TONE_CLASS[fact.tone] : ''}>
                            {fact.value}
                        </span>
                    )}
                </dd>
            </div>
        ))}
    </dl>
);
