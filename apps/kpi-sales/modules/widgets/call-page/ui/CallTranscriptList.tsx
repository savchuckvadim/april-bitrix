'use client';

import * as React from 'react';
import {
    seekTargetOf,
    transcriptRows,
    type CallPageSegmentDto,
} from '@/modules/entities/call-page';
import type { CallPageSelectionState } from '../model/use-call-page-selection';
import { CallRecordDivider } from './CallRecordDivider';
import { CallTranscriptSegment } from './CallTranscriptSegment';

interface CallTranscriptListProps {
    transcript: readonly CallPageSegmentDto[];
    state: CallPageSelectionState;
    /** Запись на странице играет: у реплик со временем можно слушать с места. */
    canPlay: boolean;
}

/**
 * Реплики расшифровки. Разговор из нескольких записей — с разделителями
 * «Запись 2 · перезвон через 5 мин» перед первой репликой каждой записи;
 * у обычного звонка разделителей нет.
 */
export const CallTranscriptList = ({
    transcript,
    state,
    canPlay,
}: CallTranscriptListProps) => {
    const { conversation } = state;
    const rows = React.useMemo(
        () => transcriptRows(transcript, conversation?.records ?? []),
        [transcript, conversation],
    );

    return (
        <ol className="max-h-[70vh] space-y-0.5 overflow-y-auto pr-1">
            {rows.map(row =>
                row.kind === 'record' ? (
                    <CallRecordDivider
                        key={`record-${row.record.order}`}
                        record={row.record}
                    />
                ) : (
                    <CallTranscriptSegment
                        key={row.segment.index}
                        segment={row.segment}
                        tone={state.tones.get(row.segment.index) ?? null}
                        labels={state.labels.get(row.segment.index) ?? []}
                        playing={state.playingIndex === row.segment.index}
                        focused={state.focusIndex === row.segment.index}
                        playable={
                            canPlay &&
                            seekTargetOf(row.segment, conversation) !== null
                        }
                        onOpen={state.openSegment}
                    />
                ),
            )}
        </ol>
    );
};
