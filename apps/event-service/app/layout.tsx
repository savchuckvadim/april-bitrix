import { Geist, Geist_Mono } from 'next/font/google';

import '@workspace/ui/globals.css';
import '@/style/print.css';
import '@/style/fonts.css';
import '@/style/event-deal.css';
import { ThemeInitScript } from '@workspace/theme';
import { BootPreloader } from '@workspace/april-ui/feedback';
import { Providers } from '@/components/providers';

const fontSans = Geist({
    subsets: ['latin'],
    variable: '--font-sans',
});

const fontMono = Geist_Mono({
    subsets: ['latin'],
    variable: '--font-mono',
});

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        // data-glass="off": рабочий фрейм открывают десятки раз за день, на
        // офисных ПК без видеоускорения размытие фона считает процессор и
        // тормозит весь Битрикс. Интерфейс минимальный — без стекла.
        <html lang="en" data-glass="off" suppressHydrationWarning>
            <body
                className={`${fontSans.variable} ${fontMono.variable} font-sans antialiased `}
            >
                <ThemeInitScript defaultTheme="light" glass="off" />
                {/* Заставка приходит с сервером и видна до загрузки скриптов.
                    Гасит её App, когда есть что показать. */}
                <BootPreloader />
                <Providers>{children}</Providers>
            </body>
        </html>
    );
}
