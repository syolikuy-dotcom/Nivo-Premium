import { useState } from 'react';
import { signInWithGoogle } from '@/lib/firebase';
import { safeNext } from '@/shared/api-client';
import { Alert } from './ui';

const G = (
  <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
    <path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
  </svg>
);

interface Props { label: string; mode?: 'login' | 'link'; next?: string }

export default function GoogleButton({ label, next = '' }: Props) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const handleClick = async () => {
    if (busy) return;
    setBusy(true);
    setErr('');
    try {
      const cred = await signInWithGoogle();
      const idToken = await cred.user.getIdToken(true);
      const res = await fetch('/api/auth/firebase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        credentials: 'same-origin',
        body: JSON.stringify({ next: next ? safeNext(next) : '' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || data?.error || 'Login Google gagal. Coba lagi.');
      }
      window.location.assign(data?.redirect || (next ? safeNext(next) : '/dashboard'));
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Login Google dibatalkan atau gagal.';
      if (/popup-closed-by-user|cancelled-popup-request/i.test(msg)) {
        setErr('Login Google dibatalkan.');
      } else {
        setErr(msg);
      }
      setBusy(false);
    }
  };

  return (
    <div>
      {err ? <Alert>{err}</Alert> : null}
      <button type="button" className="btn btn-line btn-google" onClick={handleClick} disabled={busy}>
        {G}
        <span>{busy ? 'Menghubungkan…' : label}</span>
      </button>
    </div>
  );
}

export function OrDivider() {
  return (
    <div className="or" role="separator">
      <span>atau</span>
    </div>
  );
}
