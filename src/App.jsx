import React, { useState, useMemo } from 'react';
import syllabus from './data/syllabus.json';
import './index.css';

/* ═══════════════════════
   MAIN APP
   ═══════════════════════ */
function App() {
  const [searchTerm, setSearchTerm] = useState('');
  const [difficulty, setDifficulty] = useState('All');
  const [blind75, setBlind75] = useState(false);
  const [activeId, setActiveId] = useState(null);

  // Completion tracking (persisted in localStorage)
  const [completed, setCompleted] = useState(() => {
    try { return JSON.parse(localStorage.getItem('dsa-completed') || '{}'); }
    catch { return {}; }
  });

  const toggleComplete = (patternId, probId) => {
    const key = `${patternId}-${probId}`;
    setCompleted(prev => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem('dsa-completed', JSON.stringify(next));
      return next;
    });
  };

  const completedCount = Object.values(completed).filter(Boolean).length;

  const filtered = useMemo(() => {
    return syllabus.map(pattern => {
      const probs = pattern.problems.filter(p => {
        if (searchTerm && !p.title.toLowerCase().includes(searchTerm.toLowerCase())) return false;
        if (difficulty !== 'All' && p.difficulty !== difficulty) return false;
        if (blind75 && !p.isBlind75) return false;
        return true;
      });
      return { ...pattern, problems: probs };
    }).filter(p => p.problems.length > 0);
  }, [searchTerm, difficulty, blind75]);

  const totalCount = syllabus.flatMap(p => p.problems).length;
  const filteredCount = filtered.flatMap(p => p.problems).length;
  const activePattern = activeId ? (filtered.find(p => p.id === activeId) || syllabus.find(p => p.id === activeId)) : null;

  const goOverview = () => { setActiveId(null); setSearchTerm(''); };
  const goPattern = (id) => { setActiveId(id); setSearchTerm(''); };

  const isSearching = searchTerm !== '' || difficulty !== 'All' || blind75;

  return (
    <>
      {/* TOP BAR */}
      <header className="topbar">
        <div className="topbar-logo" onClick={goOverview}>
          <span className="l1">D</span><span className="l2">S</span><span className="l3">A</span>
          <span className="l4"> Hub</span>
        </div>
        <div className="topbar-search">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            type="text"
            placeholder={activeId ? `Search in ${activePattern?.title || ''}...` : 'Search problems...'}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="topbar-chips">
          {['All', 'Easy', 'Medium', 'Hard'].map(d => (
            <button key={d} className={`chip ${difficulty === d ? 'active' : ''}`} onClick={() => setDifficulty(d)}>{d}</button>
          ))}
          <button className={`chip ${blind75 ? 'active' : ''}`} onClick={() => setBlind75(!blind75)}>Blind 75</button>
        </div>
      </header>

      <div className="layout">
        {/* SIDEBAR */}
        <nav className="sidebar">
          <button className={`sb-item ${!activeId ? 'active' : ''}`} onClick={goOverview}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
            Overview
          </button>
          <div className="sb-divider"/>
          <div className="sb-label">Patterns</div>
          <div className="sb-scroll">
            {syllabus.map(p => (
              <button key={p.id} className={`sb-item ${activeId === p.id ? 'active' : ''}`} onClick={() => goPattern(p.id)}>
                <span className="sb-num">{p.id}</span>
                <span className="sb-text">{p.title}</span>
                <span className="sb-count">{p.problems.length}</span>
              </button>
            ))}
          </div>
        </nav>

        {/* MAIN */}
        <main className="main">

          {/* OVERVIEW */}
          {!activeId && !isSearching && (
            <>
              <div className="info-line">
                {totalCount} problems · {syllabus.length} patterns
              </div>

              <div className="stat-row">
                <div className="stat total"><span className="sv">{totalCount}</span><span className="sl">Total</span></div>
                <div className="stat easy"><span className="sv">{syllabus.flatMap(p=>p.problems).filter(p=>p.difficulty==='Easy').length}</span><span className="sl">Easy</span></div>
                <div className="stat medium"><span className="sv">{syllabus.flatMap(p=>p.problems).filter(p=>p.difficulty==='Medium').length}</span><span className="sl">Medium</span></div>
                <div className="stat hard"><span className="sv">{syllabus.flatMap(p=>p.problems).filter(p=>p.difficulty==='Hard').length}</span><span className="sl">Hard</span></div>
              </div>

              <div className="pattern-grid">
                {syllabus.map(p => (
                  <div key={p.id} className="pg-row" onClick={() => goPattern(p.id)}>
                    <span className="pg-num">{p.id}</span>
                    <span className="pg-title">{p.title}</span>
                    <span className="pg-count">{p.problems.length}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* SEARCH RESULTS */}
          {!activeId && isSearching && (
            <>
              <div className="info-line">
                {filteredCount} results{searchTerm ? ` for "${searchTerm}"` : ''}
              </div>
              {filtered.length > 0 ? filtered.map(pattern => (
                <div key={pattern.id} className="group">
                  <div className="group-title" onClick={() => goPattern(pattern.id)}>{pattern.title}</div>
                  {pattern.problems.map(prob => {
                    const done = completed[`${pattern.id}-${prob.id}`];
                    return (
                    <ProblemRow key={`${pattern.id}-${prob.id}`} prob={prob} done={done} onToggle={() => toggleComplete(pattern.id, prob.id)} />
                    );
                  })}
                </div>
              )) : (
                <div className="empty">
                  <p>No problems match your filters.</p>
                  <button className="reset-btn" onClick={() => { setSearchTerm(''); setDifficulty('All'); setBlind75(false); }}>Reset</button>
                </div>
              )}
            </>
          )}

          {/* PATTERN DETAIL */}
          {activeId && activePattern && (
            <>
              <div className="detail-top">
                <div className="detail-crumb">
                  <span className="crumb-link" onClick={goOverview}>DSA Hub</span>
                  <span className="crumb-sep">›</span>
                  <span>{activePattern.title}</span>
                </div>
                <h1 className="detail-title">{activePattern.title}</h1>
                {activePattern.description && <p className="detail-desc">{activePattern.description}</p>}
                <div className="detail-stats">
                  <span>{activePattern.problems.length} problems</span>
                  <span>·</span>
                  <span className="ds-easy">{activePattern.problems.filter(p=>p.difficulty==='Easy').length} Easy</span>
                  <span className="ds-med">{activePattern.problems.filter(p=>p.difficulty==='Medium').length} Medium</span>
                  <span className="ds-hard">{activePattern.problems.filter(p=>p.difficulty==='Hard').length} Hard</span>
                </div>
              </div>
              <div className="problem-list">
                {activePattern.problems.map(prob => {
                const done = completed[`${activePattern.id}-${prob.id}`];
                return (
                  <ProblemRow key={prob.id} prob={prob} done={done} onToggle={() => toggleComplete(activePattern.id, prob.id)} />
                );
              })}
              </div>
              {activePattern.problems.length === 0 && (
                <div className="empty">
                  <p>No problems match filters in this pattern.</p>
                  <button className="reset-btn" onClick={() => { setDifficulty('All'); setBlind75(false); }}>Reset Filters</button>
                </div>
              )}
            </>
          )}

          {activeId && !activePattern && (
            <div className="empty">
              <p>No matching problems.</p>
              <button className="reset-btn" onClick={() => { setDifficulty('All'); setBlind75(false); }}>Reset</button>
            </div>
          )}
        </main>
      </div>

      <footer className="gfooter">DSA Hub · {totalCount} problems · {new Date().getFullYear()}</footer>
    </>
  );
}

/* ═══════════════════════
   PROBLEM ROW — Checkbox + clean layout
   ═══════════════════════ */
function ProblemRow({ prob, done, onToggle }) {
  const dc = prob.difficulty.toLowerCase();
  return (
    <div className={`p-row ${done ? 'p-done' : ''}`}>
      <label className="p-check" onClick={e => e.stopPropagation()}>
        <input type="checkbox" checked={!!done} onChange={onToggle} />
        <span className="p-checkmark" />
      </label>
      <span className="p-num">{prob.id}.</span>
      {prob.link ? (
        <a href={prob.link} target="_blank" rel="noopener noreferrer" className="p-title">{prob.title}</a>
      ) : (
        <span className="p-title">{prob.title}</span>
      )}
      <span className={`p-diff ${dc}`}>{prob.difficulty}</span>
      {prob.isBlind75 && <span className="p-blind">75</span>}
      {prob.link && (
        <svg className="p-ext" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
      )}
    </div>
  );
}

export default App;
