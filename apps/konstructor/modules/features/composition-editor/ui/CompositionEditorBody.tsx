'use client';

import type { ComponentType } from 'react';
import type { CompositionEditorState } from '../hooks/use-composition-editor';
import type { CompositionMessagesPlacement, CompositionViewMode } from '../model/types';
import { CompositionConsaltingBlock } from './CompositionConsaltingBlock';
import { CompositionLtOtherBlock } from './CompositionLtOtherBlock';
import { CompositionMessages } from './CompositionMessages';
import { CompositionNoticeBar } from './CompositionNoticeBar';
import { CompositionStarBlock } from './CompositionStarBlock';
import { RegionsDialog } from './RegionsDialog';
import { CompositionCardsView } from './views/CompositionCardsView';
import { CompositionClassicView } from './views/CompositionClassicView';
import { CompositionDenseView } from './views/CompositionDenseView';
import { CompositionFlatView } from './views/CompositionFlatView';
import { CompositionSummaryView } from './views/CompositionSummaryView';
import type { CompositionViewProps } from './views/types';

export interface CompositionEditorBodyProps {
    editor: CompositionEditorState;
    /**
     * Блок доп. пакетов LT. На «Ценах» у пакетов свои окна (+ Пакет LT,
     * строка пакета) — в наполнении Гаранта только его LT-чекбоксы.
     */
    showExtraLt?: boolean;
    /**
     * Где сообщения правил: `top` — строка оповещений фиксированной высоты до
     * списка блоков (экран «Комплект», вместе с подсказкой соответствия
     * комплекта); `bottom` (по умолчанию) — под списком, прилипают к низу
     * прокрутки (окна).
     */
    messagesPlacement?: CompositionMessagesPlacement;
}

const VIEWS: Record<CompositionViewMode, ComponentType<CompositionViewProps>> = {
    classic: CompositionClassicView,
    cards: CompositionCardsView,
    flat: CompositionFlatView,
    dense: CompositionDenseView,
    summary: CompositionSummaryView,
};

/**
 * Категории наполнения в выбранном пользователем виде, пакеты LT-other,
 * консалтинг и СТАР отдельными блоками. Академия привязана к количеству
 * товара, поэтому выбирается на шаге цен (features/academy-picker). Сообщения
 * правил на шаге «Комплект» стоят сверху в строке фиксированной высоты и не
 * двигают чекбоксы; в окнах — внизу, прижаты к низу области прокрутки. Одно тело для панели шага
 * «Комплект» и окна товара на «Ценах».
 */
export const CompositionEditorBody = ({
    editor,
    showExtraLt = true,
    messagesPlacement = 'bottom',
}: CompositionEditorBodyProps) => {
    const { composition } = editor;
    if (!composition) return null;
    const View = VIEWS[editor.view.mode];
    const onTop = messagesPlacement === 'top';

    return (
        <div className="flex flex-col gap-3">
            {onTop ? <CompositionNoticeBar editor={editor} /> : null}
            <View editor={editor} />
            {showExtraLt ? (
                <CompositionLtOtherBlock
                    composition={composition}
                    catalog={editor.catalog}
                    packets={editor.ltPackets}
                    onApply={editor.applyComposition}
                />
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2">
                <CompositionConsaltingBlock
                    composition={composition}
                    catalog={editor.catalog}
                    onApply={editor.applyComposition}
                />
                <CompositionStarBlock
                    composition={composition}
                    catalog={editor.catalog}
                    locked={editor.starLocked}
                    onApply={editor.applyComposition}
                />
            </div>
            {onTop ? null : <CompositionMessages {...editor.messages} hint={editor.complectFit.text} />}
            {editor.regions.open ? <RegionsDialog editor={editor} /> : null}
        </div>
    );
};
