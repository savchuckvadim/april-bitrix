'use client';

import { FC } from 'react';
import { GlassDialog } from '@workspace/april-ui/surfaces';
import {
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@workspace/ui/components/dialog';
import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { send } from '@/modules/processes/event';
import {
    groupPreflightItems,
    preflightDialogLayout,
} from '@/modules/processes/event/lib/send-preflight-sections';
import { useSendPreflight } from '../../lib/hooks/use-send-preflight';
import { eventItemActions } from '../../model/EventItemSlice';
import {
    PREFLIGHT_CARD_CLASS,
    PREFLIGHT_DIALOG_CLASS,
} from './preflight-dialog-style';
import { PreflightDialogBody } from './PreflightDialogBody';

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
 * отправкой»; раскладка — `groupPreflightItems`), колонками рядом; пустой
 * раздел не рисуется, ширина окна — по числу колонок
 * (`preflightDialogLayout`). Кнопки — внизу, вне прокрутки
 * (`PreflightDialogBody`).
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
    const layout = preflightDialogLayout(sections);
    // Заголовок считает НЕзаполненное: снимок пунктов не сжимается, и
    // «Осталось: 3» при одном пустом поле путал (08.12.2026).
    const remaining = preflight.items.filter(
        item => !preflight.doneKinds.has(item.kind),
    ).length;

    const close = () =>
        dispatch(eventItemActions.setPreflightOpen({ isOpen: false }));

    return (
        <GlassDialog
            open={isOpen}
            onOpenChange={open => {
                if (!open) close();
            }}
            size={layout.size}
            intensity="soft"
            className={PREFLIGHT_DIALOG_CLASS}
            cardClassName={PREFLIGHT_CARD_CLASS}
        >
            <DialogHeader className="shrink-0">
                <DialogTitle>
                    {preflight.isReady
                        ? 'Всё заполнено'
                        : `Осталось заполнить: ${remaining}`}
                </DialogTitle>
                <DialogDescription>
                    {preflight.isReady
                        ? 'Можно отправлять.'
                        : 'Это те же поля, что в форме — заполните здесь, и отчёт уйдёт сразу.'}
                </DialogDescription>
            </DialogHeader>

            <PreflightDialogBody
                sections={sections}
                columns={layout.columns}
                wideSection={layout.wideSection}
                doneKinds={preflight.doneKinds}
                isReady={preflight.isReady}
                inProgress={inProgress}
                onClose={close}
                onSend={() => dispatch(send())}
            />
        </GlassDialog>
    );
};
