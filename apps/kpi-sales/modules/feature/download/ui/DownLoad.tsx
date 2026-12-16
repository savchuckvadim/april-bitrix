'use client';
import { Download } from 'lucide-react';
import React from 'react';

import useDownload from '../model/useDownload';
import { useDownloadNotice } from '../model/use-download-notice';
import { EDownloadType } from '../model/download-thunk';
import { HeaderAction, Preloader } from '@/modules/shared';
import { DownloadNotice } from './DownloadNotice';

/**
 * Кнопка выгрузки отчёта в Excel. Видна на вкладках, где есть что выгружать
 * (вкладки отчёта и «Финансы»); неактивна, пока данные вкладки ещё считаются.
 * Под ней — короткое уведомление о прошедшей выгрузке (например, файл ушёл
 * без планов).
 */
export default function DownLoad() {
    const { handleDownload, isDownloading, downloadType, availability } =
        useDownload();
    const { notice, hide } = useDownloadNotice();
    const isExcelLoading =
        isDownloading && downloadType === EDownloadType.EXCEL;
    // const isPdfLoading = isDownloading && downloadType === EDownloadType.PDF

    if (!availability.visible) return null;

    return (
        <DownloadNotice notice={notice} onClose={hide}>
            <div className="flex flex-row items-between">
                {isExcelLoading ? (
                    <div className="mr-3">
                        <Preloader />
                    </div>
                ) : (
                    <HeaderAction
                        icon={Download}
                        label="Скачать в Excel"
                        disabled={!availability.ready}
                        onClick={() => handleDownload(EDownloadType.EXCEL)}
                    />
                )}
            </div>
        </DownloadNotice>
    );
}
