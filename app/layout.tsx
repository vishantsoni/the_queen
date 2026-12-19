import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Aurelia Atelier — The Queen Signature Studio',
  description:
    'Warm luxury beauty and bridal salon web experience with client booking, packages, affiliate portal, and admin suite.',
  openGraph: {
    title: 'Aurelia Atelier — The Queen Signature Studio',
    description:
      'Warm luxury beauty and bridal salon web experience with client booking, packages, affiliate portal, and admin suite.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-crisp-ivory text-royal-text font-body min-h-screen flex flex-col">
        {children}
      </body>
    </html>
  );
}
