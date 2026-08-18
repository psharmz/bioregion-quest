/* ------------------------------------------------------------------ *
 *  WaterPanel — full-height "downstream journey" for the Water Crisis
 *  issue. Rendered by IssuesView in place of the generic panel.
 * ------------------------------------------------------------------ */
(function () {
  const { useEffect, useRef } = React;

  function Vein() {
    return <div className="wp-vein" aria-hidden="true"></div>;
  }

  const FLAGS = {
    'c-india': '🇮🇳', 'c-pakistan': '🇵🇰', 'c-nepal': '🇳🇵',
    'c-bhutan': '🇧🇹', 'c-bangladesh': '🇧🇩', 'c-afghanistan': '🇦🇫',
    'c-china': '🇨🇳', 'c-myanmar': '🇲🇲',
  };

  // display meta for countries not in HIMALAYA.countries (kept off the map/strata views)
  const EXTRA_CTY = { 'c-myanmar': { name: 'Myanmar', color: '#9C6B53' } };

  // Per-country water-crisis photo (resource id + caption + credit).
  const PHOTOS = {
    'c-india': { res: 'photo-c-india', credit: 'KASHMIR · WINTER',
      cap: 'Dry season in Kashmir', backCap: 'Dry season in Kashmir',
      alt: 'A nearly dry, cobbled riverbed in Kashmir during the dry season, with haze-dimmed mountains behind.' },
    'c-pakistan': { res: 'photo-c-pakistan', credit: 'SINDH · PAKISTAN',
      cap: 'Waiting for water on the parched plain',
      backCap: 'Children journey to collect water, Sindh Province, Pakistan',
      alt: 'Women and children kneel with jerrycans on cracked, sun-bleached ground under a pale sky.' },
    'c-nepal': { res: 'photo-c-nepal', credit: 'PANAUTI · NEPAL',
      cap: 'Filling cans at a hill-village spring',
      backCap: 'Young boys escape the summer heat by playing in a canal downstream from a small dam, in Panauti, Nepal. Designed to direct water into a small hydroelectric scheme, the system flouts environmental regulations by leaving almost zero flow in the stream bed.',
      alt: 'Children stand at a spring-fed village water tap, filling yellow jerrycans beside a stone channel.' },
    'c-bhutan': { res: 'photo-c-bhutan', credit: 'EASTERN HIMALAYA',
      cap: 'Children at a village water point',
      backCap: 'Bhutan is a small landlocked nation. It is famous for its abundant freshwater stores, but its water supply has been depleting over time.',
      alt: 'Two young children stand at a concrete village water point with yellow containers.' },
    'c-bangladesh': { res: 'photo-c-bangladesh', credit: 'GANGES DELTA',
      cap: 'Queuing for water across the delta',
      backCap: 'Residents are seeking an end to the fresh water shortage',
      alt: 'A long line of women carry metal pitchers along a raised path through the delta to fetch water.' },
    'c-afghanistan': { res: 'photo-c-afghanistan', credit: 'HINDU KUSH',
      cap: 'Drawing from a muddy roadside pool',
      backCap: 'United Nations agencies have warned of an unprecedented drop in groundwater levels.',
      alt: 'A man fills containers from a muddy pool as children gather jerrycans at the water’s edge.' },
  };

  // "A fundamental asymmetry" brief — replaces the glacier-tower caption.
  const BRIEF = [
    { h: 'A fundamental asymmetry', p: [
      'The Himalayan belt operates as a unified hydrological system where upstream nations (Tibet/China) control downstream survival.',
      'Ten major river systems originate in the Tibetan Plateau: Indus, Ganges, Brahmaputra, Mekong, Salween, Yarlung Tsangpo, and others.',
      'Tibet/China’s decisions on glacier management, snowfall, dam construction, and water diversion cascade downstream across India, Pakistan, Nepal, Bhutan, Bangladesh, and Afghanistan.',
      'Downstream nations have no control over how much water flows to them, when it flows, or under what conditions.'] },
    { h: 'Timeframes of crisis', p: [
      'India’s April 2025 suspension of the Indus Waters Treaty immediately cut Pakistan’s water guarantees affecting 80% of its agriculture.',
      'Dam closures, reservoir filling, and irrigation diversions at the source produce acute shortages thousands of kilometers downstream within days.'] },
    { h: 'Ecological Economic Nexus', p: [
      'All eight countries depend on the same glacial water tower originating in Tibet/Plateau.',
      'Upstream glacier loss means two contradictory crises: immediate flood risks (glacial lakes bursting, outburst floods) followed by long-term drought (glaciers shrinking to nothing).',
      'Pakistan’s agriculture collapses without Indus water; India and Nepal depend on spring-fed irrigation now drying; Bhutan’s economy is built on hydropower requiring consistent flows; Bangladesh’s delta survival depends on Ganges flows India diverts upstream.'] },
    { h: 'Power asymmetry', p: [
      'Upstream nations can weaponize water: restrict flows during conflicts, fill reservoirs rapidly to cause downstream flooding, or divert rivers entirely.',
      'Downstream nations face existential threats they cannot defend against militarily—only through diplomacy, which is eroding.'] },
    { h: 'The causal chain', p: [
      'Thirty years of unregulated groundwater extraction without recharge strategies across all countries.',
      'Deforestation reducing water retention in mountain springsheds across Nepal, India, and Bhutan.',
      'Infrastructure expansion (dams, irrigation, hydropower) without transboundary coordination.',
      'Climate emissions driving glacier melt (doubled acceleration since 2000).',
      'These were all decisions made upstream that downstream nations absorbed passively, with no coordination mechanism.'] },
  ];

  function WaterPanel({ issue, panelRef, onClose }) {
    const countries = window.HIMALAYA.countries;
    const cty = (id) => countries.find((c) => c.id === id) || EXTRA_CTY[id] || {};
    const scrollRef = useRef(null);
    const isWater = !!issue.waterPanel;
    const panelTitle = issue.panelTitle || (isWater ? 'The Himalayan Water Crisis' : issue.title);
    const brief = issue.brief || (isWater ? BRIEF : null);

    // contents glide up + fade in on open (anime.js, loaded as a global)
    useEffect(() => {
      const root = scrollRef.current;
      if (!root || !window.anime) return;
      const reduce = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) return; // motion-off: leave content visible, no animation
      window.anime({
        targets: root.children,
        translateY: [28, 0],
        opacity: [0, 1],
        duration: 640,
        delay: window.anime.stagger(75),
        easing: 'easeOutCubic',
      });
    }, []);

    return (
      <article ref={panelRef} className="wp" data-screen-label="Water Crisis panel" onClick={(e) => e.stopPropagation()}>
        <button className="i-close" onClick={onClose} aria-label="Close">&times;</button>
        <div className="wp-scroll" ref={scrollRef}>

          <header className="wp-head">
            {issue.kicker && <span className="i-kicker">{issue.kicker}</span>}
            <h2 className="wp-h">{panelTitle}</h2>
            {issue.dek && <p className="wp-dek">{issue.dek}</p>}
          </header>

          {issue.photos && issue.photos.length > 0 && (
          <div className="wp-duo">
            {issue.photos.map((p) => {
              const src = (window.__resources && window.__resources[p.res]) || '';
              return (
                <figure key={p.res} className="wp-duo-fig">
                  <span className="wp-duo-frame">
                    {src && <img className="wp-duo-img" src={src} alt={p.alt} />}
                  </span>
                  <figcaption className="wp-duo-cap">
                    {p.credit && <span className="wp-duo-credit">{p.credit}</span>}
                    {p.cap && <span className="wp-duo-t">{p.cap}</span>}
                  </figcaption>
                </figure>
              );
            })}
          </div>
          )}

          {isWater && (
          <div className="wp-tower">
            <svg className="wp-glacier" viewBox="0 0 600 150" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 150 L80 84 L140 122 L230 38 L300 8 L368 60 L430 30 L520 96 L600 70 L600 150 Z" fill="#8E939E"></path>
              <path d="M230 38 L300 8 L368 60 L330 70 L300 46 L262 64 Z" fill="#ECF2F9"></path>
              <path d="M430 30 L520 96 L470 88 L452 60 Z" fill="#ECF2F9"></path>
              <path d="M80 84 L140 122 L112 116 L98 98 Z" fill="#DCE7F2"></path>
            </svg>
            <div className="wp-drops" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} className="wp-drop" style={{ '--i': i }}></span>
              ))}
            </div>
          </div>
          )}

          {brief && brief.length > 0 && (
          <div className="wp-brief">
            {brief.map((sec) => (
              <section key={sec.h} className="wp-brief-sec">
                <h3 className="wp-brief-h">{sec.h}</h3>
                {sec.p.map((t, i) => (<p key={i} className="wp-brief-p">{t}</p>))}
              </section>
            ))}
          </div>
          )}

          <section className="wp-sec">
            <h3 className="wp-sec-t">COUNTRY BY COUNTRY</h3>
            {isWater && (
            <svg className="wp-branch" viewBox="0 0 600 56" preserveAspectRatio="none" aria-hidden="true">
              <path className="wp-flow" vectorEffect="non-scaling-stroke" d="M300 0 C300 28 100 24 100 56"></path>
              <path className="wp-flow" vectorEffect="non-scaling-stroke" d="M300 0 L300 56"></path>
              <path className="wp-flow" vectorEffect="non-scaling-stroke" d="M300 0 C300 28 500 24 500 56"></path>
            </svg>
            )}
            <div className="wp-grid">
              {issue.byCountry.map(([cid, text]) => {
                const c = cty(cid);
                const meta = isWater ? PHOTOS[cid] : null;
                const photo = (meta && window.__resources && window.__resources[meta.res]) || '';
                if (meta && photo) {
                  const flip = meta.backCap; // only flip cards we've given a back caption
                  if (flip) {
                    const longBack = meta.backCap.length > 120;
                    return (
                      <div key={cid} className="wp-cty wp-cty--photo wp-cty--flip" style={{ '--c': c.color }} tabIndex={0}>
                        <div className="wp-flip">
                          <div className="wp-face wp-face--front">
                            <figure className="wp-photo-frame">
                              <img className="wp-photo-img" src={photo} alt={meta.alt} />
                            </figure>
                            <div className="wp-plate">
                              <div className="wp-plate-head">
                                <span className="wp-cty-n"><span className="wp-cty-flag" aria-hidden="true">{FLAGS[cid] || ''}</span>{(c.name || cid).toUpperCase()}</span>
                                <span className="wp-plate-credit" aria-hidden="true">{meta.credit}</span>
                              </div>
                              <span className="wp-cty-x">{text}</span>
                            </div>
                          </div>
                          <div className={'wp-face wp-face--back' + (longBack ? ' wp-face--back-long' : '')} aria-hidden="true">
                            <figure className="wp-back-frame">
                              <img className="wp-back-img" src={photo} alt="" />
                              <span className="wp-back-grade"></span>
                              <span className="wp-back-glow"></span>
                              <span className="wp-back-grain"></span>
                              <span className="wp-back-fade"></span>
                            </figure>
                            <figure className="wp-back-cap">
                              <span className="wp-back-kicker">{meta.credit}</span>
                              <span className="wp-back-title">{meta.backCap}</span>
                            </figure>
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div key={cid} className="wp-cty wp-cty--photo" style={{ '--c': c.color }}>
                      <figure className="wp-photo-frame">
                        <img className="wp-photo-img" src={photo} alt={meta.alt} />
                      </figure>
                      <div className="wp-plate">
                        <div className="wp-plate-head">
                          <span className="wp-cty-n"><span className="wp-cty-flag" aria-hidden="true">{FLAGS[cid] || ''}</span>{(c.name || cid).toUpperCase()}</span>
                          <span className="wp-plate-credit" aria-hidden="true">{meta.credit}</span>
                        </div>
                        <span className="wp-cty-x">{text}</span>
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={cid} className="wp-cty" style={{ '--c': c.color }}>
                    <span className="wp-cty-n"><span className="wp-cty-flag" aria-hidden="true">{FLAGS[cid] || ''}</span>{(c.name || cid).toUpperCase()}</span>
                    <span className="wp-cty-x">{text}</span>
                  </div>
                );
              })}
            </div>
          </section>

          {issue.drivers && (<>
          <Vein></Vein>

          <section className="wp-sec">
            <h3 className="wp-sec-t wp-sec-t-amber">KEY DRIVERS</h3>
            {issue.driversList ? (
              <ul className="wp-drivers-list">
                {issue.drivers.map((d) => (<li key={d}>{d}</li>))}
              </ul>
            ) : (
              <ul className="wp-drivers">
                {issue.drivers.map((d) => (<li key={d}>{d}</li>))}
              </ul>
            )}
          </section>
          </>)}

          {issue.asymmetry && (<>
          <Vein></Vein>

          <section className="wp-sec">
            <h3 className="wp-sec-t">A FUNDAMENTAL ASYMMETRY</h3>
            <div className="wp-asym">
              <div className="wp-up">{issue.asymmetry.upstream}</div>
              <svg className="wp-funnel" viewBox="0 0 600 64" preserveAspectRatio="none" aria-hidden="true">
                <path d="M60 0 L540 0 L322 64 L278 64 Z" fill="rgba(31,60,90,.14)"></path>
                <path className="wp-flow" vectorEffect="non-scaling-stroke" d="M300 0 L300 64"></path>
              </svg>
              <div className="wp-down"><span className="wp-shimmer" aria-hidden="true"></span>{issue.asymmetry.downstream}</div>
            </div>
            <div className="wp-asym-cards">
              {issue.asymmetry.cards.map(([t, x]) => (
                <div key={t} className="wp-acard"><b>{t}</b><span>{x}</span></div>
              ))}
            </div>
          </section>
          </>)}


        </div>
      </article>
    );
  }

  window.WaterPanel = WaterPanel;

  /* ---- CaseStudyPanel — long-form report, rendered in the wp shell ---- */
  function CaseStudyPanel({ issue, panelRef, onClose }) {
    const scrollRef = useRef(null);
    const blocks = issue.report || [];

    useEffect(() => {
      const root = scrollRef.current;
      if (!root || !window.anime) return;
      const reduce = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) return;
      window.anime({
        targets: root.children,
        translateY: [22, 0], opacity: [0, 1],
        duration: 600, delay: window.anime.stagger(60), easing: 'easeOutCubic',
      });
    }, []);

    const renderBlock = (b, i) => {
      if (b.k === 'h')    return <h3 key={i} className="cs-h">{b.t}</h3>;
      if (b.k === 'sub')  return <h4 key={i} className="cs-sub">{b.t}</h4>;
      if (b.k === 'note') return <p key={i} className="cs-note" style={{ borderImageSource: issue.strip }}>{b.t}</p>;
      if (b.k === 'point') return (
        <p key={i} className="i-point cs-point"><b className="i-point-lead">{b.lead}:</b> {b.t}</p>
      );
      if (b.k === 'list') {
        const Tag = b.ordered ? 'ol' : 'ul';
        return (
          <Tag key={i} className={'wp-drivers-list cs-list' + (b.ordered ? ' cs-list-num' : '')}>
            {b.items.map((x) => (<li key={x}>{x}</li>))}
          </Tag>
        );
      }
      if (b.k === 'figs') return (
        <div key={i} className="cs-figs">
          {b.t && <h4 className="cs-figs-t">{b.t}</h4>}
          <div className="i-figs">
            {b.items.map(([n, l]) => (<div key={l} className="i-fig"><b>{n}</b><span>{l}</span></div>))}
          </div>
        </div>
      );
      if (b.html) return (
        <p key={i} className="wp-brief-p" dangerouslySetInnerHTML={{ __html: b.html }}></p>
      );
      return <p key={i} className="wp-brief-p">{b.t}</p>;
    };

    return (
      <article ref={panelRef} className="wp cs" data-screen-label="Case study panel" onClick={(e) => e.stopPropagation()}>
        <button className="i-close" onClick={onClose} aria-label="Close">&times;</button>
        <div className="wp-scroll" ref={scrollRef}>
          <header className="wp-head">
            <h2 className="wp-h">{issue.panelTitle || issue.title}</h2>
          </header>
          <div className="cs-body">
            {blocks.map(renderBlock)}
          </div>
        </div>
      </article>
    );
  }

  window.CaseStudyPanel = CaseStudyPanel;
})();
