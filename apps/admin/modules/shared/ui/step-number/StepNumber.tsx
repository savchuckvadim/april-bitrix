/** Номер шага в кружке — для карточек пошаговых памяток. */
export const StepNumber = ({ value }: { value: number }) => (
    <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full border text-xs">
        {value}
    </span>
);
