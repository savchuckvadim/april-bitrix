'use client';

import { Button } from '@workspace/ui/components/button';
import { Checkbox } from '@workspace/ui/components/checkbox';
import { APP_SETTINGS_TEXT } from '../../../consts/app-settings.const';
import {
    formatSettingList,
    parseSettingList,
    pickedSettingCodes,
} from '../../../lib/setting-list';
import type {
    PortalAppSettingOption,
    PortalAppSettingValue,
} from '../../../model';

interface AppSettingListFieldProps {
    /** Справочник допустимых кодов — его отдаёт бэк вместе с настройкой. */
    options: PortalAppSettingOption[];
    /** Дефолт кода: он отмечен, пока ключ на портале не задан. */
    defaultValue: unknown;
    /** Текущее действующее значение: CSV кодов либо `null`. */
    value: PortalAppSettingValue;
    onChange: (value: PortalAppSettingValue) => void;
}

/**
 * Настройка-список: выбор из справочника, а не строка через запятую.
 *
 * Бэк помечает такую настройку `isList` и присылает `options`. Без этого
 * поля владелец набирал бы коды типов события руками — и опечатка молча
 * превращалась бы в «выключено ничего»: коды не из реестра бэк при чтении
 * выбрасывает.
 */
export const AppSettingListField = ({
    options,
    defaultValue,
    value,
    onChange,
}: AppSettingListFieldProps) => {
    const current = pickedSettingCodes(value, defaultValue);
    const picked = new Set(current);

    // Коды, которых нет в справочнике, сохраняются как есть: их мог
    // поставить прежний релиз бэка, и стирать их отметкой соседнего
    // значения — молчаливая правка чужого выбора.
    const toggle = (code: string, isPicked: boolean) => {
        const rest = current.filter(item => item !== code);
        onChange(
            formatSettingList(isPicked ? [...rest, code] : rest, defaultValue),
        );
    };

    // У списка с непустым дефолтом снять отметки мало: это выбор «ничего».
    const canReset =
        value !== null && parseSettingList(defaultValue).length > 0;

    return (
        <div className="flex flex-wrap gap-x-4 gap-y-2">
            {options.map(option => (
                <label
                    key={option.code}
                    className="flex items-center gap-2 text-sm"
                >
                    <Checkbox
                        checked={picked.has(option.code)}
                        onCheckedChange={checked =>
                            toggle(option.code, checked === true)
                        }
                    />
                    {option.name}
                </label>
            ))}
            {canReset ? (
                <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs"
                    title={APP_SETTINGS_TEXT.resetToDefault}
                    onClick={() => onChange(null)}
                >
                    ⟲
                </Button>
            ) : null}
        </div>
    );
};
