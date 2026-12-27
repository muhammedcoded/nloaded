'use client';

import { FormEvent, useMemo, useState } from 'react';

type CommentItem = { id: string; name: string; comment: string; created_at: string };

export default function ArticleComments({ articleSlug, initialComments = [] }: { articleSlug: string; initialComments?: CommentItem[] }) {
  const [comments, setComments] = useState(initialComments);
  const [name, setName] = useState('');
  const [comment, setComment] = useState('');
  const [answer, setAnswer] = useState('');
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [startedAt] = useState(() => Date.now());
  const challenge = useMemo(() => ({ a: 2 + Math.floor(Math.random() * 8), b: 1 + Math.floor(Math.random() * 8) }), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    if (website) return;
    if (Date.now() - startedAt < 2500) { setMessage('Please take a moment to review your comment before submitting.'); return; }
    setBusy(true);
    try {
      const response = await fetch('/api/comments', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleSlug, name, comment, answer: Number(answer), a: challenge.a, b: challenge.b, website }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to submit your comment.');
      setComments(current => [result.comment, ...current]);
      setName(''); setComment(''); setAnswer(''); setMessage('Your comment has been submitted.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Unable to submit your comment.');
    } finally { setBusy(false); }
  }

  return <section className="article-comments" id="comments">
    <div className="article-comments-heading"><div><span className="eyebrow">JOIN THE CONVERSATION</span><h2>Comments <span>({comments.length})</span></h2></div></div>
    <form className="comment-form" onSubmit={submit}>
      <div className="comment-fields"><label>Your name<input value={name} onChange={e => setName(e.target.value)} required maxLength={70} placeholder="Enter your name" /></label><label className="comment-honeypot" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} /></label></div>
      <label>Your comment<textarea value={comment} onChange={e => setComment(e.target.value)} required minLength={3} maxLength={2000} rows={5} placeholder="Share your thoughts respectfully..." /></label>
      <div className="comment-submit-row"><label className="math-check">Security check: <strong>{challenge.a} + {challenge.b} = ?</strong><input inputMode="numeric" pattern="[0-9]*" value={answer} onChange={e => setAnswer(e.target.value)} required aria-label="Answer to the maths question" placeholder="Answer" /></label><button type="submit" disabled={busy}>{busy ? 'Submitting...' : 'Post comment'}</button></div>
      {message && <p className="comment-message" role="status">{message}</p>}
      <p className="comment-note">Comments are reviewed for spam and inappropriate content before appearing publicly.</p>
    </form>
    <div className="comment-list">{comments.length ? comments.map(item => <article className="comment-item" key={item.id}><div className="comment-avatar">{item.name.slice(0, 1).toUpperCase()}</div><div><div className="comment-meta"><strong>{item.name}</strong><time>{new Date(item.created_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })}</time></div><p>{item.comment}</p></div></article>) : <p className="no-comments">Be the first to comment on this story.</p>}</div>
  </section>;
}
