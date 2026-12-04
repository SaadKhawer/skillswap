import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CheckCircle2,
  Copy,
  Check,
  Printer,
  Repeat2,
  Search,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { Avatar, Badge, Button, Card, CardContent, Input, LoadingState } from '@/components/ui';
import { api } from '@/lib/api';
import type { CertificateVerificationResponse } from '@/types';

export default function VerifyCertificatePage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();

  const [lookupCode, setLookupCode] = useState(code ?? '');
  const [result, setResult] = useState<CertificateVerificationResponse | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [isLoading, setIsLoading] = useState(Boolean(code));
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLookupCode(code ?? '');
    if (!code) {
      setResult(null);
      setIsLoading(false);
      return;
    }

    let mounted = true;
    setIsLoading(true);
    setError('');

    api
      .get<CertificateVerificationResponse>(
        `/certificates/verify/${encodeURIComponent(code.trim())}`,
      )
      .then(async (res) => {
        if (!mounted) return;
        setResult(res);
        const verifyUrl = `${window.location.origin}/verify/${res.certificate.verificationCode}`;
        const qr = await QRCode.toDataURL(verifyUrl, {
          width: 148,
          margin: 1,
          color: { dark: '#1e1b4b', light: '#ffffff' },
        });
        if (mounted) setQrDataUrl(qr);
      })
      .catch((err: any) => {
        if (!mounted) return;
        setResult(null);
        setError(err.message || 'Certificate verification code not found.');
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [code]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = lookupCode.trim().toUpperCase();
    if (!cleaned) return;
    navigate(`/verify/${encodeURIComponent(cleaned)}`);
  };

  const handleCopy = async () => {
    if (!result) return;
    const url = `${window.location.origin}/verify/${result.certificate.verificationCode}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="min-h-screen bg-surface-50 px-4 py-10 dark:bg-surface-950">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Top Navigation Bar (hidden on print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-surface-800 hover:text-primary-600 dark:text-surface-200"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary-600 text-white">
              <Repeat2 className="h-4 w-4" />
            </span>
            SkillSwap Verification
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/app/achievements">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                My Certificates
              </Button>
            </Link>
          </div>
        </div>

        {/* Lookup Box (hidden on print) */}
        <Card className="print:hidden">
          <CardContent className="p-4">
            <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-surface-400" />
                <Input
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value)}
                  placeholder="Enter certificate code (e.g. SS-2026-A1B2C3)"
                  className="pl-9 font-mono uppercase"
                />
              </div>
              <Button type="submit">
                <ShieldCheck className="h-4 w-4" />
                Verify Certificate
              </Button>
            </form>
          </CardContent>
        </Card>

        {isLoading && <LoadingState message="Verifying certificate authenticity..." />}

        {!isLoading && error && (
          <Card className="border-red-200 dark:border-red-900/50">
            <CardContent className="flex items-center gap-3 p-6 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">Verification Failed</p>
                <p className="mt-0.5 text-xs">{error}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {!isLoading && !error && result && (
          <div className="space-y-4">
            {/* Printable Verified Certificate */}
            <Card className="overflow-hidden border-2 border-primary-600 shadow-modal dark:border-primary-500">
              <div className="bg-primary-600 px-6 py-4 text-white">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Award className="h-5 w-5" />
                    <span className="text-sm font-bold tracking-wide uppercase">
                      SkillSwap Official Mentor Certificate
                    </span>
                  </div>
                  <Badge className="bg-emerald-500 text-white border-0 gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verified Authentic
                  </Badge>
                </div>
              </div>

              <CardContent className="space-y-6 bg-white p-8 dark:bg-surface-900">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-widest text-primary-600">
                      This certifies that
                    </p>
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={result.certificate.holder.avatar}
                        alt={result.certificate.holder.name}
                        size="lg"
                      />
                      <div>
                        <h1 className="text-2xl font-bold text-surface-900 dark:text-white">
                          {result.certificate.holder.name}
                        </h1>
                        <p className="text-xs text-surface-500 dark:text-surface-400">
                          {result.certificate.holder.university || 'University Student'}
                          {result.certificate.holder.department
                            ? ` · ${result.certificate.holder.department}`
                            : ''}
                        </p>
                      </div>
                    </div>
                  </div>

                  {qrDataUrl && (
                    <div className="flex flex-col items-center rounded-xl border border-surface-200 bg-white p-2.5 text-center">
                      <img
                        src={qrDataUrl}
                        alt={`QR verification code for ${result.certificate.verificationCode}`}
                        className="h-28 w-28"
                      />
                      <span className="mt-1 font-mono text-[10px] font-semibold text-surface-700">
                        {result.certificate.verificationCode}
                      </span>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-primary-100 bg-primary-50/50 p-5 dark:border-primary-900/40 dark:bg-primary-950/20">
                  <p className="text-xs text-surface-600 dark:text-surface-300">
                    Has successfully mentored peers and demonstrated verified teaching excellence in
                  </p>
                  <p className="mt-1 text-xl font-bold text-primary-700 dark:text-primary-300">
                    {result.certificate.skillName}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-surface-100 p-3 dark:border-surface-800">
                    <p className="text-[11px] uppercase tracking-wider text-surface-400">
                      Completed Sessions
                    </p>
                    <p className="mt-1 text-lg font-bold text-surface-900 dark:text-white">
                      {result.certificate.sessionsCount}
                    </p>
                  </div>

                  <div className="rounded-xl border border-surface-100 p-3 dark:border-surface-800">
                    <p className="text-[11px] uppercase tracking-wider text-surface-400">
                      Mentoring Hours
                    </p>
                    <p className="mt-1 text-lg font-bold text-surface-900 dark:text-white">
                      {result.certificate.hoursTaught} hrs
                    </p>
                  </div>

                  <div className="rounded-xl border border-surface-100 p-3 dark:border-surface-800">
                    <p className="text-[11px] uppercase tracking-wider text-surface-400">
                      Peer Rating
                    </p>
                    <p className="mt-1 flex items-center gap-1 text-lg font-bold text-surface-900 dark:text-white">
                      <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      {result.certificate.averageRating > 0
                        ? result.certificate.averageRating.toFixed(1)
                        : 'Verified'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-surface-100 pt-4 text-xs text-surface-500 dark:border-surface-800">
                  <span>
                    Issued on {new Date(result.certificate.issuedAt).toLocaleDateString()}
                  </span>
                  <span className="font-mono">ID: {result.certificate.verificationCode}</span>
                </div>
              </CardContent>
            </Card>

            {/* Action buttons (hidden on print) */}
            <div className="flex flex-wrap justify-end gap-2 print:hidden">
              <Button variant="outline" onClick={handleCopy}>
                {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Link Copied' : 'Copy Verification Link'}
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Print / Save PDF
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
