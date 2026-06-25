/* ------------------------------------------------------------------ *
 *  App — title, view switcher (issues/countries/strata), info card.
 * ------------------------------------------------------------------ */
(function () {
  const { useState, useEffect, useRef } = React;
  const { belts, plates, countries, issues } = window.HIMALAYA;
  const allUnits = belts.concat(plates, countries);
  const VIEWS = ['polycrisis', 'issues', 'countries', 'strata'];

  /* ------------------------------------------------------------------ *
   *  CountriesMap — overhead relief map of the bioregion (tab 2).
   *  Public-domain DEMIS shaded relief (66–99°E, 23–40°N), with the
   *  Himalaya arc outlined and the bordering countries labelled.
   * ------------------------------------------------------------------ */
  // Geo bounds of the embedded relief asset (must match the crop).
  const MAP_B = { lon0: 66, lon1: 99, lat0: 23, lat1: 40, w: 1072, h: 655 };
  const mapX = (lon) => (lon - MAP_B.lon0) / (MAP_B.lon1 - MAP_B.lon0) * MAP_B.w;
  const mapY = (lat) => (MAP_B.lat1 - lat) / (MAP_B.lat1 - MAP_B.lat0) * MAP_B.h;
  const mapPt = (lon, lat) => mapX(lon).toFixed(1) + ' ' + mapY(lat).toFixed(1);

  // Bioregion ribbon: north edge W→E, then south edge E→W, closed.
  const ARC_N = [[71.2, 36.6], [73.6, 36.4], [76.0, 34.7], [78.4, 32.9], [80.8, 31.7],
                 [83.6, 30.7], [86.4, 29.8], [89.0, 29.4], [91.4, 29.6], [93.8, 30.0],
                 [96.0, 30.0], [97.1, 29.0]];
  const ARC_S = [[96.7, 27.8], [94.8, 27.2], [92.4, 26.8], [90.0, 26.6], [87.4, 27.0],
                 [84.8, 27.6], [82.2, 28.5], [79.6, 29.7], [77.2, 31.4], [74.8, 33.4],
                 [72.4, 34.7], [70.7, 35.3]];
  // Smooth closed Catmull-Rom spline through the ribbon's outline points.
  function smoothClosed(pts) {
    const n = pts.length;
    let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += ' C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' +
                  c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' +
                  p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
    }
    return d + ' Z';
  }
  const arcD = smoothClosed(ARC_N.concat(ARC_S).map(([lo, la]) => [mapX(lo), mapY(la)]));

  // Country labels. `id` ties an entry to window.HIMALAYA.countries (hover/pin);
  // entries without an id are neighbours shown for context only.
  const MAP_LABELS = [
    { id: 'c-afghanistan', t: 'AFGHANISTAN', lon: 68.6, lat: 34.0 },
    { id: 'c-pakistan',    t: 'PAKISTAN',    lon: 69.8, lat: 30.2 },
    { id: 'c-india',       t: 'INDIA',       lon: 79.4, lat: 25.6 },
    { id: 'c-china',       t: 'CHINA',       lon: 86.5, lat: 33.6 },
    { id: 'c-nepal',       t: 'NEPAL',       lon: 83.2, lat: 28.7 },
    { id: 'c-bhutan',      t: 'BHUTAN',      lon: 90.5, lat: 27.5 },
    { id: 'c-bangladesh',  t: 'BANGLADESH',  lon: 90.0, lat: 24.1 },
    { t: 'MYANMAR', lon: 97.2, lat: 24.7 },
  ];

  // Rotated feature label: midpoint + bearing between two geo anchors.
  function featurePlacement(a, b) {
    const x1 = mapX(a[0]), y1 = mapY(a[1]), x2 = mapX(b[0]), y2 = mapY(b[1]);
    const ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    return { x: (x1 + x2) / 2, y: (y1 + y2) / 2, rot: ang };
  }
  const FEAT_RANGE = featurePlacement([76.5, 32.6], [83.5, 29.8]); // along the arc
  const FEAT_PLATEAU = { x: mapX(89.5), y: mapY(35.8) };

  function CountriesMap({ activeId, mapHighlight, onHover, onPin }) {
    const src = (window.__resources && window.__resources['relief-map']) || '';
    const colorOf = (id) => {
      const c = (countries || []).find((x) => x.id === id);
      return c ? c.color : '#1b2230';
    };
    return (
      <div className="cmap">
        {src && <img className="cmap-img" src={src} alt="Shaded relief of the Himalaya bioregion" />}
        <div className="cmap-shade" aria-hidden="true" />
        <svg className="cmap-svg" viewBox={`0 0 ${MAP_B.w} ${MAP_B.h}`}
             preserveAspectRatio="xMidYMid slice">
          <path className="cmap-arc-halo" d={arcD} />
          <path className="cmap-arc" d={arcD} />
          <text className="cmap-feature" x={FEAT_PLATEAU.x} y={FEAT_PLATEAU.y}
                textAnchor="middle">TIBETAN PLATEAU</text>
          <text className="cmap-feature" textAnchor="middle"
                transform={`translate(${FEAT_RANGE.x} ${FEAT_RANGE.y}) rotate(${FEAT_RANGE.rot})`}>
            HIMALAYAN MOUNTAIN RANGE
          </text>
          {MAP_LABELS.map((l) => {
            const on = l.id && (activeId === l.id || (mapHighlight || []).indexOf(l.id) >= 0);
            const interactive = !!l.id;
            return (
              <text key={l.t} x={mapX(l.lon)} y={mapY(l.lat)} textAnchor="middle"
                    className={'cmap-label' + (interactive ? ' hot' : '') + (on ? ' on' : '')}
                    fill={on ? colorOf(l.id) : undefined}
                    style={{ pointerEvents: interactive ? 'all' : 'none', cursor: interactive ? 'pointer' : 'default' }}
                    onMouseEnter={interactive ? () => onHover(l.id) : undefined}
                    onMouseLeave={interactive ? () => onHover(null) : undefined}
                    onClick={interactive ? () => onPin(l.id) : undefined}>{l.t}</text>
            );
          })}
        </svg>
      </div>
    );
  }

  function TitleBlock() {
    return (
      <header className="title">
        <span className="title-stamp" aria-hidden="true">Third Pole</span>
        <h1>The Himalaya<br /><em>Bioregion</em></h1>
      </header>
    );
  }

  function ViewSwitch({ view, setView }) {
    const items = [['strata', 'STRATA', '3'], ['countries', 'COUNTRIES', '2'], ['issues', 'ISSUES', '1'], ['polycrisis', 'POLYCRISIS', '0']];
    return (
      <nav className="views">
        {items.map(([id, label, key]) => (
          <button key={id} className={'vw' + (view === id ? ' on' : '')} onClick={() => setView(id)}>
            <span className="vw-k">{key}</span>{label}
          </button>
        ))}
      </nav>
    );
  }

  const TAG_LABELS = { water: 'WATER', waste: 'WASTE & TOURISM', livelihoods: 'LIVELIHOODS', legibility: 'GOVERNANCE' };

  // Docent-voiced doorways from a country card into the full issue room.
  // Override per issue; otherwise derive a friendly phrase from the issue title.
  const ISSUE_CTA = {
    water:       'See all Himalayan water issues',
    livelihoods: 'See all livelihood issues',
    waste:       'See all waste & tourism issues',
    legibility:  'See all indigenous knowledge',
  };
  const ctaFor = (iss) => ISSUE_CTA[iss.id] || ('See all ' + iss.title.toLowerCase());

  function InfoCard({ belt, pinned, goIssue }) {
    const [shown, setShown] = useState(null);
    const [open, setOpen] = useState(false);
    useEffect(() => {
      if (belt) { setShown(belt); setOpen(true); }
      else { setOpen(false); }
    }, [belt]);
    if (!shown) return null;
    const b = shown;
    // far-west countries sit on the LEFT of the relief map; flip their card to
    // the right so the panel never covers the country it describes.
    const sideRight = b.id === 'c-pakistan' || b.id === 'c-afghanistan';
    const isBelt = !!b.story;
    const facts = b.facts || (isBelt
      ? [['Geology', b.geo, 1]].concat(b.water ? [['Water', b.water, 0]] : []).concat(b.knowledge ? [['Knowledge', b.knowledge, 0]] : [])
      : [['Rock', b.rock, 0], ['Elevation', b.elevation, 1], ['Age', b.age, 1], ['Bounding', b.fault, 1]]);
    // For a country, gather its own lines threaded through the Issues room.
    const threads = (!isBelt && b.id)
      ? issues.reduce((acc, iss) => {
          const row = (iss.byCountry || []).find((r) => r[0] === b.id);
          if (row) acc.push({ id: iss.id, title: iss.title, strip: iss.strip, text: row[1] });
          return acc;
        }, [])
      : [];
    return (
      <aside className={'infocard' + (open ? ' open' : '') + (pinned ? ' pinned' : '') + (sideRight ? ' infocard--right' : '')}>
        <div className="ic-top">
          <span className="ic-sw" style={{ background: b.color }} />
          <div className="ic-head">
            <div className="ic-sub">{b.sub}</div>
            <h2 className="ic-name">{b.name}</h2>
          </div>
          {pinned && <span className="ic-pin">PINNED</span>}
        </div>
        <p className="ic-blurb">{isBelt ? b.story : b.blurb}</p>
        <dl className="ic-data">
          {facts.map(([dt, dd, mono]) => (
            <div key={dt}><dt>{dt}</dt><dd className={mono ? 'mono' : ''}>{dd}</dd></div>
          ))}
        </dl>
        {!isBelt && threads.length > 0 && (
          <div className="ic-threads" key={b.id}>
            <span className="ic-threads-t">
              <span className="ic-threads-tick" style={{ background: b.color }} />
              ALSO APPEARS IN
            </span>
            {threads.map((t, i) => (
              <div key={t.id} className="ic-thread" style={{ '--i': i }}>
                <span className="ic-thread-bar" style={{ background: t.strip }} />
                <span className="ic-thread-eyebrow">{t.title}</span>
                <p className="ic-thread-x">{t.text}</p>
                <button className="i-link ic-thread-cta" onClick={() => goIssue(t.id)}>
                  {ctaFor(t)} <span className="ic-thread-arrow">&rarr;</span>
                </button>
              </div>
            ))}
          </div>
        )}
        {isBelt && b.tags && (
          <div className="ic-tags">
            <span className="ic-tags-t">PRESSURES</span>
            {b.tags.map((t) => (
              <button key={t} className="ic-tag" onClick={() => goIssue(t)}>{TAG_LABELS[t]}</button>
            ))}
          </div>
        )}
        {isBelt && b.tags && !pinned && (
          <div className="ic-hint">click the belt to pin, then open a pressure</div>
        )}
      </aside>
    );
  }

  function OffMapRail({ activeId, mapHighlight, onHover, onPin }) {
    const offs = countries.filter((c) => c.offMap);
    if (!offs.length) return null;
    return (
      <aside className="offmap">
        <span className="offmap-t">BEYOND THE TRANSECT</span>
        {offs.map((c) => {
          const on = activeId === c.id || (mapHighlight || []).indexOf(c.id) >= 0;
          return (
            <button key={c.id} className={'offmap-c' + (on ? ' on' : '')}
              onMouseEnter={() => onHover(c.id)}
              onMouseLeave={() => onHover(null)}
              onClick={() => onPin(c.id)}>
              <span className="dot" style={{ background: c.color }}></span>
              <span className="offmap-n">{c.name}<small>{c.sub}</small></span>
            </button>
          );
        })}
      </aside>
    );
  }

  function PolycrisisView() {
    const p = window.HIMALAYA.polycrisis;
    return (
      <div className="issues polycrisis-view">
        <div className="issue-inline">
          <article className="issue-panel">
            <span className="strip" style={{ background: p.strip }}></span>
            <span className="i-kicker">{p.kicker}</span>
            <h2 className="i-h">{p.title}</h2>
            {p.story.map((s, i) => (<p key={i} className="i-p">{s}</p>))}
            {p.sections.map((sec) => (
              <div key={sec.title} className="i-section">
                <span className="i-section-t">{sec.title}</span>
                {sec.items.map(([lead, text]) => (
                  <p key={lead} className="i-point"><b className="i-point-lead">{lead}:</b> {text}</p>
                ))}
              </div>
            ))}
          </article>
        </div>
      </div>
    );
  }

  function App() {
    const initial = VIEWS.indexOf(location.hash.slice(1)) >= 0 ? location.hash.slice(1) : 'strata';
    const [view, setViewRaw] = useState(initial);
    const [mapHighlight, setMapHighlight] = useState([]);
    const [issueOpen, setIssueOpen] = useState(null);
    const [hoveredId, setHoveredId] = useState(null);
    const [pinnedId, setPinnedId] = useState(null);
    const [playKey] = useState(0);
    const reduced = useRef(window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches).current;

    const setView = (v) => {
      setViewRaw(v);
      setHoveredId(null);
      setMapHighlight([]);
      setPinnedId(null);
      setIssueOpen(null);
    };
    const goIssue = (id) => {
      setViewRaw('issues'); setIssueOpen(id);
      setHoveredId(null); setPinnedId(null); setMapHighlight([]);
    };
    useEffect(() => { history.replaceState(null, '', '#' + view); }, [view]);
    useEffect(() => {
      const onHash = () => {
        const h = location.hash.slice(1);
        if (VIEWS.indexOf(h) >= 0) setViewRaw(h);
      };
      const onKey = (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key === '0') setView('polycrisis');
        if (e.key === '1') setView('issues');
        if (e.key === '2') setView('countries');
        if (e.key === '3') setView('strata');
      };
      window.addEventListener('hashchange', onHash);
      window.addEventListener('keydown', onKey);
      return () => {
        window.removeEventListener('hashchange', onHash);
        window.removeEventListener('keydown', onKey);
      };
    }, []);

    const activeId = hoveredId || pinnedId;
    const activeUnit = allUnits.find((b) => b.id === activeId) || null;
    const handlePin = (id) => setPinnedId((p) => (p === id ? null : id));

    return (
      <div className={'stage' + (activeId ? ' active-belt' : '')}>
        <div className={'scene-holder' + (view === 'issues' || view === 'polycrisis' ? ' dissolved' : '')}>
          <RidgeScene
            belts={belts}
            activeId={activeId}
            mode="rise"
            playKey={playKey}
            reduced={reduced}
            view={view}
            mapHighlight={mapHighlight}
            onHover={setHoveredId}
            onPin={handlePin} />
          <div className="vignette" />
          <div className="grain" />
        </div>
        {view === 'countries' && (
          <CountriesMap activeId={activeId} mapHighlight={mapHighlight}
            onHover={setHoveredId} onPin={handlePin} />
        )}
        <header className="topbar">
          <TitleBlock />
          <ViewSwitch view={view} setView={setView} />
        </header>
        {view !== 'issues' && view !== 'polycrisis' && <InfoCard belt={activeUnit} pinned={!!pinnedId && pinnedId === activeId} goIssue={goIssue} />}
        {view === 'issues' && <IssuesView initialOpen={issueOpen} />}
        {view === 'polycrisis' && <PolycrisisView />}
      </div>
    );
  }

  ReactDOM.createRoot(document.getElementById('root')).render(<App />);
})();
