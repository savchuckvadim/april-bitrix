'use client';

import { Input } from '@workspace/ui/components/input';
import { Label } from '@workspace/ui/components/label';
import { Button } from '@workspace/ui/components/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@workspace/ui/components/select';
import { APP_SETTINGS_TEXT } from '../../../consts/app-settings.const';
import { settingAnchorId } from '../../../lib/settings-view';
import {
    PORTAL_APP_SETTING_EDITOR,
    type PortalAppSettingDescriptor,
    type PortalAppSettingValue,
} from '../../../model';
import { bitrixFieldEntityOf } from '../../../lib/setting-bitrix-fields';
import { isBitrixGroupsPick } from '../../../lib/setting-bitrix-groups';
import { dealStagePickModeOf } from '../../../lib/setting-deal-stages';
import { isEmployeePick } from '../../../lib/setting-employees';
import { AppSettingBitrixFieldsField } from './AppSettingBitrixFieldsField';
import { AppSettingBitrixGroupsField } from './AppSettingBitrixGroupsField';
import { AppSettingChoiceField } from './AppSettingChoiceField';
import { AppSettingDealStagesField } from './AppSettingDealStagesField';
import { AppSettingEmployeeField } from './AppSettingEmployeeField';
import { AppSettingEventTagsField } from './AppSettingEventTagsField';
import { AppSettingJsonField } from './AppSettingJsonField';
import { AppSettingListField } from './AppSettingListField';
import { AppSettingUsage } from './AppSettingRelations';

interface AppSettingFieldProps {
    descriptor: PortalAppSettingDescriptor;
    /** Черновик формы: undefined = не менялось, null = сброс на дефолт. */
    draft: PortalAppSettingValue | undefined;
    onChange: (value: PortalAppSettingValue) => void;
    /**
     * Портал — для ссылок на хуки и PBX-поля настройки. Не передан (поле
     * встроено в карточку хука) — связи не показываются: там они и так видны.
     */
    portalId?: number;
    /** Отказ сервера по этой настройке при последнем сохранении. */
    serverError?: string | null;
}

/** Трёхсостояние булевой настройки (Radix Select не терпит ''). */
type BoolTriState = 'default' | 'on' | 'off';

const toTriState = (value: PortalAppSettingValue | undefined): BoolTriState =>
    value === null || value === undefined ? 'default' : value ? 'on' : 'off';

/**
 * Одно поле настройки: тип берётся из дескриптора бэка (boolean —
 * трёхсостоянный селект, `options` — выбор из справочника (список или одно
 * значение), number/string — input с плейсхолдером дефолта).
 * Пустой input и «По умолчанию» = null → бэк сбрасывает ключ на дефолт.
 */
/** Generated-тип value/default шире рантайма — нормализуем к скалярам. */
const normalizeValue = (raw: unknown): PortalAppSettingValue =>
    typeof raw === 'boolean' ||
    typeof raw === 'number' ||
    typeof raw === 'string'
        ? raw
        : null;

