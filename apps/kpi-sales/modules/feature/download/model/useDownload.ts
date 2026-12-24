import { useAppSelector } from '@/modules/app/lib/hooks/redux';
import { useAppDispatch } from '@/modules/app/lib/hooks/redux';
import { getDownload, EDownloadType } from './download-thunk';
import { useReport } from '@/modules/entities/report/model/useReport';
import { resolveDownloadAvailability } from '../lib/download-availability.util';
import { useDownloadSources } from './use-download-sources';

export default function useDownload() {
    const dispatch = useAppDispatch();
    const isDownloading = useAppSelector(state => state.download.isDownloading);
    const downloadType = useAppSelector(state => state.download.downloadType);
    const reportType = useAppSelector(state => state.reportType.current);
    const sources = useDownloadSources();
    const { report } = useReport();
    const handleDownload = (type: EDownloadType) => {
        dispatch(getDownload(type, report));
    };
    return {
        isDownloading,
        downloadType,
        handleDownload,
        /**
         * Есть ли что выгружать на текущей вкладке и загружены ли данные
         * (окончательные — см. useDownloadSources).
         */
        availability: resolveDownloadAvailability(reportType, sources),
    };
}
