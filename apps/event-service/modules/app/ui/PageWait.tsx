'use client';

import { useEffect, useState } from 'react';
import { Spinner } from '@workspace/april-ui/feedback';

/** Быстрый переход обходится без крутилки: она только мелькнула бы. */
const SHOW_AFTER_MS = 300;

/** Следующая страница ещё едет. */
export const PageWait = () => {
    const [isLong, setIsLong] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setIsLong(true), SHOW_AFTER_MS);
        return () => clearTimeout(timer);
    }, []);

    if (!isLong) return null;

    return (
        <div className="flex justify-center py-16">
            <Spinner size="lg" tone="muted" />
        </div>
    );
};
