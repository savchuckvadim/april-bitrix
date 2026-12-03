'use client';

import { FC } from 'react';
import { GlassDialog } from '@workspace/april-ui/surfaces';
import {
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import { Button } from '@workspace/ui/components/button';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { send } from '@/modules/processes/event';
import { groupPreflightItems } from '@/modules/processes/event/lib/send-preflight-sections';
import { useSendPreflight } from '../../lib/hooks/use-send-preflight';
import { eventItemActions } from '../../model/EventItemSlice';
import { PreflightItemRow } from './PreflightItemRow';

/**
 * Окно не выше видимой области фрейма Битрикс24 (она ниже экрана): шапка и
 * кнопки всегда видны, прокручивается только середина. `dvh` — там, где
 * поддержан (видимая высота с учётом панелей браузера), иначе `vh`.
 */
const CARD_CLASS =
    'gap-4 overflow-hidden max-h-[calc(100vh-2rem)] supports-[height:100dvh]:max-h-[calc(100dvh-2rem)]';

/**
 * «Осталось заполнить» — окно у кнопки отправки.
 *
 * Валидация и раньше находила пустое, но сообщала у самих полей: поля
 * разбросаны по экрану, статус компании далеко от «Отправить», и нажатие
 * выглядело как «ничего не произошло». Здесь всё незаполненное собрано в
 * одном окне с РОДНЫМИ контролами — теми же, что в форме, значения общие.
 * Заполнил → «Отправить» в окне шлёт отчёт сразу, без второго захода.
 *
 * Середина — разделами («Планирование», «Отчёт и чек-лист», «Ещё перед
 * отправкой»; раскладка — `groupPreflightItems`), пустой раздел не
 * рисуется. Кнопки — внизу, вне прокрутки.
 *
 * Список пунктов — снимок на момент открытия (см. useSendPreflight):
 * заполненный помечается галочкой, но остаётся на месте. Пустой список окно
 * не закрывает само — закрывает отправка, чтобы не мигать.
 */
export const SendPreflightDialog: FC = () => {
    const dispatch = useAppDispatch();
    const isOpen = useAppSelector(s => s.eventItemMenu.isPreflightOpen);
    const inProgress = useAppSelector(s => s.preloader.inProgress);
    const preflight = useSendPreflight();
    const sections = groupPreflightItems(preflight.items);

    const close = () =>
        dispatch(eventItemActions.setPreflightOpen({ isOpen: false }));

    return (
        <GlassDialog
            open={isOpen}
            onOpenChange={open => {
                if (!open) close();
            }}
            size="sm"
            intensity="soft"
            cardClassName={CARD_CLASS}
        >
            <DialogHeader className="shrink-0">
                <DialogTitle>
                    {preflight.isReady
                        ? 'Всё заполнено'
                        : `Осталось заполнить: ${preflight.items.length}`}
                </DialogTitle>
                <DialogDescription>
                    {preflight.isReady
                        ? 'Можно отправлять.'
                        : 'Это те же поля, что в форме — заполните здесь, и отчёт уйдёт сразу.'}
                </DialogDescription>
            </DialogHeader>

            <div className="-mx-6 min-h-0 flex-1 space-y-5 overflow-x-hidden overflow-y-auto px-6">
                {sections.map(section => (
                    <section
                        key={section.id}
                        aria-label={section.title}
                        className="space-y-3"
                    >
                        <h3 className="border-b pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                            {section.title}
                        </h3>
                        {section.items.map(item => (
                            <PreflightItemRow
                                key={item.kind}
                                item={item}
                                isDone={preflight.doneKinds.has(item.kind)}
                            />
                        ))}
                    </section>
                ))}
            </div>

            <div className="flex shrink-0 flex-wrap justify-end gap-2">
                <Button variant="outline" onClick={close} disabled={inProgress}>
                    Вернуться к форме
                </Button>
                <Button
                    className="bg-action text-action-foreground hover:bg-action/90"
                    disabled={inProgress || !preflight.isReady}
                    onClick={() => dispatch(send())}
                >
                    {inProgress ? 'Отправка…' : 'Отправить'}
                </Button>
            </div>
        </GlassDialog>
    );
};
