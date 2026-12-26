import {
    CONNECTION_PROBE_INTERVAL_MS,
    CONNECTION_WAIT_LIMIT_MS,
} from './connection.const';
import { connectionStore } from './connection.store';
import type { ConnectionAbortSignal } from './connection.types';

/**
 * `up` — отвечает; `suspected` — запрос не дошёл, идёт первая проверка
 * (пользователю ещё ничего не говорим); `down` — проверка подтвердила обрыв.
 */
type SourceState = 'up' | 'suspected' | 'down';

type Waiter = (isUp: boolean) => void;

/**
 * Связь с одним бэкендом: проверяет его, пока он не ответит, и отпускает
 * запросы, которые ждут восстановления.
 */
export class ConnectionSource {
    private state: SourceState = 'up';
    /** Номер цикла проверок: ответ проверки из прошлого цикла не считается. */
    private probeCycle = 0;
    private probeTimer: ReturnType<typeof setTimeout> | null = null;
    private readonly waiters = new Set<Waiter>();

    constructor(
        private readonly id: string,
        private readonly probe: () => Promise<boolean>,
    ) {}

    /** Запрос не дошёл до бэкенда. Цикл проверок на источник всегда один. */
    reportFailure(): void {
        if (this.state !== 'up') return;
        this.state = 'suspected';
        this.probeCycle += 1;
        void this.runProbe(this.probeCycle);
    }

    /** Бэкенд ответил: на проверку или на обычный запрос. */
    reportSuccess(): void {
        if (this.state === 'up') return;
        this.settle(true);
        connectionStore.markUp(this.id);
    }

    /**
     * Дождаться бэкенда. `false` — не дождались: вышел срок или запрос
     * отменили.
     */
    waitUntilUp(signal?: ConnectionAbortSignal): Promise<boolean> {
        if (signal?.aborted) return Promise.resolve(false);
        if (this.state === 'up') return Promise.resolve(true);

        return new Promise(resolve => {
            const finish: Waiter = isUp => {
                clearTimeout(timer);
                signal?.removeEventListener?.('abort', giveUp);
                this.waiters.delete(finish);
                resolve(isUp);
            };
            const giveUp = (): void => finish(false);
            const timer = setTimeout(giveUp, CONNECTION_WAIT_LIMIT_MS);
            signal?.addEventListener?.('abort', giveUp);
            this.waiters.add(finish);
        });
    }

    /** Только для тестов: остановить проверки и отпустить ждущих. */
    dispose(): void {
        this.settle(false);
    }

    private async runProbe(cycle: number): Promise<void> {
        const isAlive = await this.probe();
        // Пока проверка летела, бэкенд ответил на обычный запрос.
        if (cycle !== this.probeCycle) return;

        if (isAlive) {
            this.reportSuccess();
            return;
        }
        if (this.state === 'suspected') {
            this.state = 'down';
            connectionStore.markDown(this.id);
        }
        this.probeTimer = setTimeout(
            () => void this.runProbe(cycle),
            CONNECTION_PROBE_INTERVAL_MS,
        );
    }

    /** Закончить цикл проверок: ни таймера, ни ждущих после него не остаётся. */
    private settle(isUp: boolean): void {
        this.state = 'up';
        this.probeCycle += 1;
        if (this.probeTimer !== null) clearTimeout(this.probeTimer);
        this.probeTimer = null;
        [...this.waiters].forEach(finish => finish(isUp));
    }
}
