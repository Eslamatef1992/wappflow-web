// "Talk to sales" live chat. Visitors write here; the WappFlow team replies from the admin dashboard.
// The conversation is kept in this browser (localStorage), so it is still there after a refresh.
import { useEffect, useRef, useState } from 'react';
import { Icon } from './icons.jsx';
import { API_URL } from './config.js';

const cx = (...c) => c.filter(Boolean).join(' ');
const KEY = 'wf_chat';
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } },
  set(v) { try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* ignore */ } },
};

const T = {
  en: {
    title: 'Talk to sales', team: 'WappFlow team', online: 'We usually reply within a few minutes',
    hello: 'Hi! 👋 Ask us anything about WappFlow: plans, setup, or connecting your WhatsApp number.',
    name: 'Your name', contact: 'WhatsApp number or email (optional)', contactHint: 'So we can reach you if you leave the page.',
    message: 'How can we help?', start: 'Start chat', send: 'Send', placeholder: 'Write a message…',
    whatsapp: 'Prefer WhatsApp? Message us there', close: 'Close chat', open: 'Chat with us', newChat: 'Start a new chat',
    error: 'Could not send. Please try again.', waiting: 'Thanks! A member of our team will reply here shortly.',
  },
  ar: {
    title: 'تحدث مع المبيعات', team: 'فريق WappFlow', online: 'نرد عادةً خلال دقائق',
    hello: 'مرحباً! 👋 اسألنا أي شيء عن WappFlow: الباقات أو الإعداد أو ربط رقم واتساب الخاص بك.',
    name: 'اسمك', contact: 'رقم واتساب أو البريد الإلكتروني (اختياري)', contactHint: 'لنتواصل معك إذا غادرت الصفحة.',
    message: 'كيف يمكننا مساعدتك؟', start: 'ابدأ المحادثة', send: 'إرسال', placeholder: 'اكتب رسالة…',
    whatsapp: 'تفضّل واتساب؟ راسلنا هناك', close: 'إغلاق المحادثة', open: 'تحدث معنا', newChat: 'ابدأ محادثة جديدة',
    error: 'تعذر الإرسال. حاول مرة أخرى.', waiting: 'شكراً! سيرد عليك أحد أعضاء فريقنا هنا قريباً.',
  },
};

async function api(method, path, body) {
  const res = await fetch(`${API_URL}${path}`, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || data.message || 'error');
  return data;
}

/** Open the chat from anywhere on the page: window.dispatchEvent(new Event('wf-open-chat')) */
export const openChat = () => window.dispatchEvent(new Event('wf-open-chat'));

