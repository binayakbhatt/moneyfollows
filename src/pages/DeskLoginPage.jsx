/**
 * Unlisted Admin Sign-In Page (/desk-login and /admin).
 * Marked noindex/nofollow so search engines and AI crawlers ignore it.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { authenticateAdmin, isRemoteApiConfigured } from '@/services/api';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function DeskLoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [passcode, setPasscode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const remoteConfigured = isRemoteApiConfigured();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      await authenticateAdmin(username, passcode);
      navigate('/desk/catalog', { replace: true });
    } catch (err) {
      setErrorMsg(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#082B26] px-4 py-12">
      <SeoHead title="Admin Console — Sign In" path="/desk-login" noIndex />

      <Card className="w-full max-w-md border-[#184B42] bg-[#0B3B34] text-[#FAF7EE] shadow-2xl">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F2B134]/15 text-[#F2B134]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </div>
          <CardTitle className="text-xl text-[#FAF7EE]">moneyfollows.com Admin</CardTitle>
          <p className="text-xs text-[#CFE0DA]">
            Manage schemes, quarterly rates, and strategy blog guides.
          </p>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="desk-user"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#CFE0DA]"
              >
                Operator ID
              </label>
              <input
                id="desk-user"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl border border-[#1E594F] bg-[#082B26] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#F2B134] focus:outline-none"
                placeholder="admin"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="desk-pass"
                className="block text-[11px] font-bold uppercase tracking-wider text-[#CFE0DA]"
              >
                Passcode
              </label>
              <input
                id="desk-pass"
                type="password"
                autoComplete="current-password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full rounded-xl border border-[#1E594F] bg-[#082B26] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#F2B134] focus:outline-none"
                placeholder="Enter passcode"
              />
            </div>

            {!remoteConfigured && (
              <p className="rounded-xl border border-[#F2B134]/30 bg-[#F2B134]/10 px-3 py-2 text-[11px] leading-relaxed text-[#FDE6B1]">
                <strong>Local Preview Mode:</strong> No Cloudflare Worker URL configured yet.
                Default passcode: <code>moneyfollows-admin</code> (override via{' '}
                <code>VITE_ADMIN_PASSCODE</code>).
              </p>
            )}

            {errorMsg && (
              <p
                role="alert"
                className="rounded-xl border border-red-400/40 bg-red-500/15 px-3 py-2 text-xs text-red-200"
              >
                {errorMsg}
              </p>
            )}

            <Button
              type="submit"
              disabled={loading}
              size="lg"
              className="w-full bg-[#F2B134] text-[#0B3B34] hover:bg-[#e5a325]"
            >
              {loading ? 'Signing In...' : 'Sign In to Admin Console'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
