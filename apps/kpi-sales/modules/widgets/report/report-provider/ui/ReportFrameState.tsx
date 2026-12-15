'use client';
import { NoreportData } from '@/modules/entities/report';
import { Preloader } from '@/modules/shared';
import type { ReportFrameView } from '../lib/report-gate.util';

interface ReportFrameStateProps {
    /** Вид каркаса без тела отчёта (заставку и тело рисует ReportProvider). */
    view: Exclude<ReportFrameView, 'processing' | 'content'>;
}

/**
 * Место тела отчёта, когда показывать его нечего: запрос нового периода
 * ещё не ушёл (стрелки быстрых периодов), расчёт идёт дольше капа заставки
 * или ответ пришёл пустым.
 */
export const ReportFrameState = ({ view }: ReportFrameStateProps) => {
    if (view === 'empty') return <NoreportData />;

    if (view === 'awaiting-request') {
        return (
            <div className="flex justify-center py-16">
                <Preloader />
            </div>
        );
    }

    // Кап процессинга истёк, отчёт ещё считается: страница живая — можно
    // изменить фильтр и переотправить запрос.
    return (
        <div className="flex flex-col items-center gap-3 py-16 text-muted-foreground">
            <Preloader />
            <p className="text-sm">
                Отчёт ещё считается — большой период может занимать время.
            </p>
            <p className="text-xs">
                Можно изменить фильтр и отправить запрос заново — например,
                сузить период.
            </p>
        </div>
    );
};
