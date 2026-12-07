import type {
    CallPageCallDto as CallPageCallResponseDto,
    CallPageCheckpointDto as CallPageCheckpointResponseDto,
    CallPageDto as CallPageResponseDto,
    CallPageFactDto as CallPageFactResponseDto,
    CallPageHighlightDto as CallPageHighlightResponseDto,
    CallPageMethodologyDto as CallPageMethodologyResponseDto,
    CallPageSectionDto as CallPageSectionResponseDto,
    CallPageSegmentDto as CallPageSegmentResponseDto,
} from '@workspace/nest-kpi-report-sales-api';

export type {
    CallPageObjectionDto,
    CallPageScoreDto,
} from '@workspace/nest-kpi-report-sales-api';

/** Окраска пункта методики с сервера: хорошо, плохо или просто сведение. */
export const CALL_PAGE_CHECKPOINT_TONES = ['good', 'bad', 'neutral'] as const;
export type CallPageCheckpointTone = (typeof CALL_PAGE_CHECKPOINT_TONES)[number];

/** Вид пункта методики: проверка «менеджер сделал» или ошибка «менеджер допустил». */
export const CALL_PAGE_CHECKPOINT_KINDS = ['check', 'error'] as const;
export type CallPageCheckpointKind = (typeof CALL_PAGE_CHECKPOINT_KINDS)[number];

/** Чьи слова подтверждают пункт: менеджера или клиента. */
export const CALL_PAGE_CHECKPOINT_SUBJECTS = ['manager', 'client'] as const;
export type CallPageCheckpointSubject = (typeof CALL_PAGE_CHECKPOINT_SUBJECTS)[number];

/**
 * Поля пункта, которых клиент API ещё не знает: вид, чьи слова и надёжность
 * вердикта сервер уже присылает, группу и бейдж — по контракту блока цели.
 * Нет поля — значение по умолчанию: проверка, о менеджере, проверен, не
 * спорный, без группы и без бейджа.
 *
 * УДАЛИТЬ после перегенерации клиента API (когда `CallPageCheckpointDto` из
 * `@workspace/nest-kpi-report-sales-api` получит эти поля).
 */
interface CallPageCheckpointExtension {
    /** Вид пункта; есть только у ошибки. У ошибки `done` — ошибка допущена. */
    kind?: CallPageCheckpointKind;
    /** Чьи слова подтверждают пункт; есть только у пункта о клиенте. */
    subject?: CallPageCheckpointSubject;
    /** Не проверен из-за сбоя запроса к модели. */
    unchecked?: true;
    /** Вердикт «выполнен» спорный: не засчитывается и не штрафует. */
    disputed?: true;
    /** Пункт-правило не оценён: его условие — спорный пункт. */
    dependsOnDisputed?: true;
    /** Код группы пункта; название группы — в `groups` методики. */
    group?: string;
    /** Короткое название пункта для плашки. */
    badge?: string;
}

/**
 * Пункт методики. Поля, которых клиент API ещё не знает, читаются только
 * через этот тип: `tone` — окраска строки (придёт со следующим релизом бэка;
 * нет поля или оно незнакомое — окраска по статусу, как раньше),
 * `statusTitle` — статус словами (может прийти пустым).
 */
export type CallPageCheckpointDto = Omit<CallPageCheckpointResponseDto, 'statusTitle'> & {
    statusTitle?: string | null;
    tone?: CallPageCheckpointTone | null;
} & CallPageCheckpointExtension;

/** Группа пунктов методики; `title` null — у группы нет названия. */
export interface CallPageMethodologyGroupDto {
    code: string;
    title: string | null;
}

/** Окраска цели целиком: достигнут старший уровень, младший, не достигнута, не определить. */
export const CALL_PAGE_GOAL_TONES = ['good', 'warn', 'bad', 'neutral'] as const;
export type CallPageGoalTone = (typeof CALL_PAGE_GOAL_TONES)[number];

/** Критерий уровня цели: пункт методики, от которого зависит уровень. */
export interface CallPageGoalCriterionDto {
    title: string;
    /** true — выполнен; false — не выполнен; null — не определить. */
    met: boolean | null;
    tone: CallPageCheckpointTone;
    quote: string | null;
    /** Тот же id подсветки, что у строки этого пункта в списке пунктов. */
    highlightId: string | null;
    /** Этот критерий — главный прокол. */
    mainFailure: boolean;
}