export const AppSettingField = ({
    descriptor,
    draft,
    onChange,
    portalId,
    serverError,
}: AppSettingFieldProps) => {
    // Текущее отображаемое значение: черновик приоритетнее сохранённого.
    const effective =
        draft !== undefined ? draft : normalizeValue(descriptor.value);
    /**
     * «Настроено» = ключ реально лежит в JSON портала.
     *
     * Признак приходит с бэка отдельным полем `stored` — тем самым, что
     * фрейм получает списком `storedKeys`. По значению это не вычисляется:
     * заданное на портале значение может совпасть с дефолтом кода, и
     * «настроено» пропало бы с экрана, хотя ключ никуда не делся.
     * Несохранённый черновик считается по себе: `null` в нём — это и есть
     * «сбросить на дефолт».
     *
     * Запасной путь для СТАРОГО бэка, где поля `stored` ещё нет: прежняя
     * эвристика по значению. Без него все настройки портала разом стали бы
     * «по умолчанию», хотя владелец их задавал. Убрать вместе с ветками
     * старого бэка во фрейме, когда обновятся все стенды.
     */
    const isCustomized =
        draft !== undefined
            ? draft !== null
            : (descriptor.stored ?? descriptor.value !== null);
    // Выбор полей портала (`bitrix-*-fields`) — свой виджет, не сотрудники.
    const fieldEntity = bitrixFieldEntityOf(descriptor.pick);
    // То же для стадий воронки (`bitrix-deal-stage[s]`).
    const stageMode = dealStagePickModeOf(descriptor.pick);

    return (
        // id — якорь `#setting-<код>` для ссылок путеводителя и хуков.
        <div id={settingAnchorId(descriptor.code)} className="scroll-mt-4 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
                <Label>{descriptor.name}</Label>
                <code
                    className="select-all rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground"
                    title={APP_SETTINGS_TEXT.copyCodeHint}
                >
                    {descriptor.code}
                </code>
                <span
                    className={
                        isCustomized
                            ? 'rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-600'
                            : 'rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground'
                    }
                >
                    {isCustomized ? 'настроено' : 'по умолчанию'}
                </span>
            </div>

            {descriptor.editor === PORTAL_APP_SETTING_EDITOR.eventTags &&
            portalId !== undefined ? (
                /* Каталог признаков: форма строк и вкладка «JSON» над одним
                   значением; коды сохранённых признаков заперты. */
                <AppSettingEventTagsField
                    portalId={portalId}
                    value={effective}
                    savedValue={normalizeValue(descriptor.value)}
                    onChange={onChange}
                    serverError={serverError}
                />
            ) : descriptor.editor ? (
                /* Значение-JSON: редактор на всю ширину с проверкой на лету
                   вместо однострочного поля. Без портала (карточка хука)
                   каталог признаков тоже правится здесь — JSON'ом. */
                <AppSettingJsonField
                    value={effective}
                    onChange={onChange}
                    serverError={serverError}
                />
            ) : fieldEntity && portalId !== undefined ? (
                /* Поля портала: выбор из живых полей сущности вместо
                   UF-имён руками. */
                <AppSettingBitrixFieldsField
                    portalId={portalId}
                    entity={fieldEntity}
                    value={effective}
                    onChange={onChange}
                />
            ) : stageMode && portalId !== undefined ? (
                /* Стадии воронки: выбор из живых стадий портала
                   вместо кода стадии руками. */
                <AppSettingDealStagesField
                    portalId={portalId}
                    mode={stageMode}
                    value={effective}
                    onChange={onChange}
                />
            ) : isBitrixGroupsPick(descriptor.pick) &&
              portalId !== undefined ? (
                /* Рабочие группы портала: выбор по названию вместо
                   номеров групп руками. */
                <AppSettingBitrixGroupsField
                    portalId={portalId}
                    value={effective}
                    onChange={onChange}
                />
            ) : isEmployeePick(descriptor.pick) && portalId !== undefined ? (
                /* Сотрудники портала: выбор из списка с должностью и
                   отделом вместо Bitrix-id цифрами. */
                <AppSettingEmployeeField
                    portalId={portalId}
                    descriptor={descriptor}
                    value={effective}
                    onChange={onChange}
                />
            ) : descriptor.isList && descriptor.options?.length ? (
                /* Настройка-список: коды берутся из справочника бэка, а не
                   набираются руками — опечатка в CSV молча означала бы
                   «ничего не выбрано». */
                <AppSettingListField
                    options={descriptor.options}
                    defaultValue={descriptor.default}
                    value={effective}
                    onChange={onChange}
                />
            ) : descriptor.options?.length ? (
                /* Одно значение из справочника: свободный ввод кода здесь
                   тоже ловушка — потребитель отбросит опечатку как дефолт. */
                <AppSettingChoiceField
                    options={descriptor.options}
                    defaultValue={descriptor.default}
                    value={effective}
                    onChange={onChange}
                />
            ) : descriptor.type === 'boolean' ? (
                <Select
                    value={toTriState(effective)}
                    onValueChange={state =>
                        onChange(state === 'default' ? null : state === 'on')
                    }
                >
                    <SelectTrigger className="w-56">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="default">
                            {APP_SETTINGS_TEXT.defaultHint} (
                            {descriptor.default ? 'вкл' : 'выкл'})
                        </SelectItem>
                        <SelectItem value="on">Включено</SelectItem>
                        <SelectItem value="off">Выключено</SelectItem>
                    </SelectContent>
                </Select>
            ) : (
                <div className="flex items-center gap-2">
                    <Input
                        className="w-56"
                        inputMode={
                            descriptor.type === 'number' ? 'numeric' : 'text'
                        }
                        placeholder={`${APP_SETTINGS_TEXT.defaultHint}: ${String(descriptor.default)}`}
                        value={effective === null ? '' : String(effective)}
                        onChange={event => {
                            const raw = event.target.value;
                            if (raw === '') {
                                onChange(null);
                                return;
                            }
                            onChange(
                                descriptor.type === 'number'
                                    ? Number(raw)
                                    : raw,
                            );
                        }}
                    />
                    {effective !== null && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-xs"
                            title={APP_SETTINGS_TEXT.resetToDefault}
                            onClick={() => onChange(null)}
                        >
                            ⟲
                        </Button>
                    )}
                </div>
            )}

            <p className="text-sm text-muted-foreground">
                {descriptor.description}
            </p>
            {portalId !== undefined && (
                <AppSettingUsage portalId={portalId} hooks={descriptor.hooks} />
            )}
        </div>
    );
};
