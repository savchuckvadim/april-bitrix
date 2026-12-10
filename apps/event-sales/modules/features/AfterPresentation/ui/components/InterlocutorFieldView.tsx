'use client';

import { FC, useState } from 'react';
import { ExternalLink, Pencil, Plus } from 'lucide-react';
import { IconAction } from '@workspace/april-ui';
import { Button } from '@workspace/ui/components/button';
import { PRESENTATION_REPORT_TEXT } from '../../data/presentation-report.texts';
import {
    itemHintLines,
    itemLabel,
    itemPlaceholder,
} from '../../lib/check-presentation.format';
import type { CheckPresentationItem } from '../../type/check-presentation-type';
import { ReportFieldRow } from './ReportFieldRow';
import { ReportTextArea } from './ReportTextArea';

/** Контакт «С кем говорили» — то, что о нём нужно пункту. */
export interface InterlocutorContact {
    name: string;
    /** Должность из Битрикса; пусто — не заполнена. */
    post: string;
}

export interface InterlocutorFieldViewProps {
    item: CheckPresentationItem;
    /** id поля — уникальный для экземпляра формы. */
    fieldId: string;
    /** Должность в отчёте (как набрана). */
    value: string;
    isMissing: boolean;
    onChange: (text: string) => void;
    /** Выбранный контакт «С кем говорили»; нет — null. */
    contact: InterlocutorContact | null;
    /** Открыть контакт в Битриксе (слайдер карточки); нет контакта — нет кнопки. */
    onOpenContact?: () => void;
    /** Быстрое создание контакта «Звонков». */
    onCreateContact: () => void;
}

/**
 * Пункт «Собеседник» (поле «Должность собеседника», 10.12.2026):
 *
 * - контакт выбран и у него в Битриксе есть должность — строка «Имя ·
 *   Должность», она же уйдёт в отчёт; «✎» — правка значения в отчёте
 *   (поле открывается с этой должностью);
 * - контакта нет или должности у него нет — однострочное поле «Должность»;
 *   рядом «+ контакт» (создание контакта) — отправку оно не держит.
 *
 * У выбранного контакта — кнопка открыть его карточку в Битриксе. Вписанная
 * здесь должность при отправке ляжет и в контакт, если там пусто.
 */
export const InterlocutorFieldView: FC<InterlocutorFieldViewProps> = ({
    item,
    fieldId,
    value,
    isMissing,
    onChange,
    contact,
    onOpenContact,
    onCreateContact,
}) => {
    const [editing, setEditing] = useState(false);
    const typed = value.trim();
    const post = contact?.post ?? '';
    const showLine = Boolean(post) && !editing && (!typed || typed === post);

    const openButton = onOpenContact ? (
        <IconAction
            icon={ExternalLink}
            label={PRESENTATION_REPORT_TEXT.openContact}
            onClick={onOpenContact}
        />
    ) : null;

    if (contact && showLine) {
        return (
            <ReportFieldRow label={itemLabel(item)} hint={itemHintLines(item)}>
                <div className="flex min-h-9 min-w-0 items-center gap-1 text-sm">
                    <span className="min-w-0 truncate font-medium">
                        {contact.name}
                    </span>
                    <span aria-hidden className="text-muted-foreground">
                        ·
                    </span>
                    <span className="min-w-0 truncate">{post}</span>
                    <IconAction
                        icon={Pencil}
                        label={PRESENTATION_REPORT_TEXT.editPost}
                        onClick={() => {
                            if (!typed) onChange(post);
                            setEditing(true);
                        }}
                    />
                    {openButton}
                </div>
            </ReportFieldRow>
        );
    }

    return (
        <ReportFieldRow
            label={itemLabel(item)}
            htmlFor={fieldId}
            hint={itemHintLines(item)}
            isMissing={isMissing}
        >
            <div className="flex min-w-0 items-start gap-1">
                <ReportTextArea
                    id={fieldId}
                    value={value}
                    placeholder={
                        contact
                            ? `${itemPlaceholder(item)} · ${contact.name}`
                            : itemPlaceholder(item)
                    }
                    autoFocus={editing}
                    aria-invalid={isMissing}
                    className="flex-1"
                    onChange={e => onChange(e.target.value)}
                />
                {contact ? (
                    openButton
                ) : (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 shrink-0 gap-1 px-2 text-xs"
                        onClick={onCreateContact}
                    >
                        <Plus aria-hidden className="size-3.5" />
                        {PRESENTATION_REPORT_TEXT.addContact}
                    </Button>
                )}
            </div>
        </ReportFieldRow>
    );
};