/** Уровень цели: «Цель-максимум», «Цель-минимум». */
export interface CallPageGoalLevelDto {
    code: string;
    title: string;
    /** Уровень словами клиента; null — текста нет. */
    text: string | null;
    achieved: boolean | null;
    tone: CallPageCheckpointTone;
    /** «достигнута» | «не достигнута» | «не определить». */
    statusTitle: string;
    /** Сколько критериев выполнено; null — число выключено видом разбора портала. */
    met: number | null;
    /** Сколько критериев всего; null — то же. */
    total: number | null;
    criteria: CallPageGoalCriterionDto[];
}

/** Причина главного прокола: «за счёт чего». */
export interface CallPageGoalCauseDto {
    text: string;
    quote: string | null;
    highlightId: string | null;
}

/** Главный прокол цели. */
export interface CallPageGoalFailureDto {
    /** Код уровня из `levels`, к которому относится прокол. */
    levelCode: string;
    levelTitle: string;
    text: string;
    /** Причины по порядку, первая — первопричина. */
    causes: CallPageGoalCauseDto[];
    /** Ошибок менеджера по методике не найдено: критерий не выполнен по обстоятельствам клиента. */
    circumstances: boolean;
}

/** Блок цели методики: достигнута ли цель, критерии уровней, главный прокол. */
export interface CallPageGoalDto {
    title: string;
    tone: CallPageGoalTone;
    statusTitle: string;
    /** Уровни от старшего к младшему. */
    levels: CallPageGoalLevelDto[];
    mainFailure: CallPageGoalFailureDto | null;
}

/**
 * Поля методики, которых клиент API ещё не знает: группы пунктов и блок
 * цели. Старые разборы и методики без целей и групп их не присылают.
 *
 * УДАЛИТЬ после перегенерации клиента API.
 */
interface CallPageMethodologyGoalExtension {
    /** Группы в порядке первого появления пунктов; нет пунктов с группой — поля нет. */
    groups?: CallPageMethodologyGroupDto[];
    /** Блок цели; есть, только когда у типа звонка заведена цель. */
    goal?: CallPageGoalDto;
}

/**
 * Проверка по методике. Числа сводки бывают null: вид разбора портала
 * выключил «число в итоге по методике» (клиент API этого ещё не знает).
 */
export type CallPageMethodologyDto = Omit<
    CallPageMethodologyResponseDto,
    'checkpointsDone' | 'checkpointsTotal' | 'checkpoints'
> & {
    checkpointsDone: number | null;
    checkpointsTotal: number | null;
    checkpoints: CallPageCheckpointDto[];
} & CallPageMethodologyGoalExtension;

/**
 * Ссылка места разбора на подсветку в расшифровке. Поле необязательное:
 * старый сервер его не отдаёт — тогда кнопки «Показать в разговоре» нет.
 */
interface CallPageHighlightLink {
    highlightId?: string | null;
}

/**
 * Поле `lines` строки итогов, которого клиент API ещё не знает. У чек-листов
 * «Хвост» и «5К» там строки текста по порядку, у каждой свой тон: первая —
 * «выполнен» / «не выполнен», дальше пункты, в конце может быть «ИТОГ: …».
 * У остальных строк, у старого сервера и при нераспознанном тексте поля нет
 * или оно пустое — тогда рисуется `value` целиком одним цветом строки.
 *
 * УДАЛИТЬ после перегенерации клиента API (когда `CallPageFactDto` из
 * `@workspace/nest-kpi-report-sales-api` получит `lines`): убрать этот
 * интерфейс и его вхождение в `CallPageFactDto` ниже. Остальной код ничего не
 * потеряет: поле читается через `factLinesOf`, а тип строки берётся из
 * `CallPageFactDto['lines']`.
 */
interface CallPageFactLinesExtension {
    lines?: { text: string; tone: CallPageTone }[] | null;
}

/**
 * Строка «Итогов разговора»; у потребностей, показа, цены и шага — подсветка,
 * у чек-листов — строки со своим тоном (`lines`).
 */
export type CallPageFactDto = CallPageFactResponseDto &
    CallPageHighlightLink &
    CallPageFactLinesExtension;

/** Раздел разбора; подсветка — найденная в расшифровке цитата «как было». */
export type CallPageSectionDto = CallPageSectionResponseDto &
    CallPageHighlightLink;

/**
 * Одна запись разговора из нескольких записей: связь прервалась, менеджер
 * перезвонил. Ось разговора общая: записи идут подряд от 0 до длительности
 * разговора, пауза между звонками в ось не входит.
 */
