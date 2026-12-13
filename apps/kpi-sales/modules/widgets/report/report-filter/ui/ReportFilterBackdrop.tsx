'use client';

import { REPORT_FILTER_BACKDROP_CLASS } from '../lib/report-filter-backdrop.const';

interface ReportFilterBackdropProps {
    isOpen: boolean;
    /** Закрыть панель без «Применить» — черновик фильтра выбрасывается. */
    onClose: () => void;
}

/**
 * Подложка под открытыми фильтрами: контент страницы под хедером затемнён и
 * размыт, хедер с панелью остаются чёткими. Клик по подложке закрывает
 * панель так же, как «Скрыть фильтры».
 */
export const ReportFilterBackdrop = ({ isOpen, onClose }: ReportFilterBackdropProps) => {
    if (!isOpen) return null;
    return (
        <div
            aria-hidden
            data-testid="report-filter-backdrop"
            className={REPORT_FILTER_BACKDROP_CLASS}
            onClick={onClose}
        />
    );
};
