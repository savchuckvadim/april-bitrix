import { FC } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@workspace/ui/lib/utils';
import { BBCodeRenderer } from '@/modules/shared/BBCode';

const CONTENT_ID = 'signal-text';

interface SignalTextProps {
    text: string;
    isOpen: boolean;
    onToggle: () => void;
}

/** Текст сигнала: свёрнут, пока не понадобится. */
export const SignalText: FC<SignalTextProps> = ({ text, isOpen, onToggle }) => (
    <div>
        <button
            type="button"
            onClick={onToggle}
            aria-expanded={isOpen}
            aria-controls={isOpen ? CONTENT_ID : undefined}
            className="flex w-full cursor-pointer items-center gap-1.5 rounded-sm py-1 text-left text-sm font-medium outline-none hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
            <ChevronRight
                aria-hidden
                className={cn('size-4 shrink-0', isOpen && 'rotate-90')}
            />
            Текст сигнала
        </button>
        {isOpen && (
            <div
                id={CONTENT_ID}
                className="mt-1.5 rounded-md bg-muted/50 p-3 text-sm break-words"
            >
                <BBCodeRenderer text={text} />
            </div>
        )}
    </div>
);