export interface CallPageConversationRecord {
    /** Порядковый номер записи в разговоре, с 1. */
    order: number;
    /** Когда началась запись (ISO 8601); null — время неизвестно. */
    startedAt: string | null;
    /** Длительность записи, секунд. */
    durationSec: number;
    /** С какой секунды общей оси начинается запись. */
    offsetSec: number;
    /**
     * Сколько секунд прошло между концом прошлой записи и началом этой; null —
     * у первой записи и при неизвестном времени.
     */
    gapSec: number | null;
    /** Есть ли у записи звук. */
    hasAudio: boolean;
}

/** Разговор из нескольких записей; у обычного звонка поля нет. */
export interface CallPageConversation {
    /**
     * Порядковый номер ранней записи, по ссылке на которую пришли; иначе null.
     */
    openedRecord: number | null;
    records: CallPageConversationRecord[];
}

/**
 * Место в разговоре из нескольких записей: у реплики и у подсветки. Секунды
 * `startSec` / `endSec` — на общей оси разговора, а `recordStartSec` — от
 * начала самой записи. Нет полей — обычный звонок.
 */
interface CallPageRecordPlace {
    /** Порядковый номер записи, в которой это место. */
    record?: number;
    /** Секунда от начала этой записи. */
    recordStartSec?: number;
}

/**
 * Поля шапки, которых бэк страницы звонка ещё не присылает (в списке
 * разборов они есть под теми же именами): номер разбора и клиент. Нет поля
 * — в шапке его нет.
 *
 * УДАЛИТЬ после того, как бэк начнёт их отдавать и клиент API
 * перегенерируют.
 */
interface CallPageCallHeaderExtension {
    /** Номер разбора (расшифровки) — тот, что в списке разборов. */
    transcriptionId?: string | number | null;
    /** Клиент: компания или имя из CRM. */
    client?: string | null;
}

/** Шапка страницы; `conversation` есть только у разговора из нескольких записей. */
export type CallPageCallDto = CallPageCallResponseDto &
    CallPageCallHeaderExtension & {
        conversation?: CallPageConversation;
    };

/** Реплика расшифровки; у разговора из нескольких записей — с номером записи. */
export type CallPageSegmentDto = CallPageSegmentResponseDto &
    CallPageRecordPlace;

/** Место разбора; у разговора из нескольких записей — с номером записи. */
export type CallPageHighlightDto = CallPageHighlightResponseDto &
    CallPageRecordPlace;

/** Ответ страницы звонка с полями, которых может не быть у старого сервера. */
export interface CallPageDto
    extends Omit<
        CallPageResponseDto,
        'call' | 'facts' | 'sections' | 'transcript' | 'highlights' | 'methodology'
    > {
    call: CallPageCallDto;
    methodology: CallPageMethodologyDto | null;
    facts: CallPageFactDto[];
    sections: CallPageSectionDto[];
    transcript: CallPageSegmentDto[];
    highlights: CallPageHighlightDto[];
    /** Подсветки разделов разбора: бейджами над расшифровкой не выводятся. */
    sectionHighlights?: CallPageHighlightDto[];
    /**
     * Вид разбора портала: что сервер скрыл (оценки, общий разбор, чек-листы,
     * рекомендации, число в сводке методики). Старый сервер поля не присылает.
     * Значение сырое — читать только через resolveCallView (entities/call-view).
     */
    view?: unknown;
}

/** Окраска значения: good, bad, warn или neutral. */
export type CallPageTone = CallPageHighlightDto['tone'];

/** Вид подсветки: ошибка менеджера, возражение, риск, методика, сбой, цена. */
export type CallPageHighlightKind = CallPageHighlightDto['kind'];

/** Кто говорит в реплике: менеджер или клиент. */
export type CallPageSpeaker = NonNullable<CallPageSegmentDto['speaker']>;

/** Подсветки одного вида — один бейдж над расшифровкой. */
export interface CallPageHighlightGroup {
    kind: CallPageHighlightKind;
    title: string;
    /** Самая «тревожная» окраска среди подсветок группы. */
    tone: CallPageTone;
    items: CallPageHighlightDto[];
}

/** Что сейчас выделено в расшифровке: вид целиком или одна подсветка. */
export interface CallPageSelection {
    kind: CallPageHighlightKind | null;
    highlightId: string | null;
}

/** Ячейка сводки оценок под шапкой: общая оценка или оценка раздела. */
export interface CallPageScoreCell {
    key: string;
    title: string;
    score: number | null;
    /** Куда прокрутить по нажатию (id раздела на странице); null — некуда. */
    anchorId: string | null;
}
