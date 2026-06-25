/* ------------------------------------------------------------------ *
 *  IssuesView — a single row of issue titles; click a title to expand
 *  that issue's panel INLINE on the page (no modal, no new page).
 * ------------------------------------------------------------------ */
(function () {
  const { useState, useEffect, useRef } = React;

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
                  style={{ '--strip': it.strip }}
                  onClick={() => setOpenId(openId === it.id ? null : it.id)}>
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
