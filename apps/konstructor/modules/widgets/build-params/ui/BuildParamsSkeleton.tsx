'use client';

import { MicroSkeleton } from '@workspace/april-ui/feedback';
import { Screen } from '@/modules/shared';

const BLOCKS = [0, 1, 2] as const;

/** Каркас шага «Параметры», пока грузится экран экспресс-счёта: заголовок и три блока выбора. */
export const BuildParamsSkeleton = () => (
    <Screen>
        <div className="flex flex-col gap-4" aria-busy="true" aria-label="Загрузка параметров">
            <MicroSkeleton className="h-6 w-56" />
            {BLOCKS.map(block => (
                <MicroSkeleton key={block} className="h-28 w-full rounded-lg" />
            ))}
        </div>
    </Screen>
);
