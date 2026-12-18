import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

type Gate = { status: 'checking' | 'blocked' | 'allow' | 'enroll' } |
  { status: 'verify'; id: string; qr?: string };

export function SessionGate({ children }: { children: React.ReactNode }) {
  const { user, session, loading, profile, userRoles, signOut } = useAuth();
  const [gate, setGate] = useState<Gate>({ status: 'checking' });
  const [attempt, retry] = useState(0);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const owner = user?.id;
  const [checked, setChecked] = useState<{ token: string; owner: string; admin: boolean }>();
  const [delayed, setDelayed] = useState(false);
  const token = session?.access_token;
  const valid = !!owner && !!token && session?.user?.id === owner && userRoles.owner === owner &&
    !!user?.email_confirmed_at && profile?.id === owner && !profile?.is_deleted;
  const admin = userRoles.isAdmin || profile?.role === 'admin';
  const conflict = admin && (!userRoles.isAdmin || profile?.role !== 'admin' ||
    userRoles.roles.length !== 1 || userRoles.roles[0] !== 'admin');
  const generation = useRef(0);
  const current = checked?.token === token && checked?.owner === owner && checked?.admin === admin;
  const checking = loading || (valid && !conflict && (!current || gate.status === 'checking'));

  // A slow account or MFA check may offer a reload, never access to a protected route.
  useEffect(() => {
    setDelayed(false);
    if (!checking) return;
    const timer = window.setTimeout(() => setDelayed(true), 15000);
    return () => window.clearTimeout(timer);
  }, [checking, owner, token]);

  useEffect(() => {
    const activeGeneration = ++generation.current;
    setBusy(false);
    setMessage('');
    setCode('');
    if (!owner || !token || loading || !valid || conflict) {
      setGate({ status: 'blocked' });
      setChecked(undefined);
      return;
    }
    let cancelled = false;
    const finish = (value: Gate) => {
      if (cancelled) return;
      setChecked({ token, owner, admin });
      setGate(value);
    };
    setGate({ status: 'checking' });
    async function inspect() {
      const [assurance, factors, legacy] = await Promise.all([
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        supabase.auth.mfa.listFactors(),
        supabase.from('user_mfa').select('enabled').eq('user_id', owner!).maybeSingle()
      ]);
      if (assurance.error || factors.error || legacy.error) return finish({ status: 'blocked' });
      const verified = factors.data.totp.find(f => f.status === 'verified');
      // A previously elevated token can outlive a removed authenticator.
      if (assurance.data.currentLevel === 'aal2') {
        return finish({ status: !admin || verified ? 'allow' : 'blocked' });
      }
      if (verified) return finish({ status: 'verify', id: verified.id });
      // No silent fallback for older two-factor users or unsupported factors.
      if (legacy.data?.enabled || assurance.data.nextLevel === 'aal2') return finish({ status: 'blocked' });
      finish({ status: admin ? 'enroll' : 'allow' });
    }
    inspect().catch(() => finish({ status: 'blocked' }));
    return () => { cancelled = true; generation.current = activeGeneration + 1; };
  }, [owner, token, valid, admin, conflict, loading, attempt]);

  if (checking && delayed) return <main className="mx-auto max-w-md space-y-4 p-8">
    <h1 className="text-xl font-semibold">Sign-in is taking longer than usual</h1>
    <p role="alert">Check your connection and reload to verify your account. You do not need to register again.</p>
    <Button onClick={() => window.location.reload()}>Reload and try again</Button>
  </main>;
  if (loading) return <p role="status" className="p-8">Checking account...</p>;
  if (!user) return <>{children}</>;
  if (checking) return <p role="status" className="p-8">Checking sign-in...</p>;
  if (admin && window.location.origin !== 'https://clinibuilds.com') {
    return <main className="mx-auto max-w-md p-8 space-y-4">
      <p role="alert">Administrator sign-in is only available on the official Clinibuilds site.</p>
      <a href="https://clinibuilds.com/auth" className="underline">Open Clinibuilds sign-in</a>
      <Button onClick={() => void signOut()}>Sign out</Button>
    </main>;
  }
  if (valid && !conflict && current && gate.status === 'allow') return <>{children}</>;

  async function begin() {
    if (busy || !admin || conflict || !current || gate.status !== 'enroll') return;
    const request = generation.current;
    setBusy(true);
    setMessage('');
    try {
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', issuer: 'Clinibuilds' });
      if (request !== generation.current) return;
      if (error) throw error;
      setGate({ status: 'verify', id: data.id, qr: data.totp.qr_code });
    } catch {
      if (request === generation.current) setMessage('Could not begin setup. Retry or contact the project administrator.');
    } finally { if (request === generation.current) setBusy(false); }
  }

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    if (busy || conflict || !current || gate.status !== 'verify' || !/^\d{6}$/.test(code)) return;
    const request = generation.current;
    setBusy(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: gate.id, code });
      if (request !== generation.current) return;
      if (error) throw error;
      setGate({ status: 'checking' });
      retry(n => n + 1);
    } catch {
      if (request === generation.current) setMessage('Verification failed. Enter the latest code from your authenticator.');
    } finally {
      if (request === generation.current) {
        setCode('');
        setBusy(false);
      }
    }
  }
  return <main className="mx-auto max-w-md p-6 mt-12 space-y-5">
    <img src="/lovable-uploads/661de53b-e7ab-4711-97b0-ac4cf9c089f0.png" alt="Clinibuilds" className="h-12" />
    <h1 className="text-2xl font-bold">Secure sign-in</h1>
    {!valid || conflict || gate.status === 'blocked'
      ? <><p role="alert">We could not verify your account. Check your email or ask for account support.</p>
        <Button onClick={() => location.reload()}>Try again</Button></>
      : gate.status === 'enroll'
        ? <><p>Administrator access requires an authenticator app.</p>
          <Button disabled={busy} onClick={begin}>Set up authenticator</Button></>
        : gate.status === 'verify' && <form onSubmit={verify} className="space-y-4">
          {gate.qr && <><p>Scan this private QR code with your authenticator. Never share the code or a screenshot.</p>
            <img src={gate.qr} className="w-48" alt="Private authenticator setup" /></>}
          <label className="block">Authenticator code
            <input className="block border rounded-lg p-3 w-full" inputMode="numeric" autoComplete="one-time-code"
              required value={code} pattern="[0-9]{6}" maxLength={6} onChange={e => setCode(e.target.value)} />
          </label>
          <Button type="submit" disabled={busy}>Verify code</Button>
        </form>}
    {message && <p role="alert">{message}</p>}
    <Button variant="outline" onClick={() => void signOut()}>Sign out</Button>
  </main>;
}
