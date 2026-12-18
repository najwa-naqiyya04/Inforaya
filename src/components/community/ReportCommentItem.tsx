import React, { useState } from 'react';
import { Loader2, Pencil, Trash2 } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { ReportComment } from '../../types';
import { formatTimeWib } from '../../utils/formatters';
import {
  canDeleteComment,
  canEditComment,
  MAX_COMMENT_LENGTH,
  validateCommentText,
} from '../../utils/reportLogic';
import { ConfirmDialog, UserAvatar } from '../common/CommonUi';

interface ReportCommentItemProps {
  reportId: string;
  comment: ReportComment;
  /** card = kotak abu-abu di kartu laporan, detail = daftar bergaris di halaman detail */
  variant?: 'card' | 'detail';
}

export function ReportCommentItem({ reportId, comment, variant = 'card' }: ReportCommentItemProps) {
  const { currentUser, updateComment, deleteComment } = useApp();

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(comment.content);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const canEdit = canEditComment(currentUser, comment);
  const canDelete = canDeleteComment(currentUser, comment);

  const startEdit = () => {
    setDraft(comment.content);
    setError(null);
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setError(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    if (draft.trim() === comment.content.trim()) {
      cancelEdit();
      return;
    }
    const check = validateCommentText(draft);
    if (!check.valid) {
      setError(check.message);
      return;
    }
    setIsSaving(true);
    const res = updateComment(reportId, comment.id, draft);
    setIsSaving(false);
    if (res.ok) {
      setIsEditing(false);
      setError(null);
    } else {
      setError(res.message);
    }
  };

  const handleDelete = () => {
    setConfirmDeleteOpen(false);
    deleteComment(reportId, comment.id);
  };

  const wrapperClass =
    variant === 'card'
      ? 'flex items-start gap-2.5 rounded-md border border-[#E2E2E2] bg-[#F3F3F3] p-3.5'
      : 'flex items-start gap-3 py-4 first:pt-0 last:pb-0';
  const textClass =
    variant === 'card'
      ? 'mt-1 text-xs leading-relaxed text-[#171717]'
      : 'mt-1.5 text-sm leading-relaxed text-[#404040]';

  return (
    <li className={wrapperClass}>
      <UserAvatar
        username={comment.author.username}
        initials={comment.author.initials}
        color={comment.author.avatarColor}
        size="sm"
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
          <div className="flex flex-wrap items-baseline gap-x-2 text-xs">
            <span className="font-bold text-[#171717]">{comment.author.displayName}</span>
            <span className="text-[#595959]">@{comment.author.username}</span>
            <span className="font-mono text-[11px] text-[#595959] tabular-nums">
              · {formatTimeWib(comment.createdAt)}
            </span>
            {comment.editedAt && <span className="text-[11px] italic text-[#777777]">(diedit)</span>}
          </div>

          {!isEditing && (canEdit || canDelete) && (
            <div className="flex items-center gap-1">
              {canEdit && (
                <button
                  type="button"
                  onClick={startEdit}
                  aria-label="Edit komentar"
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[#595959] transition-colors hover:bg-white hover:text-[#171717]"
                >
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                  Edit
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  aria-label="Hapus komentar"
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[#595959] transition-colors hover:bg-[#FCE8EA] hover:text-[#D92D20]"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Hapus
                </button>
              )}
            </div>
          )}
        </div>

        {isEditing ? (
          <form onSubmit={handleSave} className="mt-2">
            <label htmlFor={`edit-comment-${comment.id}`} className="sr-only">
              Ubah isi komentar
            </label>
            <textarea
              id={`edit-comment-${comment.id}`}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                if (error) setError(null);
              }}
              rows={2}
              autoFocus
              aria-invalid={Boolean(error)}
              className="w-full resize-y rounded-md border border-[#171717] bg-white px-3 py-2 text-xs leading-relaxed text-[#171717] focus:outline-none focus:ring-2 focus:ring-[#171717]/10"
            />
            <div className="mt-1 flex items-center justify-between gap-2">
              <p role={error ? 'alert' : undefined} className="text-[11px] font-semibold text-[#D92D20]">
                {error}
              </p>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  draft.trim().length > MAX_COMMENT_LENGTH ? 'font-semibold text-[#D92D20]' : 'text-[#595959]'
                }`}
              >
                {draft.trim().length}/{MAX_COMMENT_LENGTH}
              </span>
            </div>
            <div className="mt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-md border border-[#E2E2E2] bg-white px-3 py-1.5 text-xs font-semibold text-[#171717] hover:border-[#171717]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#171717] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#E60012] disabled:opacity-60"
              >
                {isSaving && <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />}
                Simpan
              </button>
            </div>
          </form>
        ) : (
          <p className={textClass}>{comment.content}</p>
        )}
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Hapus Komentar?"
        description="Komentar ini akan dihapus permanen dari laporan dan tidak dapat dikembalikan."
        confirmLabel="Ya, Hapus Komentar"
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </li>
  );
}