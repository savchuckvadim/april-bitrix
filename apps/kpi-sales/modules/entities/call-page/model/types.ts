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

/**
 * Пункт методики. Поля, которых клиент API ещё не знает, читаются только
 * через этот тип: `tone` — окраска строки (придёт со следующим релизом бэка;
 * нет поля или оно незнакомое — окраска по статусу, как раньше),
 * `statusTitle` — статус словами (может прийти пустым).
 */
export type CallPageCheckpointDto = Omit<CallPageCheckpointResponseDto, 'statusTitle'> & {
    statusTitle?: string | null;
    tone?: CallPageCheckpointTone | null;
};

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
};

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

/** Шапка страницы; `conversation` есть только у разговора из нескольких записей. */
export type CallPageCallDto = CallPageCallResponseDto & {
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
