import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const demoStreams = [
  { id: 't1', platform: 'Twitch', channel: 'pixel_nomad', title: 'Late night exploration and chill', category: 'Just Chatting', viewers: 18, language: 'English', tags: ['Chill', 'Community'], url: 'https://www.twitch.tv/directory' },
  { id: 't2', platform: 'Twitch', channel: 'mira_builds', title: 'Building a tiny cozy village', category: 'Minecraft', viewers: 7, language: 'English', tags: ['Creative', 'Building'], url: 'https://www.twitch.tv/directory' },
  { id: 'y1', platform: 'YouTube Live', channel: 'NightSignal', title: 'Ambient radio — live from the city', category: 'Music', viewers: 124, language: 'English', tags: ['Music', 'Ambient'], url: 'https://www.youtube.com/live' },
  { id: 'k1', platform: 'Kick', channel: 'retro_arcade', title: 'Old games, no guides', category: 'Retro', viewers: 23, language: 'English', tags: ['Retro', 'Gaming'], url: 'https://kick.com' },
  { id: 't3', platform: 'Twitch', channel: 'drawnbykai', title: 'Sketching characters with chat', category: 'Art', viewers: 4, language: 'English', tags: ['Art', 'Drawing'], url: 'https://www.twitch.tv/directory' },
  { id: 'y2', platform: 'YouTube Live', channel: 'OpenDecks', title: 'Vinyl session — deep house', category: 'Music', viewers: 51, language: 'English', tags: ['DJ', 'House'], url: 'https://www.youtube.com/live' }
];

const categories = ['Any category', 'Just Chatting', 'Gaming', 'Minecraft', 'Music', 'Art', 'Retro', 'Hot Tubs', 'Pools'];

function App() {
  const [mode, setMode] = useState('random');
  const [category, setCategory] = useState('Any category');
  const [maxViewers, setMaxViewers] = useState(30);
  const [stream, setStream] = useState(null);
  const [seen, setSeen] = useState([]);
  const [adultEnabled, setAdultEnabled] = useState(false);
  const [adultPrompt, setAdultPrompt] = useState(false);

  const candidates = useMemo(() => (mode === 'adult' ? [] : demoStreams).filter((item) => {
    if (seen.includes(item.id)) return false;
    if (mode === 'small' && item.viewers > maxViewers) return false;
    if (mode === 'category' && category !== 'Any category' && item.category !== category) return false;
    return true;
  }), [mode, category, maxViewers, seen]);

  function discover() {
    if (mode === 'adult') { setStream(null); return; }
    const pool = candidates.length ? candidates : demoStreams.filter((item) => {
      if (mode === 'small' && item.viewers > maxViewers) return false;
      if (mode === 'category' && category !== 'Any category' && item.category !== category) return false;
      return true;
    });
    if (!pool.length) { setStream(null); return; }
    const next = pool[Math.floor(Math.random() * pool.length)];
    setStream(next);
    setSeen((old) => [...old.slice(-19), next.id]);
  }

  function chooseMode(next) {
    if (next === 'adult' && !adultEnabled) { setAdultPrompt(true); return; }
    setMode(next);
    setStream(null);
  }

  return <main className="shell">
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark">R</span><span>random<span className="brand-accent">stream</span></span></a>
      <div className="top-note"><span className="live-dot" /> LIVE DISCOVERY</div>
      <button className="age-link" onClick={() => setAdultPrompt(true)}>18+ MODE</button>
    </header>

    <section className="hero">
      <div className="eyebrow"><span /> THE INTERNET IS LIVE</div>
      <h1>Find your next<br /><em>rabbit hole.</em></h1>
      <p className="subtitle">One click. One random stream. Somewhere out there, someone is live right now.</p>
    </section>

    <section className="discover-panel">
      <div className="mode-tabs" role="tablist" aria-label="Discovery mode">
        <button className={mode === 'random' ? 'active' : ''} onClick={() => chooseMode('random')}>✳ Random stream</button>
        <button className={mode === 'small' ? 'active' : ''} onClick={() => chooseMode('small')}>↘ Small streams</button>
        <button className={mode === 'category' ? 'active' : ''} onClick={() => chooseMode('category')}>⌕ By category</button>
        <button className={mode === 'adult' ? 'active adult-tab' : 'adult-tab'} onClick={() => chooseMode('adult')}>18+ After dark</button>
      </div>

      {(mode === 'category' || mode === 'small') && <div className="filters">
        {mode === 'category' ? <label>Pick a category<select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((c) => <option key={c}>{c}</option>)}</select></label> : <label>Maximum viewers<select value={maxViewers} onChange={(e) => setMaxViewers(Number(e.target.value))}><option value="10">10 viewers</option><option value="30">30 viewers</option><option value="50">50 viewers</option><option value="100">100 viewers</option><option value="250">250 viewers</option></select></label>}
      </div>}

      <div className="result-area">
        {mode === 'adult' ? <div className="empty-state adult-empty"><div className="radar">18+</div><p>Adult providers are not connected yet.</p><span>This section will only show adult streams after provider and age-assurance integration.</span></div> : stream ? <article className="stream-card">
          <div className="stream-card-top"><span className="platform">{stream.platform}</span><span className="viewers"><i /> {stream.viewers.toLocaleString()} watching</span></div>
          <div className="stream-avatar">{stream.channel.slice(0, 1).toUpperCase()}</div>
          <div className="stream-info"><h2>{stream.channel}</h2><p>{stream.title}</p><div className="chips"><span>{stream.category}</span><span>{stream.language}</span>{stream.tags.map((tag) => <span key={tag}>{tag}</span>)}</div></div>
          <a className="open-stream" href={stream.url} target="_blank" rel="noreferrer">Open stream ↗</a>
        </article> : <div className="empty-state"><div className="radar">✳</div><p>Your next stream is one click away.</p><span>Pick a mode and let randomness do its thing.</span></div>}
      </div>
      <button className="discover-button" onClick={discover}><span>✳</span>{mode === 'adult' ? 'ADULT MODE — COMING SOON' : stream ? 'ANOTHER ONE' : 'FIND A RANDOM STREAM'}<b>↗</b></button>
      <div className="panel-foot"><span>NO ACCOUNT NEEDED</span><span>RECENTLY SEEN STREAMS ARE SKIPPED</span></div>
    </section>

    <footer><span>RANDOMSTREAM <b>·</b> DISCOVER THE LIVE INTERNET</span><span className="demo-label">PREVIEW BUILD · DEMO STREAM DATA</span></footer>

    {adultPrompt && <div className="modal-backdrop"><section className="age-modal" role="dialog" aria-modal="true" aria-labelledby="age-title"><div className="modal-symbol">18+</div><h2 id="age-title">Enter the after dark zone?</h2><p>This area is intended for adults only and may include links to third-party adult livestream platforms. You must be of legal age where you live. Explicit previews are never shown outside this section.</p><div className="modal-actions"><button className="cancel" onClick={() => setAdultPrompt(false)}>Go back</button><button className="confirm" onClick={() => { setAdultEnabled(true); setMode('adult'); setStream(null); setAdultPrompt(false); }}>I am of legal age</button></div><small>Age confirmation here is a prototype, not legal age verification.</small></section></div>}
  </main>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
