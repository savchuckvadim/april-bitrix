/** День из ISO 8601 в виде «16.12.2026»; не разобралась — пустая строка. Часовой пояс не двигает день. */
export const formatInvoiceDate = (iso: string | null | undefined): string => {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
    return match ? `${match[3]}.${match[2]}.${match[1]}` : '';
};
