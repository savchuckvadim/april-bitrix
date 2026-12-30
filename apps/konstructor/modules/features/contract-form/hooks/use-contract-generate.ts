'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { runDocumentToDeal } from '@/modules/app/model/document-run.thunk';
import {
    commonContractBlocker,
    generateCommonContract,
    generateContract,
    selectCommonTemplateError,
    selectContractGenerate,
    selectVariantsUnknownNote,
    singleContractBlocker,
} from '@/modules/entities/contract-document';
import { useContractConfirm } from '@/modules/features/contract-confirm';
import { contractGenerateButtonState, type OneContractScope } from '../lib/contract-summary.util';

/** Чем различаются договор по открытой сборке и общий договор вариантов: проверкой и запросом. */
const CONTRACT_RUN = {
    single: { blockerOf: singleContractBlocker, generate: generateContract },
    common: { blockerOf: commonContractBlocker, generate: generateCommonContract },
} as const;

/**
 * «Сформировать договор»: окно подтверждения со сроком и суммой, по «ОК,
 * делаем» contract/generate, затем в Битриксе — уход в сделку (документ уже
 * в таймлайне, легаси window.top.location.replace); вне Битрикса — ссылка на
 * DOCX прямо на экране. Незаполненное не блокирует: пустые места договора
 * бэк заполняет прочерками; спецификацию кнопка ждёт. Общий договор на все
 * варианты идёт той же дорогой.
 */
export const useContractGenerate = (scope: OneContractScope) => {
    const dispatch = useAppDispatch();
    const generate = useAppSelector(selectContractGenerate);
    const blocker = useAppSelector(CONTRACT_RUN[scope].blockerOf);
    const templateError = useAppSelector(selectCommonTemplateError);
    const variantsNote = useAppSelector(selectVariantsUnknownNote);

    // экран загрузки на всё время, повторное нажатие не запускает второй документ
    const run = () =>
        dispatch(runDocumentToDeal('Формирую договор…', () => dispatch(CONTRACT_RUN[scope].generate())));
    const confirm = useContractConfirm({ scope }, () => void run());

    return {
        button: contractGenerateButtonState({ scope, blocker, isGenerating: generate.status === 'generating' }),
        /** Кнопка доступна, но проверить удалось не всё: шаблон общего договора или варианты сделки */
        warning: templateError ? `Шаблон договора: ${templateError}` : variantsNote,
        isDone: generate.status === 'done',
        error: generate.status === 'error' ? generate.error : null,
        link: generate.link,
        documentName: generate.documentName,
        savedToDisk: generate.savedToDisk,
        confirm,
    };
};
