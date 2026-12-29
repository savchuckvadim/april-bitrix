import { SectionCard } from '@workspace/april-ui';
import {
    componentGroups,
    type TitledComponent,
} from '../../lib/component-status';
import { ComponentStatusRow } from './ComponentStatusRow';

interface InstallStatusCardProps {
    /** `null` — сводка ещё не пришла. */
    components: readonly TitledComponent[] | null;
    failed: boolean;
}

/** Что стоит на портале: приложение, виджеты, данные April в CRM. */
export const InstallStatusCard = ({
    components,
    failed,
}: InstallStatusCardProps) => (
    <SectionCard
        title="Что стоит на портале"
        description="Приложение April, его вкладки и данные"
    >
        <div className="flex flex-col gap-3">
            <ul>
                <ComponentStatusRow
                    title="Приложение April"
                    tone="done"
                    label="установлено"
                />
                {!components && (
                    <ComponentStatusRow
                        title="Виджеты и данные"
                        tone={failed ? 'waiting' : 'progress'}
                        label={
                            failed
                                ? 'сейчас не узнать, обновите позже'
                                : 'проверяем…'
                        }
                    />
                )}
            </ul>
            {componentGroups(components ?? []).map(group => (
                <div key={group.type} className="flex flex-col gap-1">
                    <p className="text-sm font-medium">{group.title}</p>
                    <ul className="flex flex-col gap-1">
                        {group.rows.map(row => (
                            <ComponentStatusRow
                                key={row.key}
                                title={row.title}
                                tone={row.tone}
                                label={row.label}
                            />
                        ))}
                    </ul>
                </div>
            ))}
        </div>
    </SectionCard>
);
