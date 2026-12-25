interface ProgressWaiter {
    target: number;
    timer: ReturnType<typeof setTimeout>;
    resolve: () => void;
}

/**
 * Ход отправок сделки для шага перед документом. У отправки две фазы:
 * «принята» — бэк ответил на POST deal-send (запись встала в его очередь);
 * «подтверждена» — слепок записан и опрос статуса записи дошёл до итога.
 * Документу нужна только первая: уход страницы в сделку очередь бэка не
 * обрывает, слепок документ пишет сам. Отправки нумеруются по порядку начала;
 * принятой считается и отправка, упавшая до ответа бэка, — ждать её больше
 * нечего. Отправку, которую уже не дождались за предел, следующий документ
 * снова не ждёт.
 */
export class DealSendProgress<Build> {
    private started = 0;
    private accepted = 0;
    /** Последняя начатая отправка, которую не дождались за предел */
    private abandoned = 0;
    private loops = 0;
    private build: Build | null = null;
    private readonly waiters = new Set<ProgressWaiter>();

    /** Идёт очередь отправок sendDeal (в том числе между отправкой и повтором по очереди). */
    get isRunning(): boolean {
        return this.loops > 0;
    }

    /** Номер последней начатой отправки. */
    get current(): number {
        return this.started;
    }

    /** Номер, который получит следующая отправка (запущенная сейчас или вставшая в очередь). */
    get next(): number {
        return this.started + 1;
    }

    /** С чем ушла последняя начатая отправка; очередь закончилась — null. */
    get sendingBuild(): Build | null {
        return this.build;
    }

    loopStarted(): void {
        this.loops += 1;
    }

    /** Очередь закончилась: отправки, которую кто-то ждёт, уже не будет. */
    loopEnded(): void {
        this.loops = Math.max(0, this.loops - 1);
        if (this.loops > 0) return;
        this.build = null;
        this.release(() => true);
    }

    /** Отправка началась: её номер. */
    begin(build: Build | null): number {
        this.started += 1;
        this.build = build;
        return this.started;
    }

    /** Отправка принята бэком или упала до этого. */
    settle(seq: number): void {
        this.accepted = Math.max(this.accepted, seq);
        this.release(waiter => waiter.target <= this.accepted);
    }

    /**
     * Ждёт, пока отправка `target` будет принята, но не дольше `limitMs`.
     * Начатую отправку, не дождавшись за предел, больше не ждут: зависший POST
     * не берёт с каждого следующего документа те же секунды.
     */
    wait(target: number, limitMs: number): Promise<void> {
        if (this.accepted >= target || this.abandoned >= target) return Promise.resolve();
        return new Promise(resolve => {
            const waiter: ProgressWaiter = {
                target,
                resolve,
                timer: setTimeout(() => {
                    this.waiters.delete(waiter);
                    // ещё не начатую (в очереди) не списываем: её POST впереди
                    this.abandoned = Math.max(this.abandoned, Math.min(target, this.started));
                    resolve();
                }, limitMs),
            };
            this.waiters.add(waiter);
        });
    }

    /** Чистый лист: отпускает всех ждущих и забывает номера (тесты, новая сессия). */
    reset(): void {
        this.release(() => true);
        this.started = 0;
        this.accepted = 0;
        this.abandoned = 0;
        this.loops = 0;
        this.build = null;
    }

    private release(match: (waiter: ProgressWaiter) => boolean): void {
        this.waiters.forEach(waiter => {
            if (!match(waiter)) return;
            this.waiters.delete(waiter);
            clearTimeout(waiter.timer);
            waiter.resolve();
        });
    }
}
