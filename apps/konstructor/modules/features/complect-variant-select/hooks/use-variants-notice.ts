'use client';

import { useEffect } from 'react';
import { toast } from 'sonner';
import { useAppDispatch, useAppSelector } from '@/modules/app';
import { complectVariantActions } from '@/modules/entities/complect-variant';

/**
 * Сообщения автоматики вариантов (сбой автосоздания, вариант закрыт при входе)
 * показываются одним тостом на любом экране. Хук стоит в шапке, которая живёт
 * на всех экранах; после показа сообщение сбрасывается, чтобы не повторяться.
 */
export const useVariantsNotice = () => {
    const dispatch = useAppDispatch();
    const notice = useAppSelector(state => state.complectVariant.notice);

    useEffect(() => {
        if (!notice) return;
        if (notice.kind === 'error') toast.error(notice.text);
        else toast.warning(notice.text);
        dispatch(complectVariantActions.clearNotice());
    }, [notice, dispatch]);
};
