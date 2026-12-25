'use client';

import { GuideLink } from '@/modules/shared/ui/guide';
import {
    CONNECT_GUIDE_LINK,
    CONNECT_MEMOS,
    CONNECT_TEXT as TEXT,
} from '../consts/connect-steps.const';
import { ConnectMemoCard } from './components/ConnectMemoCard';
import { ConnectStepList } from './components/ConnectStepList';

/**
 * «Подключение клиента» — вход в раздел: девять шагов со ссылками туда, где
 * они делаются сейчас, и две памятки. Пока статичная страница; доска
 * подключений и мастер встанут сюда же.
 */
export const ConnectOverviewPage = () => (
    <div className="space-y-6">
        <div className="space-y-2">
            <h1 className="text-3xl font-bold">{TEXT.title}</h1>
            <p className="max-w-3xl text-sm text-muted-foreground">{TEXT.intro}</p>
            <GuideLink link={CONNECT_GUIDE_LINK} />
        </div>

        <ConnectStepList />

        <div className="grid gap-4 md:grid-cols-2">
            {CONNECT_MEMOS.map(memo => (
                <ConnectMemoCard key={memo.title} memo={memo} />
            ))}
        </div>
    </div>
);
