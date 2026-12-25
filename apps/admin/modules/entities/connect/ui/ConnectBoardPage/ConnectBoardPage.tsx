'use client';

import Link from 'next/link';
import { Button } from '@workspace/ui/components/button';
import { GuideLink } from '@/modules/shared/ui/guide';
import {
    BOARD_TEXT as TEXT,
    CONNECT_GUIDE_LINK,
    CONNECT_MEMOS,
} from '../../consts/connect.const';
import { CONNECT_NEW_PATH } from '../../consts/connect-routes.const';
import { useConnectionBoard } from '../../lib/hooks/use-connection-board';
import { ConnectMemoCard } from '../components/ConnectMemoCard';
import { BoardContent } from './components/BoardContent';
import { BoardError } from './components/BoardError';

/**
 * «Подключения» — вход в раздел: кого подключаем, на каком шаге каждый
 * портал и что по нему сделать. Состояние шагов считает сервер.
 */
export const ConnectBoardPage = () => {
    const board = useConnectionBoard();

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                    <h1 className="text-3xl font-bold">{TEXT.title}</h1>
                    <p className="max-w-3xl text-sm text-muted-foreground">
                        {TEXT.intro}
                    </p>
                    <GuideLink link={CONNECT_GUIDE_LINK} />
                </div>
                <Button asChild>
                    <Link href={CONNECT_NEW_PATH}>{TEXT.start}</Link>
                </Button>
            </div>

            {board.isLoading && (
                <p className="text-sm text-muted-foreground">{TEXT.loading}</p>
            )}
            {board.isError && (
                <BoardError
                    error={board.error}
                    isRetrying={board.isFetching}
                    onRetry={() => void board.refetch()}
                />
            )}
            {board.data && <BoardContent board={board.data} />}

            <div className="grid gap-4 md:grid-cols-2">
                {CONNECT_MEMOS.map(memo => (
                    <ConnectMemoCard key={memo.title} memo={memo} />
                ))}
            </div>
        </div>
    );
};
