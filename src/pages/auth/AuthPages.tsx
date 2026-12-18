import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  MailCheck,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { InfoRayaMark } from '../../components/layout/Navbar';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import {
  validateForgotPasswordEmail,
  validateLoginForm,
  validateRegisterForm,
} from '../../utils/validation';

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const { navigate } = useRouter();

  return (
    <main className="bg-[#F3F3F3] min-h-[calc(100vh-4rem)] py-8 sm:py-12">
      <div className="mx-auto max-w-[1040px] px-4 sm:px-6 lg:px-8">
        <div className="mb-5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/beranda')}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#171717] hover:border-[#171717] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke Aplikasi Kabar Raya</span>
          </button>
        </div>

        <div className="grid grid-cols-1 overflow-hidden rounded-md border border-[#E2E2E2] bg-[#FFFFFF] lg:grid-cols-12">
          {/* Calm Editorial Context Column */}
          <div className="flex flex-col justify-between bg-[#171717] p-8 text-white sm:p-10 lg:col-span-5">
            <div>
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/');
                }}
                className="inline-flex"
              >
                <InfoRayaMark light />
              </a>

              <p className="mt-8 font-mono text-xs font-semibold uppercase tracking-wider text-neutral-400">
                Akun Partisipasi Warga
              </p>
              <h1 className="mt-2.5 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-3xl">
                {title}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-neutral-300">{subtitle}</p>

              <ul className="mt-8 space-y-4 border-t border-white/15 pt-6 text-xs text-neutral-300">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck
                    className="mt-0.5 h-4 w-4 shrink-0 text-white"
                    aria-hidden="true"
                  />
                  <span>
                    Profil publik hanya menampilkan nama tampilan dan @username. Alamat email Anda
                    tetap bersifat pribadi.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-white" aria-hidden="true" />
                  <span>
                    Peta Situasi, Ringkasan Situasi, Rute Alternatif, Fasilitas Publik, dan daftar
                    Laporan Warga tetap dapat dibaca tanpa perlu masuk akun.
                  </span>
                </li>
              </ul>
            </div>

            <div className="mt-8 rounded-md border border-white/15 bg-white/5 p-4 text-xs leading-relaxed text-neutral-300">
              <strong className="font-semibold text-white">Akun Aman:</strong>{' '}
              Masuk dan daftar memakai Firebase Authentication. Kata sandi Anda tidak pernah
              disimpan di aplikasi ini.
            </div>
          </div>

          {/* Form Column */}
          <div className="bg-[#FFFFFF] p-8 sm:p-10 lg:col-span-7">{children}</div>
        </div>
      </div>
    </main>
  );
}

