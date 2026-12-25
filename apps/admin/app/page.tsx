import { redirect } from 'next/navigation';

/** Корень админки — сразу на главную. */
export default function Page() {
    redirect('/dashboard');
}
