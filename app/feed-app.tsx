'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { CATEGORIES, CategoryId, REACTION_EMOJIS } from '@/lib/categories';
import type { ConfessionView } from '@/lib/confessions';

type FeedResponse = { items: ConfessionView[]; featured: ConfessionView | null; nextCursor: string | null; error?: string };

function timeAgo(value: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  return `il y a ${days} j`;
}

function Card({ item, featured = false, onReact, onShare }: {
  item: ConfessionView;
  featured?: boolean;
  onReact: (id: string, emoji: string) => Promise<boolean>;
  onShare: (item: ConfessionView) => Promise<void>;
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [burst, setBurst] = useState<string | null>(null);
  const category = CATEGORIES.find(c => c.id === item.category)!;
  return <article className={`card ${featured ? 'featured ' : ''}${item.id.charCodeAt(item.id.length - 1) % 2 ? 'tilt-a' : 'tilt-b'}`} id={`confession-${item.id}`}>
    <div className="tape" aria-hidden="true" />
    <span className="cat-chip">{category.emoji} {category.label}</span>
    <div className="card-meta"><span className="handle">{item.handle ? `@${item.handle}` : '@anonyme'}</span><span>· {timeAgo(item.createdAt)}</span></div>
    <p className="quote">« {item.text} »</p>
    <div className="stub-line" aria-hidden="true" />
    <div className="reactions">
      {REACTION_EMOJIS[item.category].map(emoji => <button
        key={emoji} type="button" className={`react-btn ${item.reacted.includes(emoji) ? 'active' : ''}`}
        aria-label={`Réagir ${emoji}, ${item.reactions[emoji] ?? 0} réactions`}
        aria-pressed={item.reacted.includes(emoji)}
        disabled={busy !== null || item.reacted.includes(emoji)}
        onClick={async () => { setBusy(emoji); try { if (await onReact(item.id, emoji)) { setBurst(emoji); window.setTimeout(() => setBurst(null), 800); } } finally { setBusy(null); } }}
      >{emoji} <span className="count">{item.reactions[emoji] ?? 0}</span>{burst === emoji && <span className="burst" aria-hidden="true">{emoji}</span>}</button>)}
      <button type="button" className="share-btn" title="Partager" aria-label="Partager cette confession" onClick={() => void onShare(item)}>↗</button>
    </div>
  </article>;
}

export default function FeedApp() {
  const [category, setCategory] = useState<'toutes' | CategoryId>('toutes');
  const [items, setItems] = useState<ConfessionView[]>([]);
  const [featured, setFeatured] = useState<ConfessionView | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [text, setText] = useState('');
  const [handle, setHandle] = useState('');
  const [publishCategory, setPublishCategory] = useState<CategoryId>('exmadit');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem('memd-theme');
    const value = saved === 'dark' || saved === 'light' ? saved : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    setTheme(value);
    document.documentElement.dataset.theme = value;
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(''); setItems([]); setFeatured(null); setCursor(null);
    fetch(`/api/confessions?category=${category}`, { signal: controller.signal, cache: 'no-store' })
      .then(async response => { const data = await response.json() as FeedResponse; if (!response.ok) throw new Error(data.error || 'Chargement impossible.'); return data; })
      .then(data => { setItems(data.items); setFeatured(data.featured); setCursor(data.nextCursor); })
      .catch(err => { if (err.name !== 'AbortError') setError(err.message || 'Chargement impossible.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [category, reloadKey]);
  useEffect(() => {
    if (loading || error) return;
    const match = location.hash.match(/^#confession-(c[a-z0-9]{15,40})$/);
    if (!match) return;
    const id = match[1];
    if (items.some(item => item.id === id) || featured?.id === id) {
      window.setTimeout(() => document.getElementById(`confession-${id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 100);
      return;
    }
    fetch(`/api/confessions/${id}`)
      .then(async response => { if (!response.ok) throw new Error(); return response.json() as Promise<{ item: ConfessionView }>; })
      .then(data => { setItems(current => current.some(item => item.id === id) ? current : [data.item, ...current]); })
      .catch(() => {});
  }, [loading, error, items, featured]);
  useEffect(() => {
    if (modalOpen) textareaRef.current?.focus();
    const keydown = (event: KeyboardEvent) => { if (event.key === 'Escape') setModalOpen(false); };
    if (modalOpen) document.addEventListener('keydown', keydown);
    return () => document.removeEventListener('keydown', keydown);
  }, [modalOpen]);
  useEffect(() => { if (!modalOpen) fabRef.current?.focus(); }, [modalOpen]);
  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(''), 4000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const updateItem = (id: string, update: (item: ConfessionView) => ConfessionView) => {
    setItems(current => current.map(item => item.id === id ? update(item) : item));
    setFeatured(current => current?.id === id ? update(current) : current);
  };
  async function react(id: string, emoji: string) {
    try {
      const response = await fetch(`/api/confessions/${id}/reactions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ emoji }) });
      const data = await response.json() as { reactions?: Record<string, number>; alreadyReacted?: boolean; error?: string };
      if (!response.ok && response.status !== 409) throw new Error(data.error || 'Réaction impossible.');
      if (data.reactions) updateItem(id, item => ({ ...item, reactions: data.reactions!, reacted: [...new Set([...item.reacted, emoji])] }));
      setNotice(data.alreadyReacted ? 'Tu as déjà réagi avec cet emoji.' : 'Réaction ajoutée !');
      return !data.alreadyReacted;
    } catch (err) { setNotice(err instanceof Error ? err.message : 'Réaction impossible.'); return false; }
  }
  async function share(item: ConfessionView) {
    const url = `${location.origin}/#confession-${item.id}`;
    try {
      if (navigator.share) await navigator.share({ title: "Mon Ex M'a Dit", text: `« ${item.text} »`, url });
      else { await navigator.clipboard.writeText(`${url}\n« ${item.text} »`); setNotice('Lien copié !'); }
    } catch (err) { if ((err as Error).name !== 'AbortError') setNotice('Partage impossible.'); }
  }
  async function publish(event: React.FormEvent<HTMLFormElement>) {
    try {
      console.debug('publish handler invoked');
      event.preventDefault();
      const trimmed = text.trim();
      if (!trimmed || trimmed.length > 240 || publishing) {
        console.debug('publish aborted: invalid input or already publishing', { trimmedLength: trimmed.length, publishing });
        return;
      }
      setPublishing(true); setFormError('');
      const response = await fetch('/api/confessions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: trimmed, category: publishCategory, handle }) });
      const data = await response.json() as { item?: ConfessionView; error?: string };
      if (!response.ok || !data.item) throw new Error(data.error || 'Publication impossible.');
      if (category === 'toutes' || category === data.item.category) setItems(current => [data.item!, ...current]);
      else setCategory('toutes');
      setText(''); setHandle(''); setPublishCategory('exmadit'); setModalOpen(false);
      setNotice('Ta confession est publiée !');
    } catch (err) {
      console.error('publish error', err);
      const msg = err instanceof Error ? err.message : 'Publication impossible.';
      setFormError(msg);
      setNotice(msg);
    } finally { setPublishing(false); }
  }
  async function loadMore() {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const response = await fetch(`/api/confessions?category=${category}&cursor=${encodeURIComponent(cursor)}`, { cache: 'no-store' });
      const data = await response.json() as FeedResponse;
      if (!response.ok) throw new Error(data.error || 'Chargement impossible.');
      setItems(current => [...current, ...data.items]); setCursor(data.nextCursor);
    } catch (err) { setNotice(err instanceof Error ? err.message : 'Chargement impossible.'); }
    finally { setLoadingMore(false); }
  }
  const shownFeatured = featured && (category === 'toutes' || featured.category === category) ? featured : null;
  const feedItems = items.filter(item => item.id !== shownFeatured?.id);

  return <>
    <div className="ticker-wrap" aria-hidden="true"><div className="ticker">
      {[0, 1].map(i => <span key={i}>💔 « il m&apos;a dit qu&apos;il revenait dans 5 minutes... ça fait 3 ans »　 🤡 les confessions arrivent sans filtre　 👑 le journal de nos cicatrices　</span>)}
    </div></div>
    <header className="masthead">
      <button type="button" className="theme-toggle" title="Changer d’ambiance" aria-label="Changer l’ambiance jour/nuit" onClick={() => { const next = theme === 'dark' ? 'light' : 'dark'; setTheme(next); localStorage.setItem('memd-theme', next); document.documentElement.dataset.theme = next; }}>{theme === 'dark' ? '☀️' : '🌙'}</button>
      <h1 className="brand">
        <span className="sr-only">Mon Ex M&apos;a Dit — confessions anonymes</span>
        <Image src="/logo-mon-ex-ma-dit.png" alt="" width={2720} height={1600} priority sizes="(max-width: 480px) 165vw, 630px" />
      </h1>
      <p className="tagline">Regrets, aveux, honte et coups durs. Anonyme, gratuit, sans pitié.</p>
    </header>
    <nav className="cat-tabs" aria-label="Catégories">{CATEGORIES.map(cat => <button key={cat.id} type="button" className={`cat-tab ${category === cat.id ? 'active' : ''}`} aria-current={category === cat.id ? 'page' : undefined} onClick={() => setCategory(cat.id)}>{cat.emoji} {cat.label}</button>)}</nav>
    <main className="feed" id="fil">
      {shownFeatured && <div className="featured-wrap"><span className="featured-tag">🔥 confession du jour</span><Card item={shownFeatured} featured onReact={react} onShare={share} /></div>}
      {loading && <p className="feed-message" role="status">Les confessions arrivent…</p>}
      {!loading && error && <div className="feed-message" role="alert"><p>{error}</p><button type="button" className="btn-ghost" onClick={() => setReloadKey(current => current + 1)}>Réessayer</button></div>}
      {!loading && !error && feedItems.length === 0 && !shownFeatured && <p className="feed-message">Aucune confession pour le moment. La première sera peut-être la tienne&nbsp;!</p>}
      {feedItems.map(item => <Card key={item.id} item={item} onReact={react} onShare={share} />)}
      {cursor && <button type="button" className="load-more" disabled={loadingMore} onClick={() => void loadMore()}>{loadingMore ? 'Chargement…' : 'Lire la suite ↓'}</button>}
    </main>
    <button ref={fabRef} type="button" className="fab" onClick={() => { setFormError(''); setModalOpen(true); }}>✍️ Publier ma confession</button>
    {modalOpen && <div className="modal-overlay open" onMouseDown={event => { if (event.target === event.currentTarget) setModalOpen(false); }}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="publish-title" onSubmit={event => void publish(event)}>
        <h2 id="publish-title">Balance tout</h2>
        <label className="field-label" htmlFor="quoteInput">Ta confession</label>
        <textarea ref={textareaRef} id="quoteInput" placeholder="Raconte..." maxLength={240} required value={text} onChange={event => setText(event.target.value)} />
        <span className="char-count">{text.length}/240</span>
        <label className="field-label" htmlFor="categoryInput">Catégorie</label>
        <select id="categoryInput" value={publishCategory} onChange={event => setPublishCategory(event.target.value as CategoryId)}>{CATEGORIES.filter(cat => cat.id !== 'toutes').map(cat => <option key={cat.id} value={cat.id}>{cat.emoji} {cat.label}</option>)}</select>
        <label className="field-label" htmlFor="handleInput">Pseudo (optionnel)</label>
        <input id="handleInput" type="text" placeholder="Anonyme par défaut" maxLength={24} value={handle} onChange={event => setHandle(event.target.value)} />
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <div className="modal-actions"><button type="button" className="btn-ghost" onClick={() => setModalOpen(false)}>Annuler</button><button type="submit" className="btn-primary" disabled={publishing}>{publishing ? 'Publication…' : 'Publier'}</button></div>
      </form>
    </div>}
    {notice && <div className="toast" role="status" onClick={() => setNotice('')}>{notice}</div>}
    <footer>© Mon Ex M&apos;a Dit By Z@Ro — un espace pour rire de ses cicatrices.</footer>
  </>;
}
