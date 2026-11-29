'use client';

import * as React from 'react';
import {
    axisDurationSec,
    axisSecOf,
    firstPlayableRecord,
    locatePlayable,
    nextPlayableRecord,
    recordAudioSrc,
    type CallPageConversationRecord,
} from '@/modules/entities/call-page';
import type { CallPageSeek } from './use-call-page-selection';

/** Скорости воспроизведения — как в общем плеере. */
const CONVERSATION_PLAYBACK_RATES = [1, 1.25, 1.5, 2] as const;

/** Что сделать с записью, когда она загрузится: секунда и играть ли. */
interface PendingStart {
    time: number;
    play: boolean;
}

interface ConversationPlayerOptions {
    records: readonly CallPageConversationRecord[];
    /** Адрес звука на нашем сайте без номера записи. */
    audioSrc: string;
    /** Запрос перемотки от расшифровки; ключ растёт на каждый запрос. */
    seek: CallPageSeek | null;
    /** Секунда на общей оси разговора (для подсветки реплики). */
    onTimeChange?: (axisSec: number) => void;
}

/**
 * Плеер разговора из нескольких записей: один элемент audio, источник которого
 * меняется по номеру записи (`…/audio?record=K`). Держит, какая запись
 * загружена, играет ли она и секунду в ней; время и ползунок отдаёт на общей
 * оси разговора.
 *
 * Переключение записи: новая запись и секунда запоминаются в `pending`, номер
 * записи меняется — браузер грузит звук; когда метаданные пришли, ставим
 * секунду и продолжаем воспроизведение. Запись доиграла — следующая со звуком
 * начинается с нуля сама; после последней — стоп. Перемотка в ту же запись —
 * просто смена секунды.
 */
export function useConversationPlayer({
    records,
    audioSrc,
    seek,
    onTimeChange,
}: ConversationPlayerOptions) {
    const audioRef = React.useRef<HTMLAudioElement>(null);
    const pendingRef = React.useRef<PendingStart | null>(null);
    // Запрос, который уже был при появлении плеера, не выполняем.
    const handledSeekRef = React.useRef(seek?.key ?? 0);
    const [active, setActive] = React.useState(
        () => (firstPlayableRecord(records) ?? records[0])?.order ?? 1,
    );
    const [isPlaying, setIsPlaying] = React.useState(false);
    /** Секунда внутри загруженной записи. */
    const [recordSec, setRecordSec] = React.useState(0);
    /** Секунда оси, пока ползунок тянут: запись меняется после отпускания. */
    const [scrubSec, setScrubSec] = React.useState<number | null>(null);
    const [rateIndex, setRateIndex] = React.useState(0);

    const rate = CONVERSATION_PLAYBACK_RATES[rateIndex] ?? 1;
    const totalSec = React.useMemo(() => axisDurationSec(records), [records]);
    const axisSec = scrubSec ?? axisSecOf(records, active, recordSec) ?? 0;

    /** Перейти в запись `order` на секунду `time`; `play` — играть дальше. */
    const jumpTo = React.useCallback(
        (order: number, time: number, play: boolean) => {
            const audio = audioRef.current;
            if (!audio) return;
            const start = Math.max(0, time);
            if (order === active) {
                audio.currentTime = start;
                setRecordSec(start);
                if (play) void audio.play().catch(() => undefined);
                return;
            }
            pendingRef.current = { time: start, play };
            setActive(order);
            setRecordSec(start);
            setIsPlaying(play);
        },
        [active],
    );

    // Перемотка от расшифровки (нажатие на реплику, подсветку): запись, секунда, играть.
    React.useEffect(() => {
        if (!seek || seek.key === handledSeekRef.current) return;
        handledSeekRef.current = seek.key;
        if (seek.record !== undefined) jumpTo(seek.record, seek.time, true);
    }, [seek, jumpTo]);

    const handleLoadedMetadata = React.useCallback(() => {
        const audio = audioRef.current;
        if (!audio) return;
        // Новая загрузка сбрасывает скорость — возвращаем выбранную.
        audio.playbackRate = rate;
        const pending = pendingRef.current;
        if (!pending) return;
        pendingRef.current = null;
        audio.currentTime = pending.time;
        if (pending.play) void audio.play().catch(() => undefined);
    }, [rate]);

    const handleTimeUpdate = React.useCallback(
        (time: number) => {
            setRecordSec(time);
            onTimeChange?.(axisSecOf(records, active, time) ?? time);
        },
        [records, active, onTimeChange],
    );

    const handleEnded = React.useCallback(() => {
        const next = nextPlayableRecord(records, active);
        if (next === null) {
            setIsPlaying(false);
            return;
        }
        pendingRef.current = { time: 0, play: true };
        setActive(next.order);
        setRecordSec(0);
        setIsPlaying(true);
    }, [records, active]);

    const toggle = React.useCallback(() => {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.paused) void audio.play().catch(() => undefined);
        else audio.pause();
    }, []);

    const cycleRate = React.useCallback(() => {
        const next = (rateIndex + 1) % CONVERSATION_PLAYBACK_RATES.length;
        const nextRate = CONVERSATION_PLAYBACK_RATES[next] ?? 1;
        setRateIndex(next);
        if (audioRef.current) audioRef.current.playbackRate = nextRate;
    }, [rateIndex]);

    /** Ползунок тянут: показываем секунду оси, запись не трогаем. */
    const scrub = React.useCallback((value: readonly number[]) => {
        const sec = value[0];
        if (typeof sec === 'number') setScrubSec(sec);
    }, []);

    /** Ползунок отпустили: общая секунда → запись со звуком и секунда в ней. */
    const commitScrub = React.useCallback(
        (value: readonly number[]) => {
            setScrubSec(null);
            const sec = value[0];
            if (typeof sec !== 'number') return;
            const place = locatePlayable(records, sec);
            if (place) jumpTo(place.record.order, place.sec, isPlaying);
        },
        [records, jumpTo, isPlaying],
    );

    return {
        audioRef,
        src: recordAudioSrc(audioSrc, active),
        active,
        isPlaying,
        setIsPlaying,
        axisSec,
        totalSec,
        rate,
        handleLoadedMetadata,
        handleTimeUpdate,
        handleEnded,
        toggle,
        cycleRate,
        scrub,
        commitScrub,
    };
}
