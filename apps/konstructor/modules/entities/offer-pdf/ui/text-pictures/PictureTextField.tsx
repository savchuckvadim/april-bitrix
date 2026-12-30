'use client';

import type { ReactNode } from 'react';
import { BlurCommitInput, BlurCommitTextarea } from '@workspace/april-ui/fields';
import { Label } from '@workspace/ui/components/label';
import { pictureTagFits } from '../../lib/insert-picture-tag.util';
import { usePictureTextField } from './hooks/use-picture-text-field';
import { TextPicturePicker } from './TextPicturePicker';

export interface PictureTextFieldProps {
    id: string;
    label: string;
    value: string;
    onCommit: (value: string) => void;
    maxLength: number;
    placeholder: string;
    /** Сколько строк показать; не задано — поле в одну строку */
    rows?: number;
    /** Подсказка под полем */
    hint?: ReactNode;
}

/** Текстовое поле КП с кнопкой «Картинка»: её тег встаёт на место курсора */
export const PictureTextField = ({
    id,
    label,
    value,
    onCommit,
    maxLength,
    placeholder,
    rows,
    hint,
}: PictureTextFieldProps) => {
    const { fieldRef, handleFocus, insert, handleCloseAutoFocus } = usePictureTextField(onCommit);
    const field = { id, value, onCommit, maxLength, placeholder, ref: fieldRef, onFocus: handleFocus };
    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
                <Label htmlFor={id}>{label}</Label>
                <TextPicturePicker
                    fieldLabel={label}
                    fits={tag => pictureTagFits(value, tag, maxLength)}
                    onPick={insert}
                    onCloseAutoFocus={handleCloseAutoFocus}
                />
            </div>
            {rows ? <BlurCommitTextarea {...field} rows={rows} /> : <BlurCommitInput {...field} />}
            {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
        </div>
    );
};
