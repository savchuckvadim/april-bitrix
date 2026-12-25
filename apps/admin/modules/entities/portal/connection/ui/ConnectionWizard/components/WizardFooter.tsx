'use client';

import Link from 'next/link';
import { AButton } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import {
    CONNECTION_TEXT as TEXT,
    connectionLinks,
} from '../../../consts/connection.const';
import type { StepNeighbours } from '../../../lib/view/connection-wizard.view';

interface WizardFooterProps {
    neighbours: StepNeighbours;
    onOpen: (code: string) => void;
}

/** «Назад» и «Дальше»; после последнего шага — к списку подключений. */
export const WizardFooter = ({ neighbours, onOpen }: WizardFooterProps) => {
    const { prev, next } = neighbours;

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            <div className="w-32">
                <AButton
                    title={TEXT.prev}
                    size="small"
                    color="grey"
                    isActive={prev !== null}
                    clickHendler={() => prev !== null && onOpen(prev)}
                />
            </div>
            {next !== null ? (
                <div className="w-32">
                    <AButton
                        title={TEXT.next}
                        size="small"
                        clickHendler={() => onOpen(next)}
                    />
                </div>
            ) : (
                <Button asChild size="sm" variant="outline">
                    <Link href={connectionLinks.board}>{TEXT.finish}</Link>
                </Button>
            )}
        </div>
    );
};
