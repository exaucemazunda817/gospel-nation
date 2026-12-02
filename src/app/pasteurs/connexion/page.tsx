import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import AdminLoginForm from '@/components/AdminLoginForm';

export const metadata: Metadata = {
  title: 'Espace pasteurs',
  robots: { index: false, follow: false }
};

export default function PastorsLoginPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12 sm:px-6">
      <div className="mb-8 flex flex-col items-center text-center">
        <Image
          src="/logo-gospel-nation.png"
          alt="Logo Gospel Nation"
          width={72}
          height={72}
          className="gn-logo-shadow h-16 w-16 object-contain"
        />
        <h1 className="mt-4 text-xl font-extrabold text-gn-cream">Espace pasteurs</h1>
        <p className="mt-1 text-sm text-gn-cream/70">Rendez-vous d&apos;entretien et de suivi</p>
      </div>
      <div className="rounded-2xl border border-black/10 bg-white p-6 shadow-sm">
        <AdminLoginForm endpoint="/api/pasteurs/login" redirectTo="/pasteurs" />
      </div>
      <Link
        href="/"
        className="mx-auto mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-full border border-gn-cream/30 px-4 text-sm font-semibold text-gn-cream transition-colors hover:border-gn-gold hover:text-gn-gold"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M19 12H5M11 6l-6 6 6 6" />
        </svg>
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}
