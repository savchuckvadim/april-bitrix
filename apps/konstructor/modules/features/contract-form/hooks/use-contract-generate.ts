'use client';

import { useAppDispatch, useAppSelector } from '@/modules/app/lib/hooks/redux';
import { runDocumentToDeal } from '@/modules/app/model/document-run.thunk';
import {
    contractGenerateBlocker,
    generateContract,
    selectContractGenerate,
} from '@/modules/entities/contract-document';
import { useContractConfirm } from '@/modules/features/contract-confirm';
import { contractGenerateButtonState } from '../lib/contract-summary.util';

const SINGLE_CONTRACT = { scope: 'single' } as const;

/**
 * «Сформировать договор»: окно подтверждения со сроком и суммой, по «ОК,
 * делаем» contract/generate, затем в Битриксе — уход в сделку (документ уже
 * в таймлайне, легаси window.top.location.replace); вне Битрикса — ссылка на
 * DOCX прямо на экране. Незаполненное не блокирует: пустые места договора
 * бэк заполняет прочерками.
 */
export const useContractGenerate = () => {
    const dispatch = useAppDispatch();
    const generate = useAppSelector(selectContractGenerate);
    const blocker = useAppSelector(contractGenerateBlocker);

    // экран загрузки на всё время, повторное нажатие не запускает второй документ
    const run = () =>
        dispatch(runDocumentToDeal('Формирую договор…', () => dispatch(generateContract())));
    const confirm = useContractConfirm(SINGLE_CONTRACT, () => void run());

    return {
        button: contractGenerateButtonState({
            scope: 'single',
            blocker,
            isGenerating: generate.status === 'generating',
            isFormLoading: false,
        }),
        isDone: generate.status === 'done',
        error: generate.status === 'error' ? generate.error : null,
        link: generate.link,
        documentName: generate.documentName,
        savedToDisk: generate.savedToDisk,
        confirm,
    };
};
