'use client';

import { Pause, Play } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { Slider } from '@workspace/ui/components/slider';
import {
    CALL_CONVERSATION_TEXT,
    formatClock,
    type CallPageConversationRecord,
} from '@/modules/entities/call-page';
import { useConversationPlayer } from '../model/use-conversation-player';
import type { CallPageSeek } from '../model/use-call-page-selection';

interface CallConversationPlayerProps {
    /** Записи разговора по порядку. */
    records: readonly CallPageConversationRecord[];
    /** Адрес звука на нашем сайте (прокси) без номера записи. */
    audioSrc: string;
    /** Перемотка от расшифровки: запись и секунда в ней. */
    seekTo: CallPageSeek | null;
    /** Секунда на общей оси разговора — для подсветки звучащей реплики. */
    onTimeChange: (axisSec: number) => void;
    /** Запись не загрузилась. */
    onError: () => void;
}

/**
 * Плеер разговора из нескольких записей: один на странице, как у обычного
 * звонка (кнопка, ползунок, время, скорость), но ползунок и время — на общей
 * оси всего разговора, а звук берётся у той записи, которая сейчас звучит.
 * Состояние и переключение записей — в useConversationPlayer.
 */
export const CallConversationPlayer = ({
    records,
    audioSrc,
    seekTo,
    onTimeChange,
    onError,
}: CallConversationPlayerProps) => {
    const player = useConversationPlayer({
        records,
        audioSrc,
        seek: seekTo,
        onTimeChange,
    });

    return (
        <div className="flex items-center gap-2 rounded-md border border-border bg-card p-2">
            <audio
                ref={player.audioRef}
                src={player.src}
                preload="metadata"
                onLoadedMetadata={player.handleLoadedMetadata}
                onTimeUpdate={event => player.handleTimeUpdate(event.currentTarget.currentTime)}
                onError={onError}
                onPlay={() => player.setIsPlaying(true)}
                onPause={() => player.setIsPlaying(false)}
                onEnded={player.handleEnded}
            />

            <Button
                type="button"
                size="icon"
                variant={player.isPlaying ? 'default' : 'outline'}
                className="size-8 shrink-0"
                onClick={player.toggle}
                aria-label={player.isPlaying ? 'Пауза' : 'Слушать'}
            >
                {player.isPlaying ? <Pause className="size-4" /> : <Play className="size-4" />}
            </Button>

            <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate text-xs text-muted-foreground">
                    {CALL_CONVERSATION_TEXT.player(player.active, records.length)}
                </p>
                <Slider
                    value={[player.axisSec]}
                    max={Math.max(player.totalSec, 1)}
                    step={1}
                    onValueChange={player.scrub}
                    onValueCommit={player.commitScrub}
                />
            </div>

            <span className="shrink-0 font-mono text-xs text-muted-foreground">
                {formatClock(player.axisSec)} / {formatClock(player.totalSec)}
            </span>

            <Button
                type="button"
                size="sm"
                variant="ghost"
                className="shrink-0 font-mono text-xs"
                onClick={player.cycleRate}
                aria-label="Скорость воспроизведения"
            >
                {player.rate}x
            </Button>
        </div>
    );
};