export function LoginPage() {
  const { login, loginWithGoogle } = useApp();
  const { navigate, redirectAfterAuth, setRedirectAfterAuth } = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const finishAuthNavigation = (isAdminLogin = false) => {
    const target = redirectAfterAuth ?? (isAdminLogin ? '/admin' : '/komunitas');
    setRedirectAfterAuth(null);
    navigate(target);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const check = validateLoginForm(email, password);
    setErrors(check.errors);
    if (!check.valid) return;

    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (!res.ok) {
      setServerError(res.message);
      return;
    }
    finishAuthNavigation(false);
  };

  return (
    <AuthShell
      title="Masuk ke Kabar Raya"
      subtitle="Kirim laporan kondisi lapangan, konfirmasi laporan warga lain, simpan lokasi penting, dan kelola notifikasi dampak."
    >
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E2E2E2] pb-4">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#171717]">Masuk Akun</h2>
          <p className="text-xs text-[#595959]">
            Belum memiliki akun?{' '}
            <button
              type="button"
              onClick={() => navigate('/daftar')}
              className="font-semibold text-[#E60012] hover:underline"
            >
              Daftar di sini
            </button>
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-[#D92D20]/30 bg-[#FEF3F2] px-4 py-3 text-xs font-semibold text-[#D92D20]"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-[#171717]">
              Alamat Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@contoh.id"
              className="mt-1.5 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-4 py-2.5 text-sm text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
            />
            {errors.email && (
              <p className="mt-1 text-xs font-semibold text-[#D92D20]">{errors.email}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="block text-xs font-semibold text-[#171717]"
              >
                Kata Sandi
              </label>
              <button
                type="button"
                onClick={() => navigate('/lupa-sandi')}
                className="text-xs font-semibold text-[#595959] hover:text-[#171717] hover:underline"
              >
                Lupa kata sandi?
              </button>
            </div>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="mt-1.5 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-4 py-2.5 text-sm text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
            />
            {errors.password && (
              <p className="mt-1 text-xs font-semibold text-[#D92D20]">{errors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#E60012] px-5 py-3 text-sm font-semibold text-white hover:bg-[#B8000E] disabled:opacity-60 transition-colors"
          >
            <span>{loading ? 'Memproses...' : 'Masuk ke Kabar Raya'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <div className="my-6 flex items-center gap-3 font-mono text-[11px] uppercase tracking-wider text-[#595959]">
          <span className="h-px flex-1 bg-[#E2E2E2]" aria-hidden="true" />
          <span>atau</span>
          <span className="h-px flex-1 bg-[#E2E2E2]" aria-hidden="true" />
        </div>

        <button
          type="button"
          onClick={async () => {
            setServerError(null);
            const res = await loginWithGoogle();
            if (!res.ok) {
              setServerError(res.message);
              return;
            }
            finishAuthNavigation(false);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2.5 text-sm font-semibold text-[#171717] hover:border-[#171717] hover:bg-[#F3F3F3] transition-colors"
        >
          <UserCheck className="h-4 w-4 text-[#595959]" aria-hidden="true" />
          <span>Lanjutkan dengan Google</span>
        </button>

      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { state, register } = useApp();
  const { navigate } = useRouter();

  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const check = validateRegisterForm(
      { displayName, username, email, password, confirmPassword },
      state.accounts.map((a) => a.username),
      state.accounts.map((a) => a.email)
    );
    setErrors(check.errors);
    if (!check.valid) return;

    setLoading(true);
    const res = await register({ displayName, username, email, password });
    setLoading(false);
    if (!res.ok) {
      setServerError(res.message);
      return;
    }
    navigate('/verifikasi-email');
  };

  return (
    <AuthShell
      title="Buat Akun Warga Kabar Raya"
      subtitle="Gunakan nama tampilan dan username unik untuk ikut melaporkan kondisi jalan serta menyimpan lokasi penting Anda."
    >
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E2E2E2] pb-4">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#171717]">
            Pendaftaran Akun Baru
          </h2>
          <p className="text-xs text-[#595959]">
            Sudah memiliki akun?{' '}
            <button
              type="button"
              onClick={() => navigate('/masuk')}
              className="font-semibold text-[#E60012] hover:underline"
            >
              Masuk di sini
            </button>
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-[#D92D20]/30 bg-[#FEF3F2] px-4 py-3 text-xs font-semibold text-[#D92D20]"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-semibold text-[#171717]">
                Nama Tampilan
              </label>
              <input
                id="reg-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Mis. Budi Santoso"
                className="mt-1.5 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-4 py-2.5 text-sm text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
              />
              {errors.displayName && (
                <p className="mt-1 text-xs font-semibold text-[#D92D20]">{errors.displayName}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-username" className="block text-xs font-semibold text-[#171717]">
                Username Unik
              </label>
              <input
                id="reg-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="mis. budisantoso_jkt"
                className="mt-1.5 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-4 py-2.5 text-sm text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
              />
              {errors.username && (
                <p className="mt-1 text-xs font-semibold text-[#D92D20]">{errors.username}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-[#171717]">
              Alamat Email (Privat)
            </label>
            <input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="budi@contoh.id"
              className="mt-1.5 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-4 py-2.5 text-sm text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
            />
            {errors.email && (
              <p className="mt-1 text-xs font-semibold text-[#D92D20]">{errors.email}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-[#171717]">
                Kata Sandi
              </label>
              <input
                id="reg-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                className="mt-1.5 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-4 py-2.5 text-sm text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
              />
              {errors.password && (
                <p className="mt-1 text-xs font-semibold text-[#D92D20]">{errors.password}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-xs font-semibold text-[#171717]">
                Konfirmasi Kata Sandi
              </label>
              <input
                id="reg-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi"
                className="mt-1.5 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-4 py-2.5 text-sm text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs font-semibold text-[#D92D20]">{errors.confirmPassword}</p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#E60012] px-5 py-3 text-sm font-semibold text-white hover:bg-[#B8000E] disabled:opacity-60 transition-colors"
          >
            <span>{loading ? 'Mendaftarkan akun simulasi...' : 'Daftar & Lanjut Verifikasi'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { navigate } = useRouter();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateForgotPasswordEmail(email);
    if (!check.valid) {
      setError(check.errors.email ?? 'Alamat email tidak valid.');
      return;
    }
    setError(null);
    setSent(true);
  };

  return (
    <AuthShell
      title="Pemulihan Kata Sandi"
      subtitle="Masukkan alamat email yang terdaftar pada akun Kabar Raya untuk menerima instruksi pengaturan ulang kata sandi."
    >
      <div>
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#E2E2E2] bg-[#F3F3F3] text-[#171717]">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#171717]">
          Lupa Kata Sandi
        </h2>

        {sent ? (
          <div className="mt-5 rounded-md border border-[#157A3D]/30 bg-[#F3F3F3] p-6">
            <div className="flex items-center gap-2 text-sm font-bold text-[#157A3D]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Simulasi Tautan Pemulihan Terkirim</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#404040]">
              Pada lingkungan produksi, instruksi pemulihan akan dikirim ke{' '}
              <strong className="font-bold text-[#171717]">{email}</strong>. Untuk pengujian
              prototipe ini, Anda dapat kembali ke halaman masuk dan menggunakan akun uji.
            </p>
            <button
              type="button"
              onClick={() => navigate('/masuk')}
              className="mt-4 rounded-md bg-[#171717] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#E60012] transition-colors"
            >
              Kembali ke Halaman Masuk
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div>
              <label htmlFor="forgot-email" className="block text-xs font-semibold text-[#171717]">
                Alamat Email Terdaftar
              </label>
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@contoh.id"
                className="mt-1.5 w-full rounded-md border border-[#E2E2E2] bg-[#F3F3F3] px-4 py-2.5 text-sm text-[#171717] focus:border-[#171717] focus:bg-[#FFFFFF] focus:outline-none"
              />
              {error && <p className="mt-1 text-xs font-semibold text-[#D92D20]">{error}</p>}
            </div>

            <button
              type="submit"
              className="w-full rounded-md bg-[#E60012] px-5 py-3 text-sm font-semibold text-white hover:bg-[#B8000E] transition-colors"
            >
              Kirim Tautan Pemulihan (Simulasi)
            </button>

            <button
              type="button"
              onClick={() => navigate('/masuk')}
              className="w-full text-center text-xs font-semibold text-[#595959] hover:text-[#171717] transition-colors"
            >
              ← Kembali ke Masuk
            </button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}

export function EmailVerificationPage() {
  const { currentUser, verifyCurrentEmail, resendVerificationEmail, showToast } = useApp();
  const { navigate } = useRouter();

  return (
    <AuthShell
      title="Verifikasi Alamat Email"
      subtitle="Verifikasi membantu menjaga kualitas laporan masyarakat dan mencegah penyalahgunaan akun."
    >
      <div>
        <div className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-[#E2E2E2] bg-[#F3F3F3] text-[#171717]">
          <MailCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#171717]">
          Status Verifikasi Email
        </h2>

        {!currentUser ? (
          <div className="mt-4 space-y-4">
            <p className="text-sm text-[#595959]">
              Tidak ada sesi akun aktif. Silakan masuk atau daftar terlebih dahulu.
            </p>
            <button
              type="button"
              onClick={() => navigate('/masuk')}
              className="rounded-md bg-[#E60012] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B8000E] transition-colors"
            >
              Ke Halaman Masuk
            </button>
          </div>
        ) : currentUser.emailVerified ? (
          <div className="mt-5 rounded-md border border-[#157A3D]/30 bg-[#F3F3F3] p-6">
            <p className="text-sm font-bold text-[#157A3D]">Email Terverifikasi</p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#404040]">
              Akun <strong className="text-[#171717]">{currentUser.displayName}</strong> (@
              {currentUser.username}) sudah siap digunakan untuk menerbitkan laporan, berkomentar,
              dan menyimpan lokasi pantauan.
            </p>
            <button
              type="button"
              onClick={() => navigate('/komunitas')}
              className="mt-4 inline-flex items-center gap-2 rounded-md bg-[#171717] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#E60012] transition-colors"
            >
              <span>Buka Laporan Warga</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            <p className="text-sm leading-relaxed text-[#404040]">
              Tautan verifikasi telah dikirim ke email akun{' '}
              <strong className="font-bold text-[#171717]">{currentUser.displayName}</strong> (@
              {currentUser.username}). Buka email Anda dan klik tautan verifikasi, lalu tekan tombol di bawah untuk memeriksa status.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={async () => {
                  const res = await verifyCurrentEmail();
                  if (res.ok) navigate('/komunitas');
                  else showToast(res.message);
                }}
                className="rounded-md bg-[#E60012] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#B8000E] transition-colors"
              >
                Saya Sudah Verifikasi &amp; Buka Laporan Warga
              </button>
              <button
                type="button"
                onClick={() => void resendVerificationEmail()}
                className="rounded-md border border-[#E2E2E2] bg-[#FFFFFF] px-4 py-2.5 text-xs font-semibold text-[#171717] hover:bg-[#F3F3F3] transition-colors"
              >
                Kirim Ulang Tautan
              </button>
            </div>
          </div>
        )}
      </div>
    </AuthShell>
  );
}
