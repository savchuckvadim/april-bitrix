'use client';

import { Tabs, TabsList, TabsTrigger } from '@workspace/ui/components/tabs';
import { MicroSpinner } from '@workspace/april-ui/feedback';
import type { DigestSections } from '@/modules/entities/digest';
import { DIGEST_TAB_LOADING_HINT, isDigestTabLoading } from '../../lib/digest-tab-sections';
import { DIGEST_TABS, type DigestTabKey } from '../../lib/digest-tabs';

interface DigestTabsBarProps {
    tab: DigestTabKey;
    onChange: (tab: DigestTabKey) => void;
    /** Разделы ответа: у подвкладок, чьи данные ещё считаются, — значок загрузки. */
    parts: DigestSections;
    /** Колонки задач на портале показываются (иначе «Сотрудники» задач не ждут). */
    taskColumns: boolean;
}

/** Подвкладки дайджеста — по одной на виджет; догружаемые — со значком. */
export const DigestTabsBar = ({ tab, onChange, parts, taskColumns }: DigestTabsBarProps) => (
    <Tabs value={tab} onValueChange={value => onChange(value as DigestTabKey)}>
        <TabsList className="h-auto flex-wrap justify-start">
            {DIGEST_TABS.map(item => {
                const loading = isDigestTabLoading(item.key, parts, taskColumns);
                return (
                    <TabsTrigger
                        key={item.key}
                        value={item.key}
                        className="gap-1 text-xs"
                        title={loading ? DIGEST_TAB_LOADING_HINT : undefined}
                    >
                        {item.label}
                        {loading && <MicroSpinner size={11} />}
                    </TabsTrigger>
                );
            })}
        </TabsList>
    </Tabs>
);
