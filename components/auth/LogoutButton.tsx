'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import { Loader2, LogOutIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function LogoutButton({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const router = useRouter();
  const tc = useTranslations('Common');
  const [pending, setPending] = useState(false);

  const handleLogout = async () => {
    setPending(true);
    await supabase.auth.signOut();
    router.refresh(); // force la mise à jour des pages server (ProfilePage redirigera)
  };

  const styles =
    variant === 'dark'
      ? 'border-white/15 bg-white/5 text-slate-200 hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-300'
      : 'border-gray-200 bg-white text-gray-700 hover:border-red-200 hover:bg-red-50 hover:text-red-600';

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={pending}
      className={`inline-flex w-fit shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:cursor-wait disabled:opacity-60 ${styles}`}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOutIcon className="h-4 w-4" />}
      {tc('logout')}
    </button>
  );
}
