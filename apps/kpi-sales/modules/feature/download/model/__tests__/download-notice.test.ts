import { describe, expect, it } from 'vitest';
import downloadReducer, {
    hideDownloadNotice,
    setDownloadStatus,
    showDownloadNotice,
} from '../download-slice';
import type { EDownloadType } from '../download-thunk';
import { DOWNLOAD_TEXTS } from '../../lib/download.texts';

/*
 * Уведомление о прошедшей выгрузке под кнопкой (download.notice): Excel
 * ушёл без планов — текст в сторе; закрыли — пусто; новая выгрузка
 * прежнее уведомление снимает, конец выгрузки — нет.
 */

const EXCEL = 'excel' as EDownloadType;

const initial = () => downloadReducer(undefined, { type: '@@INIT' });

describe('download.notice', () => {
    it('сначала уведомления нет', () => {
        expect(initial().notice).toBeNull();
    });

    it('показали — текст в сторе; закрыли — пусто', () => {
        const shown = downloadReducer(
            initial(),
            showDownloadNotice(DOWNLOAD_TEXTS.plansNotLoaded),
        );
        expect(shown.notice).toBe(
            'Планы не загрузились — файл выгружен без планов',
        );
        expect(downloadReducer(shown, hideDownloadNotice()).notice).toBeNull();
    });

    it('новая выгрузка снимает прежнее уведомление, её конец — не трогает', () => {
        const shown = downloadReducer(
            initial(),
            showDownloadNotice(DOWNLOAD_TEXTS.plansNotLoaded),
        );
        const finished = downloadReducer(
            shown,
            setDownloadStatus({ status: false, type: EXCEL }),
        );
        expect(finished.notice).toBe(DOWNLOAD_TEXTS.plansNotLoaded);
        const started = downloadReducer(
            finished,
            setDownloadStatus({ status: true, type: EXCEL }),
        );
        expect(started.notice).toBeNull();
        expect(started.isDownloading).toBe(true);
    });
});
