import { useEffect } from 'react';
import { X, LoaderCircle } from 'lucide-react';
import { titleCase } from '../utils/format';
export function Badge({ value }) { return <span className={`badge badge-${String(value || 'unknown').toLowerCase().replaceAll('_', '-')}`}>{titleCase(String(value || 'unknown'))}</span>; }
export function Button({ children, className = '', variant = 'primary', ...props }) { return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>; }
export function Field({ label, children, ...props }) { return <label className="field"><span>{label}</span>{children || <input {...props} />}</label>; }
export function Loading() { return <div className="loading"><LoaderCircle className="spin" size={20} /> Loading…</div>; }
export function ErrorBox({ error, retry }) { return <div className="error-box" role="alert"><div><strong>Couldn’t load this data</strong><p>{error?.message || 'Please try again.'}</p></div>{retry && <Button variant="secondary" onClick={retry}>Retry</Button>}</div>; }
export function Empty({ title, detail, action }) { return <div className="empty"><div className="empty-mark">RW</div><h3>{title}</h3><p>{detail}</p>{action}</div>; }
export function Modal({ title, onClose, children }) { useEffect(() => { const fn = (e) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', fn); return () => window.removeEventListener('keydown', fn); }, [onClose]); return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><section className="modal" role="dialog" aria-modal="true" aria-label={title}><header><h2>{title}</h2><button aria-label="Close dialog" className="icon-button" onClick={onClose}><X size={18}/></button></header>{children}</section></div>; }
export function Toast({ toast, dismiss }) { useEffect(() => { if (toast) { const timer = setTimeout(dismiss, 4000); return () => clearTimeout(timer); } }, [toast, dismiss]); return toast ? <div role="status" className={`toast toast-${toast.type}`}><span>{toast.message}</span><button aria-label="Dismiss notification" onClick={dismiss}><X size={16}/></button></div> : null; }
export function PageHeader({ eyebrow, title, detail, action }) { return <div className="page-header"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{detail}</p></div>{action}</div>; }
