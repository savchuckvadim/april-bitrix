'use client';

import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { DOWNLOAD_NOTICE_MS } from '../lib/download.consts';
import { hideDownloadNotice } from './download-slice';

/**
 * Уведомление о прошедшей выгрузке (download.notice): текст и закрытие.
 * Гаснет само через DOWNLOAD_NOTICE_MS; таймер снимается при смене текста
 * и размонтировании.
 */
export const useDownloadNotice = () => {
    const dispatch = useAppDispatch();
    const notice = useAppSelector(state => state.download.notice);
    const hide = useCallback(() => {
        dispatch(hideDownloadNotice());
    }, [dispatch]);

    useEffect(() => {
        if (notice === null) return;
        const timer = setTimeout(hide, DOWNLOAD_NOTICE_MS);
        return () => clearTimeout(timer);
    }, [notice, hide]);

    return { notice, hide };
};
