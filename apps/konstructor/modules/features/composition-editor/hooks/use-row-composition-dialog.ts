'use client';

import { useState } from 'react';
import { useAppDispatch } from '@/modules/app';
import { rowSetActions } from '@/modules/entities/row-set';

/**
 * Окно наполнения товара: открыто/закрыто — состояние карточки, не стора.
 * Открытие окна снимает пометку «наполнение по умолчанию» (быстрый счёт):
 * менеджер наполнение увидел.
 */
export const useRowCompositionDialog = () => {
    const dispatch = useAppDispatch();
    const [open, setOpen] = useState(false);

    return {
        open,
        setOpen,
        openDialog: () => {
            dispatch(rowSetActions.setContext({ compositionReviewed: true }));
            setOpen(true);
        },
    };
};
