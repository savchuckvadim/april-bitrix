'use client';

import { ChevronDown } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { Popover, PopoverContent, PopoverTrigger } from '@workspace/ui/components/popover';
import { cn } from '@workspace/ui/lib/utils';
import { ALERT_FILL_CLASS, AlertRadar } from '@/modules/shared/ui';
import { useNoticeBar } from '../hooks/use-notice-bar';
import type { CompositionEditorState } from '../hooks/use-composition-editor';
import type { NoticeTone } from '../lib/notice-bar.util';

const TONE_CLASS: Record<NoticeTone, string> = {
    error: 'bg-destructive/10 text-destructive',
    alert: ALERT_FILL_CLASS,
    warning: 'bg-warning/10 text-warning',
    info: 'bg-info/10 text-info',
};

export interface CompositionNoticeBarProps {
    editor: CompositionEditorState;
}

/**
 * Оповещения экрана «Комплект» в зарезервированной строке фиксированной
 * высоты: появление и исчезновение текста не двигает чекбоксы и кнопки. В
 * строке — самое важное, одной строкой с обрезкой; по нажатию полный список
 * (и кнопки подсказки комплекта) открывается всплывающим слоем с прокруткой,
 * высота потока не растёт. Ошибка состава при строгости «ошибки» и «не
 * пропускать» — сплошной красной строкой с точкой-локатором.
 */
export const CompositionNoticeBar = ({ editor }: CompositionNoticeBarProps) => {
    const bar = useNoticeBar(editor.messages, editor.complectFit);

    return (
        <div className="h-8 shrink-0" aria-live="polite">
            {bar.lead ? (
                <Popover modal open={bar.open} onOpenChange={bar.setOpen}>
                    <PopoverTrigger asChild>
                        <button
                            type="button"
                            title={bar.lead.text}
                            className={cn(
                                'flex h-8 w-full items-center gap-2 rounded-md px-3 text-left text-xs',
                                'outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                TONE_CLASS[bar.lead.tone],
                            )}
                        >
                            {bar.lead.tone === 'alert' ? <AlertRadar className="mx-1" /> : null}
                            <span className="line-clamp-2 min-w-0 flex-1 leading-tight">{bar.lead.text}</span>
                            {bar.more ? <span className="shrink-0 font-medium">+{bar.more}</span> : null}
                            <ChevronDown className="size-3.5 shrink-0" />
                        </button>
                    </PopoverTrigger>
                    <PopoverContent
                        align="start"
                        className="flex max-h-56 w-(--radix-popover-trigger-width) flex-col gap-2 overflow-y-auto p-2 text-xs"
                    >
                        {bar.lines.map(line => (
                            <div
                                key={line.id}
                                className={cn(
                                    'rounded-md px-3 py-2',
                                    TONE_CLASS[line.tone],
                                )}
                            >
                                {line.text}
                            </div>
                        ))}
                        {bar.fitHint ? (
                            <div className="flex flex-wrap gap-2">
                                <Button size="sm" onClick={bar.acceptFit}>
                                    Выбрать «{bar.fitHint.target.title}»
                                </Button>
                                <Button size="sm" variant="outline" onClick={bar.keepFit}>
                                    Оставить
                                </Button>
                            </div>
                        ) : null}
                    </PopoverContent>
                </Popover>
            ) : null}
        </div>
    );
};
