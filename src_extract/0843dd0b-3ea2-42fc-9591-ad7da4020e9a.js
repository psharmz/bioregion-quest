/* ------------------------------------------------------------------ *
 *  IssuesView — a single row of issue titles; click a title to expand
 *  that issue's panel INLINE on the page (no modal, no new page).
 * ------------------------------------------------------------------ */
(function () {
  const { useState, useEffect, useRef } = React;

  // per-issue highlight colour (icon + active underline)
  const TAB_COLORS = {
    water: '#5AA9E6',        // blue
    waste: '#E0594E',        // red
    livelihoods: '#5DB87A',  // green
  };

  // field-journal line glyphs, one per issue (stroke = currentColor)
  const ICONS = {
    water: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
           strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3s-6.5 7.2-6.5 11.5a6.5 6.5 0 0 0 13 0C18.5 10.2 12 3 12 3Z" />
      </svg>
    ),
    waste: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
           strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
        <path d="M6.5 7l.9 12.1a1 1 0 0 0 1 .9h7.2a1 1 0 0 0 1-.9L17.5 7" />
        <path d="M10 11v6M14 11v6" />
      </svg>
    ),
    livelihoods: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
           strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 21v-8" />
        <path d="M12 13c0-3-2.6-5-6-5 0 3 2.6 5 6 5Z" />
        <path d="M12 13c0-3.4 2.6-6 6-6 0 3.4-2.6 6-6 6Z" />
      </svg>
    ),
  };

  function IssuesView({ initialOpen }) {
    const issues = window.HIMALAYA.issues;
    const [openId, setOpenId] = useState(() => initialOpen || null);
    const panelRef = useRef(null);

    useEffect(() => {
      const k = (e) => { if (e.key === 'Escape') setOpenId(null); };
      window.addEventListener('keydown', k);
      return () => window.removeEventListener('keydown', k);
    }, []);

    const issue = openId ? issues.find((i) => i.id === openId) : null;
    const tabs = issues.filter((it) => !it.caseStudy);
    const studies = issues.filter((it) => it.caseStudy);

    return (
      <div className={'issues' + (issue ? ' has-open' : '')}>
        <div className="issues-head">
          <div className="issues-tabs" role="tablist" aria-label="Issues">
            <div className="issues-tabs-track">
              {tabs.map((it) => (
                <button key={it.id} role="tab" aria-selected={openId === it.id}
                  className={'issue-tab' + (openId === it.id ? ' is-active' : '')}
                  style={{ '--strip': it.strip, '--tab': TAB_COLORS[it.id] }}
                  onClick={() => setOpenId(openId === it.id ? null : it.id)}>
                  {ICONS[it.id] && <span className="i-ico" aria-hidden="true">{ICONS[it.id]}</span>}
                  <span className="i-title">{it.title}</span>
                </button>
              ))}
            </div>
          </div>

          {studies.map((it) => (
            <div className="issues-case-row" key={it.id}>
              <button aria-selected={openId === it.id}
                className={'issue-case' + (openId === it.id ? ' is-active' : '')}
                style={{ '--strip': it.strip }}
                onClick={() => setOpenId(openId === it.id ? null : it.id)}>
                <span className="issue-case-bar" aria-hidden="true"></span>
                <span className="issue-case-t">{it.title}</span>
                <span className="issue-case-arrow" aria-hidden="true">&rarr;</span>
              </button>
            </div>
          ))}
        </div>

        {issue && (
          <div className="issue-inline" key={issue.id}>
            {issue.caseStudy ? (
              <CaseStudyPanel issue={issue} panelRef={panelRef}
                onClose={() => setOpenId(null)} />
            ) : issue.waterPanel || issue.livelihoodsPanel || issue.wastePanel ? (
              <WaterPanel issue={issue} panelRef={panelRef}
                onClose={() => setOpenId(null)} />
            ) : (
              <article ref={panelRef} className={'issue-panel' + (issue.byCountry ? ' dense' : '')}>
                <button className="i-close" onClick={() => setOpenId(null)} aria-label="Close">&times;</button>
                <span className="strip" style={{ background: issue.strip }}></span>
                <span className="i-kicker">{issue.kicker}</span>
                <h2 className="i-h">{issue.title}</h2>
                {issue.story.map((p, i) => (<p key={i} className="i-p">{p}</p>))}
                {issue.byCountry && (
                  <div className="i-bycountry">
                    {issue.byCountry.map(([cid, text]) => {
                      const c = (window.HIMALAYA.countries || []).find((x) => x.id === cid) || {};
                      return (
                        <div key={cid} className="i-cty">
                          <span className="i-cty-name" style={{ color: c.color }}>{(c.name || cid).toUpperCase()}</span>
                          <span className="i-cty-text">{text}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
                {issue.figures && (
                  <div className="i-figs">
                    {issue.figures.map(([n, l]) => (
                      <div key={l} className="i-fig"><b>{n}</b><span>{l}</span></div>
                    ))}
                  </div>
                )}
                {issue.drivers && (
                  <div className="i-drivers">
                    <span className="i-drivers-t">{issue.driversTitle || 'KEY DRIVERS'}</span>
                    <ul>
                      {issue.drivers.map((d) => (<li key={d}>{d}</li>))}
                    </ul>
                  </div>
                )}
              </article>
            )}
          </div>
        )}
      </div>
    );
  }

  window.IssuesView = IssuesView;
})();
