'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Plus, RefreshCw, Trash2, RotateCcw, Save, Pencil, X, Upload } from 'lucide-react';

type Row = Record<string, any>;
type Props = { section: string; title: string; description: string; rows: Row[]; loadError: string; connected: boolean };

const fields: Record<string, string[]> = {
  articles: ['title', 'subtitle', 'excerpt', 'body_html', 'image_url', 'category', 'status'],
  categories: ['name', 'slug', 'icon', 'sort_order'],
  fetching: ['name', 'url', 'category', 'enabled', 'content_rewrite_allowed', 'image_reuse_allowed'],
  users: ['full_name', 'email', 'password', 'role'],
  ads: ['name', 'placement', 'kind', 'image_url', 'target_url', 'ad_code', 'starts_at', 'ends_at', 'active'],
  settings: ['key', 'value'], seo: ['key', 'value'],
  pages: ['title', 'slug', 'body_html', 'status', 'seo_title', 'seo_description'],
  homepage: ['slot', 'article_id', 'position'],
  comments: ['status'],
};

const columns: Record<string, string[]> = {
  articles: ['title', 'category', 'status', 'published_at'],
  trash: ['title', 'category', 'status', 'deleted_at'],
  categories: ['name', 'slug', 'sort_order'],
  fetching: ['name', 'url', 'category', 'enabled', 'last_status'],
  users: ['full_name', 'email', 'role', 'created_at'],
  ads: ['name', 'placement', 'kind', 'active'],
  media: ['public_url', 'mime_type', 'size_bytes', 'created_at'],
  logs: ['action', 'created_at', 'actor'],
  homepage: ['slot', 'article_id', 'position'],
  pages: ['title', 'slug', 'status', 'updated_at'],
  comments: ['name', 'article_slug', 'comment', 'status', 'created_at'],
  reports: ['title', 'category', 'published_at'],
};

const label = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
const getRowId = (row: Row) => String(row.id || row.user_id || row.key || '');

