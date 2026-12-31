import { describe, expect, it } from 'vitest';
import { DOCUMENT_KINDS } from '@/modules/shared/lib/routing';
import { hubDocuments } from '../hub-documents.util';

const closedOf = (state: Parameters<typeof hubDocuments>[1]) =>
    hubDocuments(DOCUMENT_KINDS, state)
        .filter(document => document.isDisabled)
        .map(document => document.kind);

describe('плитки документов', () => {
    it('в текущем периоде отдела сервиса закрыт только отчёт о поставке, и плитка говорит почему', () => {
        expect(closedOf({ isClosed: false, isCurrentPeriod: true })).toEqual(['supply-report']);
        const report = hubDocuments(DOCUMENT_KINDS, { isClosed: false, isCurrentPeriod: true }).find(
            document => document.kind === 'supply-report',
        );
        expect(report?.description).toContain('следующего периода');
    });

    it('обычная сделка: всё открыто, подписи прежние; ошибки состава закрывают все', () => {
        expect(hubDocuments(DOCUMENT_KINDS, { isClosed: false, isCurrentPeriod: false })).toEqual(
            DOCUMENT_KINDS.map(document => ({ ...document, isDisabled: false })),
        );
        expect(closedOf({ isClosed: true, isCurrentPeriod: false })).toHaveLength(DOCUMENT_KINDS.length);
    });
});