export default function LiveChat({ lang, whatsapp }) {
  const t = T[lang] || T.en;
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(() => store.get()); // { token, seen }
  const [messages, setMessages] = useState([]);
  const [form, setForm] = useState({ name: '', contact: '', message: '', website: '' });
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [unread, setUnread] = useState(0);
  const bottom = useRef(null);
  const lastId = messages.at(-1)?.id || 0;

  useEffect(() => {
    const fn = () => setOpen(true);
    window.addEventListener('wf-open-chat', fn);
    return () => window.removeEventListener('wf-open-chat', fn);
  }, []);

  // load the conversation, then poll for replies (often while open, slowly while closed)
  useEffect(() => {
    if (!session?.token) return undefined;
    let alive = true;
    let after = 0;
    const tick = async () => {
      try {
        const r = await api('GET', `/api/chat/${session.token}${after ? `?after=${after}` : ''}`);
        if (!alive) return;
        if (r.messages.length) {
          after = r.messages.at(-1).id;
          setMessages((m) => [...m, ...r.messages.filter((x) => !m.some((y) => y.id === x.id))]);
        }
      } catch (e) {
        if (alive && /not found/i.test(e.message)) { store.set(null); setSession(null); setMessages([]); }
      }
    };
    tick();
    const id = setInterval(tick, open ? 4000 : 20000);
    return () => { alive = false; clearInterval(id); };
  }, [session?.token, open]);

  // unread replies while the box is closed
  useEffect(() => {
    if (open) { setUnread(0); if (session && lastId) { const s = { ...session, seen: lastId }; store.set(s); } return; }
    const seen = session?.seen || 0;
    setUnread(messages.filter((m) => m.sender === 'admin' && m.id > seen).length);
  }, [open, messages.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (open) bottom.current?.scrollIntoView({ block: 'end' }); }, [open, messages.length]);

  const start = async (e) => {
    e.preventDefault();
    setSending(true); setError('');
    try {
      const r = await api('POST', '/api/chat/start', { ...form, lang, page: window.location.pathname + window.location.hash });
      const s = { token: r.token, seen: r.messages.at(-1)?.id || 0 };
      store.set(s); setSession(s); setMessages(r.messages);
    } catch (err) { setError(err.message === 'error' ? t.error : err.message); }
    setSending(false);
  };
  const send = async (e) => {
    e?.preventDefault();
    const body = text.trim();
    if (!body) return;
    setSending(true); setError('');
    try {
      const m = await api('POST', `/api/chat/${session.token}/messages`, { body });
      setText('');
      setMessages((x) => (x.some((y) => y.id === m.id) ? x : [...x, m]));
    } catch { setError(t.error); }
    setSending(false);
  };
  const time = (ts) => new Date(ts).toLocaleTimeString(lang === 'ar' ? 'ar-KW-u-nu-latn' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
  const onlyVisitor = messages.length > 0 && messages.every((m) => m.sender === 'visitor');

  return (
    <div className="fixed bottom-5 end-5 z-50 flex flex-col items-end gap-3" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {open && (
        <div role="dialog" aria-label={t.title} className="w-[min(380px,calc(100vw-40px))] h-[min(560px,calc(100dvh-110px))] bg-white rounded-2xl shadow-[0_24px_60px_-20px_rgba(10,25,40,.45)] border border-line flex flex-col overflow-hidden">
          <header className="bg-ink text-white px-4 py-3 flex items-center gap-3">
            <span className="size-9 rounded-full bg-signal grid place-items-center shrink-0"><Icon name="chat" size={18} /></span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-tight">{t.title}</p>
              <p className="text-[12.5px] text-white/70 flex items-center gap-1.5"><span className="size-2 rounded-full bg-signal-glow" />{t.online}</p>
            </div>
            <button onClick={() => setOpen(false)} aria-label={t.close} className="size-8 grid place-items-center rounded-full hover:bg-white/10"><Icon name="x" size={18} /></button>
          </header>
          <div className="flex-1 overflow-y-auto bg-[#efeae2] px-3 py-4 space-y-2">
            <div className="flex"><div className="max-w-[85%] bg-white rounded-xl rounded-ss-sm px-3 py-2 text-[14.5px] shadow-[0_1px_0_rgba(0,0,0,.06)]"><p className="text-[12px] font-semibold text-signal-deep mb-0.5">{t.team}</p>{t.hello}</div></div>
            {messages.map((m) => (
              <div key={m.id} className={cx('flex', m.sender === 'visitor' ? 'justify-end' : 'justify-start')}>
                <div className={cx('max-w-[85%] rounded-xl px-3 py-2 text-[14.5px] shadow-[0_1px_0_rgba(0,0,0,.06)]', m.sender === 'visitor' ? 'bg-[#d9fdd3] rounded-se-sm' : 'bg-white rounded-ss-sm')}>
                  {m.sender === 'admin' && <p className="text-[12px] font-semibold text-signal-deep mb-0.5">{t.team}</p>}
                  <p className="whitespace-pre-wrap" dir="auto">{m.body}</p>
                  <p className="text-[11px] text-ink-3 text-end mt-0.5">{time(m.created_at)}</p>
                </div>
              </div>
            ))}
            {onlyVisitor && <p className="text-center text-[12.5px] text-ink-3 px-4 pt-1">{t.waiting}</p>}
            <div ref={bottom} />
          </div>
          {!session ? (
            <form onSubmit={start} className="border-t border-line p-3 space-y-2 bg-white">
              <input className="wf-chat-field" required maxLength={120} placeholder={t.name} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
              <input className="wf-chat-field" maxLength={160} placeholder={t.contact} title={t.contactHint} value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} autoComplete="tel" dir="auto" />
              <input className="hidden" tabIndex={-1} aria-hidden="true" autoComplete="off" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} name="website" />
              <textarea className="wf-chat-field resize-none" required rows={2} maxLength={2000} placeholder={t.message} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} dir="auto" />
              {error && <p className="text-[13px] text-red-700">{error}</p>}
              <button className="wf-btn wf-btn-primary w-full" disabled={sending}>{t.start}</button>
              {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="block text-center text-[12.5px] text-ink-3 hover:text-ink">{t.whatsapp}</a>}
            </form>
          ) : (
            <form onSubmit={send} className="border-t border-line p-2.5 flex gap-2 items-end bg-white">
              <textarea className="wf-chat-field flex-1 resize-none max-h-32" rows={1} maxLength={2000} placeholder={t.placeholder} value={text} dir="auto"
                onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
              <button className="size-10 shrink-0 rounded-full bg-signal text-white grid place-items-center disabled:opacity-50" disabled={sending || !text.trim()} aria-label={t.send}>
                <Icon name="send" size={18} className={lang === 'ar' ? '-scale-x-100' : ''} />
              </button>
            </form>
          )}
          {session && error && <p className="px-3 pb-2 text-[13px] text-red-700 bg-white">{error}</p>}
        </div>
      )}
      <button onClick={() => setOpen((o) => !o)} aria-label={open ? t.close : t.open}
        className="relative size-14 rounded-full bg-signal text-white shadow-[0_12px_30px_-8px_rgba(15,138,79,.7)] grid place-items-center hover:bg-signal-deep transition-colors">
        <Icon name={open ? 'x' : 'chat'} size={26} />
        {!open && unread > 0 && <span className="absolute -top-1 -end-1 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-bold grid place-items-center">{unread}</span>}
      </button>
    </div>
  );
}
