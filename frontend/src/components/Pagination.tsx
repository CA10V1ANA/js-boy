import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { message, useLocale } from '../i18n';

export function usePageItems<T>(items: readonly T[], pageSize = 8) {
  const [requestedPage, setPage] = useState(1);
  const page = Math.min(requestedPage, Math.max(1, Math.ceil(items.length / pageSize)));
  return { page, setPage, pageSize, total: items.length, items: items.slice((page - 1) * pageSize, page * pageSize) };
}

export function Pagination({ page, pageSize, total, onChange, targetId }: {
  page: number; pageSize: number; total: number; onChange: (page: number) => void; targetId: string;
}) {
  useLocale();
  if (total <= pageSize) return null;
  const change = (next: number) => {
    onChange(next);
    requestAnimationFrame(() => document.getElementById(targetId)?.scrollIntoView({ block: 'start' }));
  };
  return <nav className="paginationBar" aria-label={message('interface.paginacao.titulo')}>
    <span aria-live="polite">{message('interface.paginacao.intervalo', { inicio: (page - 1) * pageSize + 1, fim: Math.min(page * pageSize, total), total })}</span>
    <div><button className="secondaryButton" type="button" disabled={page === 1} onClick={() => change(page - 1)}><ChevronLeft size={16} aria-hidden="true" />{message('interface.paginacao.anterior')}</button><button className="secondaryButton" type="button" disabled={page * pageSize >= total} onClick={() => change(page + 1)}>{message('interface.paginacao.proxima')}<ChevronRight size={16} aria-hidden="true" /></button></div>
  </nav>;
}