export default function AdminManager({ section, title, description, rows, loadError, connected }: Props) {
  const router = useRouter();
  const [data, setData] = useState<Row[]>(rows);
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Row>({ title: '', subtitle: '', excerpt: '', category: 'News', status: 'draft', name: '', slug: '', url: '', email: '', full_name: '', role: 'editor', placement: 'header', kind: 'custom', active: false, enabled: false, sort_order: 0, position: 0 });

  useEffect(() => { setData(rows); }, [rows]);
  const filtered = useMemo(() => data.filter(row => JSON.stringify(row).toLowerCase().includes(query.toLowerCase())), [data, query]);
  const sectionFields = fields[section] || [];
  const sectionColumns = columns[section] || ['key', 'value'];

  async function runAction(action: string, payload: Row = {}) {
    setBusy(true); setNotice('');
    try {
      const response = await fetch(`/api/backoffice/${section}`, {
        method: 'POST', credentials: 'same-origin', cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ids: selected, ...payload }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `Request failed (${response.status}).`);
      setNotice(result.message || 'Saved successfully.');
      setSelected([]);
      setShowForm(false); setEditingId(null);
      router.refresh();
      if (['delete', 'restore', 'permanent-delete'].includes(action)) {
        const affected = payload.ids || selected;
        setData(current => current.filter(row => !affected.includes(getRowId(row))));
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Something went wrong.');
    } finally { setBusy(false); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const record = { ...form };
    if (editingId && section === 'users') delete record.password;
    await runAction(editingId ? 'update' : 'save', { record, id: editingId || undefined });
  }

  function editRow(row: Row) {
    const next: Row = {};
    sectionFields.forEach(field => { const value = row[field]; next[field] = field === 'value' && value && typeof value !== 'string' ? JSON.stringify(value, null, 2) : value ?? ''; });
    setForm(next); setEditingId(getRowId(row)); setShowForm(true);
  }

  const canAdd = ['articles', 'categories', 'fetching', 'users', 'ads', 'pages', 'homepage', 'settings', 'seo'].includes(section);
  const special = section === 'ai' || section === 'reports';

  return <>
    <div className="bo-page-heading">
      <div><p className="bo-eyebrow">NLOADED MEDIA / MANAGEMENT</p><h1>{title}</h1><p>{description}</p></div>
      {canAdd && <button className="bo-primary" onClick={() => { setEditingId(null); setForm({ title: '', subtitle: '', excerpt: '', category: 'News', status: section === 'pages' ? 'draft' : 'draft', name: '', slug: '', url: '', email: '', full_name: '', role: 'editor', placement: 'header', kind: 'custom', active: false, enabled: false, sort_order: 0, position: 0 }); setShowForm(v => !v); }}><Plus size={16}/> Add new</button>}
    </div>
    {!connected && <div className="bo-alert">Supabase service access is not configured. Add the project URL and service-role key to Railway Variables, then redeploy.</div>}
    {loadError && <div className="bo-alert">Database error: {loadError}</div>}
    {notice && <div className="bo-notice" role="status">{notice}</div>}

    {section === 'ai' ? <div className="bo-card bo-settings-card"><h2>Google Gemini Flash-Lite</h2><p>Model: <b>GEMINI_MODEL</b> environment variable.</p><p>API key: <b>GEMINI_API_KEY</b> server-side environment variable.</p><p>Secrets are not displayed or editable here. Update them in Railway Variables and redeploy.</p></div> : null}
    {section === 'reports' ? <div className="bo-card"><h2>Publishing report</h2><div className="bo-stats"><div className="bo-stat"><span>Published articles in this report</span><strong>{data.length}</strong></div></div><p>Visitor counts and revenue are not fabricated. Connect an analytics provider before expecting traffic reports here.</p></div> : null}
    {section === 'media' && <form className="bo-form" onSubmit={async event => { event.preventDefault(); const formElement = event.currentTarget; const input = formElement.elements.namedItem('file') as HTMLInputElement; const file = input.files?.[0]; if (!file) { setNotice('Choose an image first.'); return; } setUploadBusy(true); setNotice(''); try { const payload = new FormData(); payload.append('file', file); const response = await fetch('/api/backoffice/media/upload', { method: 'POST', body: payload }); const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Upload failed.'); setNotice(result.message); formElement.reset(); router.refresh(); } catch (error) { setNotice(error instanceof Error ? error.message : 'Upload failed.'); } finally { setUploadBusy(false); } }}><div className="bo-form-head"><h2>Upload image</h2></div><div className="bo-form-grid"><label>Image file<input name="file" type="file" accept="image/jpeg,image/png,image/webp" required /></label></div><button className="bo-primary" disabled={uploadBusy}><Upload size={15}/>{uploadBusy ? 'Uploading…' : 'Upload and optimize'}</button></form>}

    {!special && <>
      <div className="bo-toolbar">
        <label className="bo-search"><Search size={16}/><input placeholder={`Search ${title.toLowerCase()}...`} value={query} onChange={event => setQuery(event.target.value)}/></label>
        <div className="bo-toolbar-actions"><span>{filtered.length} records</span>
          {section === 'trash' ? <button disabled={!selected.length || busy} onClick={() => runAction('restore')}><RotateCcw size={15}/> Restore selected</button> : <button disabled={!selected.length || busy || section === 'users'} onClick={() => runAction('delete')}><Trash2 size={15}/> {section === 'articles' ? 'Move to trash' : 'Delete selected'}</button>}
          {section === 'trash' && <button className="danger" disabled={!selected.length || busy} onClick={() => { if (window.confirm('Permanently delete the selected articles? This cannot be undone.')) void runAction('permanent-delete'); }}>Permanently delete</button>}
          <button onClick={() => router.refresh()}><RefreshCw size={15}/> Refresh</button>
        </div>
      </div>

      {showForm && <form className="bo-form" onSubmit={submit}>
        <div className="bo-form-head"><h2>{editingId ? 'Edit record' : section === 'users' ? 'Create staff account' : `Add ${title.toLowerCase().replace(/s$/, '')}`}</h2><button type="button" onClick={() => { setShowForm(false); setEditingId(null); }}><X size={14}/> Close</button></div>
        <div className="bo-form-grid">
          {sectionFields.map(field => <label key={field}>{label(field)}
            {['enabled', 'active', 'content_rewrite_allowed', 'image_reuse_allowed'].includes(field) ? <input type="checkbox" checked={!!form[field]} onChange={event => setForm({ ...form, [field]: event.target.checked })}/> :
              field === 'status' || field === 'role' || field === 'kind' ? <select value={form[field] || ''} onChange={event => setForm({ ...form, [field]: event.target.value })}>{(field === 'status' ? (section === 'pages' ? ['draft', 'published'] : section === 'comments' ? ['pending', 'approved', 'rejected'] : ['draft', 'published', 'scheduled', 'archived']) : field === 'role' ? (editingId ? ['editor', 'author', 'admin'] : ['editor', 'author']) : ['custom', 'adsense']).map(value => <option key={value} value={value}>{value}</option>)}</select> :
                ['body_html', 'excerpt', 'seo_description', 'value', 'ad_code'].includes(field) ? <textarea rows={field === 'body_html' ? 9 : 3} value={String(form[field] ?? '')} onChange={event => setForm({ ...form, [field]: event.target.value })}/> :
                  <input required={(['title', 'name', 'slug', 'url', 'email', 'full_name'].includes(field) || (field === 'password' && section === 'users' && !editingId)) && !(editingId && field === 'password')} type={field === 'email' ? 'email' : field === 'password' ? 'password' : 'text'} autoComplete={field === 'password' ? 'new-password' : undefined} value={form[field] ?? ''} onChange={event => setForm({ ...form, [field]: event.target.value })}/>
            }
          </label>)}
        </div>
        <button className="bo-primary" disabled={busy}><Save size={15}/> {busy ? 'Saving…' : section === 'users' ? (editingId ? 'Update staff' : 'Create user') : 'Save changes'}</button>
      </form>}

      <div className="bo-card bo-table-card"><div className="bo-table-wrap"><table className="bo-table"><thead><tr><th><input aria-label="Select all records" type="checkbox" checked={filtered.length > 0 && filtered.every(row => selected.includes(getRowId(row)))} onChange={event => setSelected(event.target.checked ? filtered.map(getRowId) : [])}/></th>{sectionColumns.map(column => <th key={column}>{label(column)}</th>)}<th>Actions</th></tr></thead>
        <tbody>{filtered.map(row => <tr key={getRowId(row)}><td><input aria-label={`Select ${String(row.title || row.name || row.email || 'record')}`} type="checkbox" checked={selected.includes(getRowId(row))} onChange={event => setSelected(current => event.target.checked ? [...current, getRowId(row)] : current.filter(id => id !== getRowId(row)))}/></td>
          {sectionColumns.map(column => <td key={column}>{column === 'public_url' && row[column] ? <a href={row[column]} target="_blank" rel="noreferrer">Open media</a> : typeof row[column] === 'boolean' ? (row[column] ? 'Yes' : 'No') : String(row[column] ?? '').slice(0, 110)}</td>)}
          <td><div className="bo-row-actions">{!['trash', 'logs', 'media', 'reports'].includes(section) && <button title="Edit" onClick={() => editRow(row)}><Pencil size={15}/></button>}{section === 'trash' ? <button title="Restore" onClick={() => void runAction('restore', { ids: [getRowId(row)] })}><RotateCcw size={15}/></button> : !['users', 'logs', 'reports'].includes(section) && <button title="Delete" onClick={() => { if (window.confirm('Delete this record?')) void runAction('delete', { ids: [getRowId(row)] }); }}><Trash2 size={15}/></button>}</div></td>
        </tr>)}</tbody></table></div>{!filtered.length && <div className="bo-empty">{query ? 'No matching records.' : `No ${title.toLowerCase()} found yet.`}</div>}</div>
    </>}
  </>;
}
