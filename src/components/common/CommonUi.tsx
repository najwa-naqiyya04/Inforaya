import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileEdit,
  HelpCircle,
  History,
  Info,
  X,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { useRouter } from '../../contexts/RouterContext';
import { useAvatarPhoto } from '../../services/avatars';
import {
  AppRoute,
  BriefEditorialStatus,
  FacilityOperationalStatus,
  VerificationStatus,
} from '../../types';
import {
  BRIEF_STATUS_META,
  FACILITY_OPERATIONAL_META,
  VERIFICATION_STATUS_META,
} from '../../utils/formatters';

export function Avatar({
  initials,
  color,
  size = 'md',
  photoURL,
  shape = 'square',
}: {
  initials: string;
  color: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  /** Bila ada, foto ditampilkan menggantikan inisial. */
  photoURL?: string;
  shape?: 'square' | 'circle';
}) {
  const [imageFailed, setImageFailed] = useState(false);

  // Foto baru → coba tampilkan lagi
  useEffect(() => {
    setImageFailed(false);
  }, [photoURL]);

  const dimensions =
    size === 'sm'
      ? 'h-8 w-8 text-xs'
      : size === 'lg'
        ? 'h-12 w-12 text-base'
        : size === 'xl'
          ? 'h-16 w-16 text-xl'
          : size === '2xl'
            ? 'h-28 w-28 text-4xl'
            : 'h-10 w-10 text-sm';

  const radius = shape === 'circle' ? 'rounded-full' : 'rounded-md';

  const editorialBg =
    color === '#1537D4' || color === '#1D4ED8' || color === '#0F28A3'
      ? '#171717'
      : color === '#FF5A1F'
        ? '#404040'
        : color;

  if (photoURL && !imageFailed) {
    return (
      <img
        src={photoURL}
        alt=""
        draggable={false}
        onError={() => setImageFailed(true)}
        className={`${dimensions} ${radius} shrink-0 bg-[#F3F3F3] object-cover select-none`}
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      className={`${dimensions} ${radius} inline-flex shrink-0 items-center justify-center font-bold tracking-tight text-white select-none`}
      style={{ backgroundColor: editorialBg }}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

/**
 * Avatar milik pengguna tertentu. Foto diambil otomatis:
 * - akun yang sedang masuk → foto resolusi penuh dari profilnya,
 * - pengguna lain → thumbnail publik (koleksi publicAvatars), jika ada.
 */
export function UserAvatar({
  username,
  initials,
  color,
  size,
  shape,
}: {
  username: string;
  initials: string;
  color: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  shape?: 'square' | 'circle';
}) {
  const { currentUser } = useApp();
  const publicPhoto = useAvatarPhoto(username);
  const isSelf = currentUser?.username === username;
  const photoURL = isSelf ? currentUser?.photoURL : publicPhoto;
  return <Avatar initials={initials} color={color} size={size} shape={shape} photoURL={photoURL} />;
}

export function VerificationLabel({
  status,
  compact = false,
  onDark = false,
}: {
  status: VerificationStatus;
  compact?: boolean;
  onDark?: boolean;
}) {
  const meta = VERIFICATION_STATUS_META[status];
  const Icon =
    status === 'verified'
      ? CheckCircle2
      : status === 'pending'
        ? Clock
        : status === 'rejected'
          ? XCircle
          : History;

  const colorClass = onDark
    ? status === 'verified'
      ? 'text-[#86EFAC]'
      : status === 'pending'
        ? 'text-[#FDE047]'
        : status === 'rejected'
          ? 'text-[#FCA5A5]'
          : 'text-neutral-400'
    : meta.textClass;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap shrink-0 ${
        compact ? 'text-xs' : 'text-xs'
      } ${colorClass}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function OperationalStatusLabel({
  status,
}: {
  status: FacilityOperationalStatus;
}) {
  const meta = FACILITY_OPERATIONAL_META[status];
  const Icon =
    status === 'operational'
      ? CheckCircle2
      : status === 'limited'
        ? Clock
        : status === 'closed'
          ? XCircle
          : HelpCircle;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${meta.textClass}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function BriefStatusLabel({ status }: { status: BriefEditorialStatus }) {
  const meta = BRIEF_STATUS_META[status];
  const Icon =
    status === 'published' ? CheckCircle2 : status === 'draft' ? FileEdit : Archive;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${meta.textClass}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function DemoNotice({
  text = 'Data Simulasi Jakarta — Titik aksi, ringkasan situasi, kondisi jalan, rute, dan laporan warga pada prototipe ini bersifat simulasi antarmuka.',
  compact = false,
}: {
  text?: string;
  compact?: boolean;
}) {
  return (
    <div
      role="note"
      className={`inline-flex items-start gap-2.5 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] text-[#171717] ${
        compact ? 'px-3.5 py-2 text-xs' : 'w-full px-4 py-3 text-xs sm:text-sm'
      }`}
    >
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#595959]" aria-hidden="true" />
      <p className="font-medium leading-relaxed text-[#404040]">{text}</p>
    </div>
  );
}

export interface BreadcrumbItem {
  label: string;
  to?: AppRoute;
}

export function PageHeader({
  breadcrumbs,
  backTo,
  backLabel = 'Kembali',
  eyebrow,
  title,
  description,
  actions,
  metaNote,
  variant = 'light',
}: {
  breadcrumbs?: BreadcrumbItem[];
  backTo?: AppRoute;
  backLabel?: string;
  eyebrow?: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
  metaNote?: string;
  variant?: 'light' | 'dark' | 'red';
}) {
  const { navigate } = useRouter();
  const isDark = variant === 'dark';
  const isRed = variant === 'red';
  const isInverted = isDark || isRed;

  return (
    <section
      className={`rounded-md border p-4 sm:p-7 lg:p-8 ${
        isRed
          ? 'border-[#E60012] bg-[#E60012] text-white'
          : isDark
            ? 'border-[#171717] bg-[#171717] text-white'
            : 'border-[#E2E2E2] bg-[#FFFFFF] text-[#171717]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-medium"
          >
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <React.Fragment key={`${crumb.label}-${idx}`}>
                  {crumb.to && !isLast ? (
                    <button
                      type="button"
                      onClick={() => navigate(crumb.to!)}
                      className={`px-1 py-0.5 transition-colors ${
                        isInverted
                          ? 'text-white/75 hover:text-white hover:underline'
                          : 'text-[#595959] hover:text-[#171717] hover:underline'
                      }`}
                    >
                      {crumb.label}
                    </button>
                  ) : (
                    <span
                      className={`px-1 py-0.5 font-semibold ${
                        isInverted ? 'text-white' : 'text-[#171717]'
                      }`}
                      aria-current={isLast ? 'page' : undefined}
                    >
                      {crumb.label}
                    </span>
                  )}
                  {!isLast && (
                    <ChevronRight
                      className={`h-3.5 w-3.5 ${
                        isInverted ? 'text-white/45' : 'text-[#777777]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </React.Fragment>
              );
            })}
          </nav>
        )}

        {backTo && (
          <button
            type="button"
            onClick={() => navigate(backTo)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isInverted
                ? 'border-white/25 bg-white/10 text-white hover:bg-white hover:text-[#171717]'
                : 'border-[#E2E2E2] bg-[#FFFFFF] text-[#171717] hover:border-[#171717] hover:bg-[#F3F3F3]'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{backLabel}</span>
          </button>
        )}
      </div>

      <div className="mt-3 sm:mt-4 flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          {eyebrow && (
            <p
              className={`font-mono text-[11px] sm:text-xs font-semibold tracking-wider ${
                isRed ? 'text-white/90' : isDark ? 'text-neutral-300' : 'text-[#E60012]'
              }`}
            >
              {eyebrow}
            </p>
          )}
          <h1 className="mt-1 sm:mt-1.5 text-xl font-extrabold tracking-tight sm:text-3xl leading-[1.15]">
            {title}
          </h1>
          <p
            className={`mt-2 text-xs sm:text-[15px] leading-relaxed ${
              isRed ? 'text-white/90' : isDark ? 'text-neutral-300' : 'text-[#595959]'
            }`}
          >
            {description}
          </p>
          {metaNote && (
            <p
              className={`mt-3.5 inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium ${
                isInverted
                  ? 'border-white/20 bg-white/10 text-white/90'
                  : 'border-[#E2E2E2] bg-[#F3F3F3] text-[#404040]'
              }`}
            >
              <Info
                className={`h-3.5 w-3.5 shrink-0 ${isInverted ? 'text-white' : 'text-[#595959]'}`}
                aria-hidden="true"
              />
              <span>{metaNote}</span>
            </p>
          )}
        </div>

        {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
      </div>
    </section>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Ya, Hapus',
  cancelLabel = 'Batal',
  tone = 'danger',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#171717]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md border border-[#171717] bg-[#FFFFFF] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-sm ${
              tone === 'danger' ? 'bg-[#FCE8EA] text-[#E60012]' : 'bg-[#171717] text-white'
            }`}
          >
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup dialog konfirmasi"
            className="rounded-sm p-1.5 text-[#595959] hover:bg-[#F3F3F3] hover:text-[#171717]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2 id="confirm-dialog-title" className="mt-4 text-lg font-extrabold text-[#171717]">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#595959]">{description}</p>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-sm border border-[#171717]/20 bg-white px-4 py-2.5 text-sm font-semibold text-[#171717] hover:bg-[#F3F3F3] transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-sm px-5 py-2.5 text-sm font-bold text-white transition-colors ${
              tone === 'danger'
                ? 'bg-[#E60012] hover:bg-[#B8000E]'
                : 'bg-[#171717] hover:bg-[#E60012]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function EditorialImage({
  src,
  alt,
  caption,
  className = '',
  imgClassName = '',
}: {
  src: string;
  alt: string;
  caption?: string;
  className?: string;
  imgClassName?: string;
}) {
  const [failed, setFailed] = React.useState(false);

  return (
    <figure className={`overflow-hidden ${className}`}>
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className={`w-full object-cover ${imgClassName}`}
        />
      ) : (
        <div
          className={`flex w-full items-center justify-center bg-[#F3F3F3] p-6 text-center text-sm font-medium text-[#595959] ${imgClassName}`}
        >
          <span>{alt}</span>
        </div>
      )}
      {caption && (
        <figcaption className="mt-2.5 text-xs font-medium text-[#777777]">{caption}</figcaption>
      )}
    </figure>
  );
}

export function SectionKicker({
  children,
  tone = 'red',
  className = '',
}: {
  children: React.ReactNode;
  tone?: 'red' | 'muted' | 'light';
  className?: string;
}) {
  const color =
    tone === 'red' ? 'text-[#E60012]' : tone === 'light' ? 'text-white/80' : 'text-[#595959]';
  return (
    <p className={`font-mono text-xs font-semibold tracking-wider ${color} ${className}`}>
      {children}
    </p>
  );
}