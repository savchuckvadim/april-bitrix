'use client';

import * as React from 'react';
import { SectionCard } from '@workspace/april-ui/surfaces';
import { AudioPlayer } from '@workspace/ui/components/audio-player';
import type { CallPageDto } from '@/modules/entities/call-page';
import type { CallPageSelectionState } from '../model/use-call-page-selection';
import { CallConversationPlayer } from './CallConversationPlayer';
import { CallHighlightBar } from './CallHighlightBar';
import { CallTranscriptList } from './CallTranscriptList';

interface CallTranscriptCardProps {
    data: CallPageDto;
    audioSrc: string;
    state: CallPageSelectionState;
}

const describe = (data: CallPageDto): string => {
    if (data.highlights.length === 0) {
        return data.transcriptTimed
            ? 'Нажмите на время у реплики, чтобы слушать с этого места.'
            : 'Текст разговора без времени: запись слушается с начала.';
    }
    return 'Нажмите на бейдж — места разбора подсветятся в тексте. Нажатие на место ведёт к реплике и включает запись.';
};

/**
 * Запись разговора, бейджи мест разбора и расшифровка по репликам. У разговора
 * из нескольких записей плеер один, но звук — той записи, что звучит, а время
 * и ползунок идут по общей оси (CallConversationPlayer); в расшифровке между
 * записями разделители.
 */
export const CallTranscriptCard = ({
    data,
    audioSrc,
    state,
}: CallTranscriptCardProps) => {
    const [audioFailed, setAudioFailed] = React.useState(false);
    const canPlay = data.call.hasAudio && !audioFailed;

    return (
        <SectionCard title="Запись и расшифровка" description={describe(data)}>
            <div className="space-y-3">
                {canPlay && state.conversation === null && (
                    <AudioPlayer
                        src={audioSrc}
                        seekTo={state.seek}
                        onTimeChange={state.setCurrentSec}
                        onError={() => setAudioFailed(true)}
                    />
                )}
                {canPlay && state.conversation !== null && (
                    <CallConversationPlayer
                        records={state.conversation.records}
                        audioSrc={audioSrc}
                        seekTo={state.seek}
                        onTimeChange={state.setCurrentSec}
                        onError={() => setAudioFailed(true)}
                    />
                )}
                {!canPlay && (
                    <p className="text-sm text-muted-foreground">
                        {data.call.hasAudio
                            ? 'Запись разговора сейчас недоступна — портал её не отдал. Текст разговора ниже.'
                            : 'У этого звонка нет записи. Текст разговора ниже.'}
                    </p>
                )}

                <CallHighlightBar
                    groups={state.groups}
                    selection={state.selection}
                    hasAudio={canPlay}
                    onToggleKind={state.toggleKind}
                    onOpenHighlight={state.openHighlight}
                    onClear={state.clear}
                />

                {data.transcript.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                        Текста разговора нет.
                    </p>
                ) : (
                    <CallTranscriptList
                        transcript={data.transcript}
                        state={state}
                        canPlay={canPlay}
                    />
                )}
            </div>
        </SectionCard>
    );
};
