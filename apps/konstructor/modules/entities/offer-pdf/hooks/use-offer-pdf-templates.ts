'use client';

import { getOfferPdfTemplates } from '../lib/offer-pdf-templates-cache';
import type { OfferPdfTemplateInfo } from '../model/types';
import { useCachedList } from './use-cached-list';

export interface OfferPdfTemplatesState {
    templates: OfferPdfTemplateInfo[];
    loading: boolean;
    error: string | null;
}

/** Встроенные PDF-стили; `enabled: false` — список не нужен, в сеть не ходим */
export const useOfferPdfTemplates = (enabled: boolean): OfferPdfTemplatesState => {
    const { items, loading, error } = useCachedList(enabled, getOfferPdfTemplates);
    return { templates: items, loading, error };
};
