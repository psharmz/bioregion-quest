#!/usr/bin/env python3
"""Rebuild index.html from the clean backup: swap the edited App source,
register the relief image asset, and inject the CountriesMap CSS."""
import re, json, gzip, base64, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC  = os.path.join(ROOT, 'src_extract')
BAK  = os.path.join(ROOT, 'index.html.bak')
OUT  = os.path.join(ROOT, 'index.html')

# Edited babel sources to re-pack from src_extract/ (UUID -> file).
EDITED_UUIDS = [
    '9b9f5794-54e5-4ec0-a41f-c6eb67d892b9',  # App
    'e75b9909-7ea5-4d22-8c4f-9a2229636c39',  # RidgeScene
    '970b5e2d-3ee3-4828-9231-5c6abf819893',  # WaterPanel
    '0c2ce19e-26d0-4e21-abd2-12429bbf0ab8',  # data (HIMALAYA.countries + issues)
    '0843dd0b-3ea2-42fc-9591-ad7da4020e9a',  # IssuesView
]
HERE = os.path.dirname(os.path.abspath(__file__))
# Embedded image assets: (resource id, manifest uuid, file).
IMAGES = [
    ('relief-map',          'reliefmap-0000-4000-8000-000000000001', os.path.join(HERE, 'relief_embed.jpg')),
    ('photo-c-india',       'ctyphoto0-0000-4000-8000-000000000002', os.path.join(HERE, 'india_embed.jpg')),
    ('photo-c-pakistan',    'ctyphoto0-0000-4000-8000-000000000003', os.path.join(HERE, 'pakistan_embed.jpg')),
    ('photo-c-nepal',       'ctyphoto0-0000-4000-8000-000000000004', os.path.join(HERE, 'nepal_embed.jpg')),
    ('photo-c-bhutan',      'ctyphoto0-0000-4000-8000-000000000005', os.path.join(HERE, 'bhutan_embed.jpg')),
    ('photo-c-bangladesh',  'ctyphoto0-0000-4000-8000-000000000006', os.path.join(HERE, 'bangladesh_embed.jpg')),
    ('photo-c-afghanistan', 'ctyphoto0-0000-4000-8000-000000000007', os.path.join(HERE, 'afghanistan_embed.jpg')),
    ('photo-l-farming',     'lvphoto00-0000-4000-8000-000000000008', os.path.join(HERE, 'farming_embed.jpg')),
    ('photo-l-development',  'lvphoto00-0000-4000-8000-000000000009', os.path.join(HERE, 'development_embed.jpg')),
]

html = open(BAK, encoding='utf-8').read()

# --- type scale -----------------------------------------------------------
# The .bak template stylesheet runs small; enlarge every UI font size, snapped
# toward Google's Material 3 type scale (Label 11/12/14 · Body 14/16 ·
# Title 22 · Headline 24/28/32 · Display 36/46/48/64). Applied at build time so
# index.html.bak stays pristine. SVG scene/map text (rules that colour with
# `fill:`, e.g. .cmap-label, .peak-name, .country-name) is skipped — it lives in
# scaling viewBox space and would collide if bumped.
TYPE_SCALE = {
    '9': '11', '9.5': '12', '10': '12', '10.5': '13', '11': '13', '11.5': '14',
    '12': '14', '12.5': '15', '13': '15', '13.5': '16', '14': '16', '14.5': '17',
    '17': '20', '18': '21', '19': '22', '20': '24', '21': '25', '25': '30',
    '26': '30', '27': '32', '30': '36', '32': '38', '34': '40', '40': '46',
    '42': '48', '58': '64',
}
_FS = re.compile(r'(font-size:\s*)([0-9.]+)(px)')

def _bump_fs(m):
    return m.group(1) + TYPE_SCALE.get(m.group(2), m.group(2)) + m.group(3)

def bump_type(css):
    """Enlarge font sizes rule-by-rule, skipping SVG text rules (they use fill:)."""
    parts = css.split('}')
    return '}'.join(p if 'fill:' in p else _FS.sub(_bump_fs, p) for p in parts)

def get_block(t):
    m = re.search(r'(<script type="__bundler/%s">)(.*?)(</script>)' % t, html, re.S)
    return m

man_m  = get_block('manifest')
ext_m  = get_block('ext_resources')
tmpl_m = get_block('template')

manifest = json.loads(man_m.group(2).strip())
ext      = json.loads(ext_m.group(2).strip())
template = json.loads(tmpl_m.group(2).strip())

# 1. Re-gzip each edited source -> manifest entry.
for uuid in EDITED_UUIDS:
    src = open(os.path.join(SRC, uuid + '.js'), 'rb').read()
    manifest[uuid]['data'] = base64.b64encode(gzip.compress(src, 9)).decode()
    manifest[uuid]['compressed'] = True

# 2. Register image assets (stored once, uncompressed; jpeg is already compressed).
for rid, uuid, path in IMAGES:
    manifest[uuid] = {'mime': 'image/jpeg', 'compressed': False,
                      'data': base64.b64encode(open(path, 'rb').read()).decode()}
    ext = [e for e in ext if e.get('id') != rid]
    ext.append({'uuid': uuid, 'id': rid})

# 2b. Embed the anime.js animation library and load it as a normal <script> so
#     window.anime is available to the components (same blob-loader path as React).
ANIME_UUID = 'an1mejs00-0000-4000-8000-000000000010'
anime_src = open(os.path.join(HERE, 'anime.min.js'), 'rb').read()
manifest[ANIME_UUID] = {'mime': 'text/javascript', 'compressed': True,
                        'data': base64.b64encode(gzip.compress(anime_src, 9)).decode()}
# inject the script tag just before the first babel component script
template = template.replace('<script type="text/babel"',
                            '<script src="%s"></script>\n  <script type="text/babel"' % ANIME_UUID, 1)

# 2b-ii. Scroll layer: parallax drift + reveal-on-scroll. Plain DOM, no React,
#        so it loads after the components and re-tags panels as they mount.
SCROLLFX_UUID = 'scr0llfx0-0000-4000-8000-000000000011'
scrollfx_src = open(os.path.join(HERE, 'scrollfx.js'), 'rb').read()
manifest[SCROLLFX_UUID] = {'mime': 'text/javascript', 'compressed': True,
                           'data': base64.b64encode(gzip.compress(scrollfx_src, 9)).decode()}
template = template.replace('</body>',
                            '  <script src="%s"></script>\n</body>' % SCROLLFX_UUID, 1)

# 2c. Enlarge the template stylesheet's UI type to the Material-aligned scale.
template = bump_type(template)

# 3. Inject CountriesMap CSS just before </style>.
CSS = """
  /* ---- countries relief map (tab 2) ---- */
  .cmap { position: absolute; inset: 0; z-index: 4; overflow: hidden;
    opacity: 0; animation: cmap-fade .45s ease forwards; }
  @keyframes cmap-fade { to { opacity: 1; } }
  .cmap-img { position: absolute; inset: 0; width: 100%; height: 100%;
    object-fit: cover; object-position: center; }
  .cmap-svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .cmap-arc, .cmap-arc-halo { fill: none; stroke-linejoin: round;
    stroke-linecap: round; vector-effect: non-scaling-stroke; }
  .cmap-arc-halo { stroke: rgba(255,255,255,0.72); stroke-width: 6.5; }
  .cmap-arc { stroke: rgba(16,20,28,0.9); stroke-width: 2.6; }
  .cmap-label { font-family: var(--sans); font-weight: 700; font-size: 15px;
    letter-spacing: .14em; fill: #161c28;
    paint-order: stroke; stroke: rgba(255,255,255,0.78); stroke-width: 3.4px;
    transition: fill .2s ease; }
  .cmap-label:not(.hot) { fill: #333c4d; }
  .cmap-label.hot:hover { fill: var(--accent); }
  .cmap-feature { font-family: var(--serif); font-style: italic; font-weight: 600;
    font-size: 17px; letter-spacing: .04em; fill: rgba(34,41,55,0.72);
    paint-order: stroke; stroke: rgba(255,255,255,0.6); stroke-width: 3px; }
  /* country cards — text variant (Livelihoods): flag + name, body visible, a11y dark text */
  .wp .wp-cty { align-items: flex-start; justify-content: flex-start; text-align: left;
    gap: 9px; padding: 15px 16px 16px; }
  .wp .wp-cty-n { justify-content: flex-start; gap: 9px; font-size: 13px; letter-spacing: .18em; }
  .wp .wp-cty-flag { font-size: 24px; line-height: 1; letter-spacing: 0;
    margin: 0; vertical-align: middle; }
  .wp .wp-cty-x { opacity: 1; max-height: none; overflow: visible; margin: 0;
    font-size: 15px; line-height: 1.55; color: #232c3a; }
  /* key drivers — list variant (long, paragraph-length drivers) */
  .wp .wp-drivers-list { list-style: none; margin: 0; padding: 0; display: flex;
    flex-direction: column; gap: 11px; width: min(700px, 100%); text-align: left; }
  .wp .wp-drivers-list li { position: relative; padding-left: 19px; font-size: 16px;
    line-height: 1.6; color: #1d2533; text-wrap: pretty; }
  .wp .wp-drivers-list li::before { content: ''; position: absolute; left: 0; top: 8px;
    width: 7px; height: 7px; border-radius: 2px; background: var(--accent); }

  /* ---- photo cards: "the print & the plate" (photo-forward) ---- */
  .wp .wp-cty--photo { display: flex; flex-direction: column; padding: 0; overflow: hidden;
    min-height: 0; align-items: stretch; text-align: left;
    background: color-mix(in srgb, var(--c) 9%, #ffffff);
    border: 1px solid color-mix(in srgb, var(--c) 32%, transparent);
    box-shadow: 0 14px 30px -20px rgba(40,40,55,.4); }
  .wp-photo-frame { margin: 0; width: 100%; aspect-ratio: 3 / 2; overflow: hidden;
    background: #e7e3db; display: block; }
  .wp-photo-img { width: 100%; height: 100%; object-fit: cover; object-position: center;
    display: block; transform-origin: center; }
  .wp-plate { display: flex; flex-direction: column; gap: 7px; padding: 13px 15px 15px; }
  .wp-plate-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
  .wp .wp-cty--photo .wp-cty-n { justify-content: flex-start; gap: 8px; font-size: 13px;
    color: color-mix(in srgb, var(--c) 82%, #1c2430); }
  .wp .wp-cty--photo .wp-cty-flag { font-size: 24px; }
  .wp-plate-credit { font-family: var(--mono); font-size: 11px; letter-spacing: .18em;
    color: var(--faint); white-space: nowrap; }
  .wp-photo-cap { display: flex; align-items: baseline; font-family: var(--serif);
    font-style: italic; font-weight: 500; font-size: 21px; line-height: 1.25;
    color: #20283a; text-wrap: balance; }
  .wp-photo-tick { display: inline-block; width: 14px; height: 2px; flex: none;
    background: var(--accent); border-radius: 2px; margin-right: 9px; position: relative; top: -5px; }
  .wp .wp-cty--photo .wp-cty-x { color: #3a4254; font-size: 15px; line-height: 1.5;
    text-wrap: pretty; opacity: 1; max-height: 4.5em; overflow: hidden; }
  .wp .wp-cty--photo:hover { box-shadow: 0 22px 44px -20px rgba(40,40,55,.5); }
  .wp .wp-cty--photo:hover .wp-cty-x { max-height: 18em; }
  @media (prefers-reduced-motion: no-preference) {
    .wp .wp-cty--photo { transition: box-shadow .4s cubic-bezier(.22,1,.36,1),
      transform .4s cubic-bezier(.22,1,.36,1); }
    .wp-photo-img { transition: transform .8s cubic-bezier(.22,1,.36,1); }
    .wp .wp-cty--photo .wp-cty-x { transition: max-height .5s cubic-bezier(.22,1,.36,1); }
    .wp .wp-cty--photo:hover { transform: translateY(-3px); }
    .wp .wp-cty--photo:hover .wp-photo-img { transform: scale(1.03); }
  }

  /* ---- establishing diptych (livelihoods: the old economy / the new pressure) ---- */
  .wp-duo { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin: 22px 0 4px; }
  .wp-duo-fig { margin: 0; display: flex; flex-direction: column; gap: 10px; }
  .wp-duo-frame { display: block; width: 100%; aspect-ratio: 16 / 9; overflow: hidden;
    border-radius: 13px; background: #e7e3db; border: 1px solid rgba(25,35,55,.12);
    box-shadow: 0 16px 34px -22px rgba(40,40,55,.5); }
  .wp-duo-img { width: 100%; height: 100%; object-fit: cover; object-position: center;
    display: block; transform-origin: center; }
  .wp-duo-cap { display: flex; flex-direction: column; gap: 4px; padding: 0 2px; }
  .wp-duo-credit { font-family: var(--mono); font-size: 11px; letter-spacing: .18em; color: var(--faint); }
  .wp-duo-t { font-family: var(--serif); font-style: italic; font-weight: 500; font-size: 16px;
    line-height: 1.32; color: #20283a; text-wrap: balance; }
  @media (prefers-reduced-motion: no-preference) {
    .wp-duo-img { transition: transform .8s cubic-bezier(.22,1,.36,1); }
    .wp-duo-fig:hover .wp-duo-img { transform: scale(1.04); }
  }
  @media (max-width: 720px) { .wp-duo { grid-template-columns: 1fr; gap: 16px; } }

  /* responsive gallery: 3-up wide, 2-up mid, 1-up narrow (the <=720px rule already gives 1-up) */
  @media (min-width: 721px) and (max-width: 1000px) {
    .wp .wp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }

  /* ---- hover-flip photo cards: front = the plate, back = the "magazine plate" ---- */
  /* The outer card becomes the perspective stage; the front face carries the look. */
  .wp .wp-cty--flip { background: transparent; border: 0; box-shadow: none;
    padding: 0; overflow: visible; perspective: 1400px; outline: none; }
  .wp .wp-cty--flip .wp-flip { position: relative; width: 100%;
    transform-style: preserve-3d;
    transition: transform .72s cubic-bezier(.2,.72,.18,1); }
  .wp .wp-cty--flip .wp-face { border-radius: 12px; overflow: hidden;
    -webkit-backface-visibility: hidden; backface-visibility: hidden; }
  .wp .wp-cty--flip .wp-face--front { position: relative; display: flex; flex-direction: column;
    background: color-mix(in srgb, var(--c) 9%, #ffffff);
    border: 1px solid color-mix(in srgb, var(--c) 32%, transparent);
    box-shadow: 0 14px 30px -20px rgba(40,40,55,.4); }
  .wp .wp-cty--flip .wp-face--back { position: absolute; inset: 0;
    transform: rotateY(180deg); background: #000;
    border: 1px solid rgba(0,0,0,.6);
    box-shadow: 0 20px 44px -22px rgba(8,10,14,.75); }
  /* flip on hover or keyboard focus */
  .wp .wp-cty--flip:hover .wp-flip,
  .wp .wp-cty--flip:focus-visible .wp-flip,
  .wp .wp-cty--flip:focus-within .wp-flip { transform: rotateY(180deg); }
  .wp .wp-cty--flip:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px;
    border-radius: 14px; }
  /* back photo region: same 3:2 frame, same size & position as the front photo */
  .wp .wp-cty--flip .wp-back-frame { position: absolute; top: 0; left: 0; right: 0;
    width: 100%; aspect-ratio: 3 / 2; overflow: hidden; margin: 0; background: #000; }
  .wp .wp-cty--flip .wp-back-img { position: absolute; inset: 0; width: 100%; height: 100%;
    object-fit: cover; object-position: center;
    filter: contrast(1.14) saturate(.62) brightness(.86) sepia(.1); }
  /* cool/edgy filmic grade: teal in the shadows, amber in the highlights */
  .wp .wp-cty--flip .wp-back-grade { position: absolute; inset: 0; pointer-events: none;
    mix-blend-mode: soft-light;
    background:
      linear-gradient(180deg, rgba(44,108,128,.55), rgba(44,108,128,0) 46%),
      linear-gradient(0deg, rgba(216,118,42,.5), rgba(216,118,42,0) 40%); }
  .wp .wp-cty--flip .wp-back-glow { position: absolute; inset: 0; pointer-events: none;
    background:
      radial-gradient(125% 95% at 50% 32%, rgba(0,0,0,0) 44%, rgba(2,6,12,.62) 100%),
      linear-gradient(180deg, rgba(4,8,14,.34), rgba(4,8,14,0) 30%); }
  .wp .wp-cty--flip .wp-back-grain { position: absolute; inset: 0; pointer-events: none;
    opacity: .16; mix-blend-mode: overlay; background-size: 168px 168px;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='168' height='168'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E"); }
  /* photo melts into the black caption block — no hard seam */
  .wp .wp-cty--flip .wp-back-fade { position: absolute; left: 0; right: 0; bottom: -1px;
    height: 42%; pointer-events: none;
    background: linear-gradient(to bottom, rgba(0,0,0,0), #000 92%); }
  /* solid black caption block, bottom-anchored, white text; rises into the fade if long */
  .wp .wp-cty--flip .wp-back-cap { position: absolute; left: 0; right: 0; bottom: 0; margin: 0;
    display: flex; flex-direction: column; gap: 8px; padding: 30px 17px 16px;
    background: linear-gradient(to top, #000 72%, rgba(0,0,0,0)); }
  .wp .wp-cty--flip .wp-back-kicker { font-family: var(--mono); font-size: 11px;
    letter-spacing: .2em; text-transform: uppercase; color: rgba(255,255,255,.72); }
  .wp .wp-cty--flip .wp-back-kicker::before { content: ''; display: inline-block;
    width: 16px; height: 2px; background: var(--accent); margin-right: 9px;
    vertical-align: middle; position: relative; top: -3px; }
  .wp .wp-cty--flip .wp-back-title { font-family: var(--serif); font-style: italic;
    font-weight: 500; font-size: 25px; line-height: 1.22; color: #ffffff;
    text-wrap: pretty; }
  /* longer, descriptive captions: step the type down so it stays legible and fits */
  .wp .wp-cty--flip .wp-face--back-long .wp-back-cap { padding-top: 26px; gap: 6px; }
  .wp .wp-cty--flip .wp-face--back-long .wp-back-title { font-size: 16px; line-height: 1.4;
    font-weight: 500; }
  /* respect reduced motion: cross-fade instead of a 3D spin */
  @media (prefers-reduced-motion: reduce) {
    .wp .wp-cty--flip .wp-flip { transform: none !important; transform-style: flat; }
    .wp .wp-cty--flip .wp-face { -webkit-backface-visibility: visible; backface-visibility: visible; }
    .wp .wp-cty--flip .wp-face--back { transform: none; opacity: 0;
      transition: opacity .3s ease; }
    .wp .wp-cty--flip:hover .wp-face--back,
    .wp .wp-cty--flip:focus-within .wp-face--back { opacity: 1; }
  }

  /* ============================================================= *
   *  Issues view: a single row of titles, panel expands inline
   *  (no modal backdrop, no new page). Overrides the base styles.
   * ============================================================= */
  .issues { display: block; place-items: unset; overflow-y: auto; overflow-x: hidden;
    padding: 174px 24px 56px; }
  .issues-tabs { width: min(1200px, 96vw); margin: 0 auto;
    overflow-x: auto; overflow-y: hidden; scrollbar-width: none; }
  .issues-tabs::-webkit-scrollbar { display: none; }
  .issues-tabs-track { display: flex; flex-wrap: nowrap; justify-content: center;
    align-items: baseline; gap: 26px; width: max-content; min-width: 100%; margin: 0 auto; }
  .issue-tab { flex: 0 0 auto; }
  .issue-tab { position: relative; display: inline-flex; align-items: baseline; cursor: pointer;
    background: transparent; border: 0; margin: 0; padding: 6px 2px 14px;
    -webkit-tap-highlight-color: transparent; opacity: 0;
    animation: cardRise .6s cubic-bezier(.2,.9,.3,1.12) both; }
  .issues-tabs .issue-tab:nth-child(2) { animation-delay: .05s; }
  .issues-tabs .issue-tab:nth-child(3) { animation-delay: .1s; }
  .issues-tabs .issue-tab:nth-child(4) { animation-delay: .15s; }
  .issues-tabs .issue-tab:nth-child(5) { animation-delay: .2s; }
  .issue-tab .i-title { font-family: var(--serif); font-weight: 500;
    font-size: clamp(17px, 2.1vw, 25px); line-height: 1.1; color: #737c8e;
    white-space: nowrap; transition: color .2s ease; }
  .issue-tab::after { content: ''; position: absolute; left: 2px; right: 2px; bottom: 7px;
    height: 3px; border-radius: 3px; background: var(--strip);
    transform: scaleX(0); transform-origin: center;
    transition: transform .3s cubic-bezier(.22,1,.36,1); }
  .issue-tab:hover .i-title, .issue-tab:focus-visible .i-title { color: #20283a; }
  .issue-tab:hover::after { transform: scaleX(.55); }
  .issue-tab.is-active .i-title { color: #161c28; }
  .issue-tab.is-active::after { transform: scaleX(1); }
  .issue-tab:focus-visible { outline: none; }

  .issues-head { width: 100%; display: flex; flex-direction: column; align-items: center; }

  /* inline panel container — replaces the modal backdrop */
  .issue-inline { width: min(980px, 96vw); margin: 26px auto 0; display: flex;
    justify-content: center;
    animation: issueReveal .5s cubic-bezier(.22,1,.36,1) both; }
  @keyframes issueReveal { from { opacity: 0; transform: translateY(16px); }
    to { opacity: 1; transform: none; } }

  /* the water panel, now inline (was a fixed-height centered modal) — no white card */
  .issues .wp { width: 100%; height: auto; max-height: none;
    background: transparent; border: 0; box-shadow: none; }
  .issues .wp-scroll { height: auto; overflow: visible; padding: 36px 48px 36px;
    background: transparent; }

  /* "A fundamental asymmetry" brief (replaces the tower caption).
     Panel bg is transparent, so use near-black slate text for strong contrast
     on the light page background — ~13:1, well past WCAG AA. */
  .wp .wp-brief { width: min(660px, 100%); margin: 4px auto 2px; display: flex;
    flex-direction: column; text-align: left; }
  .wp .wp-brief-sec { display: flex; flex-direction: column; gap: 8px;
    padding: 16px 0 2px; border-top: 1px solid rgba(34,46,68,.18); }
  .wp .wp-brief-sec:first-child { border-top: 0; padding-top: 2px; }
  .wp .wp-brief-h { font-family: var(--serif); font-weight: 600; font-size: 22px;
    line-height: 1.28; color: #11161f; margin: 0; text-wrap: balance; }
  .wp .wp-brief-p { font-size: 16px; line-height: 1.62; color: #1d2533; margin: 0;
    text-wrap: pretty; }

  /* the generic issue panel, now inline */
  .issues .issue-panel { width: 100%; max-height: none; overflow: visible; }
  .issues .issue-panel.dense { width: 100%; }

  /* headed sub-sections inside a generic panel (e.g. The Polycrisis) */
  .issues .i-section { width: 100%; display: flex; flex-direction: column; gap: 9px;
    margin: 6px 0 2px; padding-top: 12px; border-top: 1px solid rgba(60,80,120,.12); }
  .issues .i-section-t { font-family: var(--mono); font-size: 12px; letter-spacing: .22em;
    text-transform: uppercase; color: var(--accent); }
  .issues .i-point { font-size: 16px; line-height: 1.62; color: #3a4254; margin: 0;
    text-wrap: pretty; }
  .issues .i-point-lead { color: #20283a; font-weight: 600; }

  /* ---- case-study report body ---- */
  .cs .wp-head { align-items: flex-start; text-align: left; }
  .cs-body { width: min(680px, 100%); margin: 14px auto 2px; display: flex;
    flex-direction: column; gap: 15px; text-align: left; }
  .cs-body .wp-brief-p { font-size: 16px; line-height: 1.64; color: #1d2533; margin: 0; text-wrap: pretty; }
  .cs-h { font-family: var(--serif); font-weight: 600; font-size: 25px; line-height: 1.22;
    color: #11161f; margin: 14px 0 0; padding-top: 18px; border-top: 1px solid rgba(34,46,68,.18);
    text-wrap: balance; }
  .cs-sub { font-family: var(--serif); font-style: italic; font-weight: 600; font-size: 18px;
    line-height: 1.3; color: var(--accent); margin: 6px 0 0; }
  .cs-figs { display: flex; flex-direction: column; gap: 12px; margin: 6px 0 2px; }
  .cs-figs-t { font-family: var(--mono); font-weight: 600; font-size: 11px; letter-spacing: .22em;
    text-transform: uppercase; color: var(--faint); margin: 0; }
  .cs-figs .i-figs { gap: 26px 34px; margin: 0; }
  .cs-figs .i-fig { max-width: 200px; }
  .cs-figs .i-fig span { font-size: 11px; }
  .cs-point { position: relative; padding-left: 17px; }
  .cs-point::before { content: ''; position: absolute; left: 0; top: 10px; width: 7px; height: 7px;
    border-radius: 2px; background: var(--accent); }
  .cs-note { font-family: var(--serif); font-style: italic; font-size: 17px; line-height: 1.5;
    color: #20283a; margin: 2px 0; padding-left: 15px; border-left: 3px solid;
    border-image-slice: 1; }
  .cs-body .cs-list { width: 100%; margin: 2px 0; gap: 10px; }
  .cs-body .cs-list li { font-size: 16px; line-height: 1.62; color: #1d2533; }
  .cs-body .cs-list-num { counter-reset: cs-num; }
  .cs-body .cs-list-num li { padding-left: 26px; }
  .cs-body .cs-list-num li::before { counter-increment: cs-num; content: counter(cs-num);
    top: 0; width: auto; height: auto; border-radius: 0; background: none;
    font-family: var(--mono); font-size: 12px; letter-spacing: .1em; color: var(--accent);
    line-height: 1.9; }
  .cs-body a { color: var(--accent); text-decoration: underline;
    text-underline-offset: 3px; text-decoration-thickness: 1px; }
  .cs-body a:hover { text-decoration-thickness: 2px; }

  @media (prefers-reduced-motion: reduce) {
    .issue-inline, .issue-tab { animation: none; opacity: 1; }
  }
  @media (max-width: 720px) {
    .issues { padding: 132px 12px 40px; }
    .issues-tabs { gap: 18px; }
    .issues .wp-scroll { padding: 26px 16px 26px; }
  }

  /* ---- country card → threads into the issues room (tab 2) ---- */
  /* Threads can make the label tall; let it scroll within the wall, never past it. */
  .infocard { max-height: calc(100vh - 230px); overflow-y: auto; overscroll-behavior: contain; }
  .infocard::-webkit-scrollbar { width: 8px; }
  .infocard::-webkit-scrollbar-thumb { background: rgba(25,35,55,.16); border-radius: 8px;
    border: 2px solid transparent; background-clip: padding-box; }
  .infocard:hover::-webkit-scrollbar-thumb { background: rgba(25,35,55,.28); background-clip: padding-box; }
  .ic-threads { margin-top: 18px; padding-top: 16px;
    border-top: 1px solid rgba(25,35,55,.12);
    display: flex; flex-direction: column; gap: 15px; }
  .ic-threads-t { display: flex; align-items: center; gap: 7px;
    font-family: var(--mono); font-size: 11px; letter-spacing: .2em;
    text-transform: uppercase; color: var(--faint); }
  .ic-threads-tick { width: 9px; height: 9px; border-radius: 3px; flex: none;
    box-shadow: 0 0 0 1px rgba(25,35,55,.22) inset; }
  .ic-thread { position: relative; padding-left: 15px; }
  .ic-thread-bar { position: absolute; left: 0; top: 3px; bottom: 3px; width: 3px;
    border-radius: 3px; }
  .ic-thread-eyebrow { display: block; font-family: var(--mono); font-size: 12px;
    letter-spacing: .18em; text-transform: uppercase; color: var(--accent);
    margin-bottom: 5px; }
  .ic-thread-x { margin: 0 0 9px; font-size: 15px; line-height: 1.5;
    color: #3a4254; text-wrap: pretty; }
  .ic-thread-cta { display: inline-flex; align-items: center; gap: 7px; }
  .ic-thread-arrow { display: inline-block; }
  @media (prefers-reduced-motion: no-preference) {
    .ic-thread { opacity: 0; transform: translateY(4px);
      animation: ic-thread-in .18s cubic-bezier(.2,.8,.2,1) forwards;
      animation-delay: calc(var(--i) * 55ms + .12s); }
    .ic-thread-arrow { transition: transform .2s ease; }
    .ic-thread-cta:hover .ic-thread-arrow { transform: translateX(2px); }
  }
  @keyframes ic-thread-in { to { opacity: 1; transform: translateY(0); } }
"""
# --- embed the three expedition typefaces as base64 @font-face (single file, no CDN) ---
# (TTF embedded directly; fontTools/brotli unavailable here to make woff2.)
FONTSPEC = os.path.join(ROOT, '_fontspec')
# Every type token now resolves to Arial MT, so nothing references these; keep
# the list here (empty) so re-embedding is a one-line change if that reverts.
FONT_FACES = []
font_css = '\n  /* ---- embedded expedition typefaces (base64, no network) ---- */\n'
for fam, fn in FONT_FACES:
    b64 = base64.b64encode(open(os.path.join(FONTSPEC, fn), 'rb').read()).decode()
    font_css += ("  @font-face { font-family: '%s'; font-style: normal; font-weight: 400 700;"
                 " font-display: swap; src: url(data:font/ttf;base64,%s) format('truetype'); }\n"
                 % (fam, b64))

# --- DARK FIELD-JOURNAL THEME -------------------------------------------------
# Retunes every token and re-keys the light template for "after dark at altitude".
# Injected LAST (after all three base <style> blocks) so it overrides cleanly.
THEME = """
  /* ============================================================ *
   *  DARK "FIELD-JOURNAL AT ALTITUDE" THEME
   *  Near-black ground, one ember light, glacial cyan counterpoint.
   * ============================================================ */
  :root {
    --bg:       #1A1D12;   /* page ground, dark olive */
    --panel:    #21241A;   /* cards / solid glass panels */
    --panel-2:  #282C20;   /* raised insets, figure bands */
    --line:     #363A2B;   /* hairlines, borders, dividers */
    --ink:      #E9E6DF;   /* warm off-white body (>=15:1 on --bg) */
    --faint:    #93968A;   /* muted labels, captions */
    --muted:    #BEC0B6;   /* secondary body text (>=9:1 on --bg) */
    --accent:    #6C94D8;       /* primary light — blue */
    --accent-rgb: 108, 148, 216; /* same, as an rgb triplet for glows/tints */
    --accent-2:  #6FB7C9;       /* GLACIAL cyan — cold counterpoint, rare */
    --glass:     #21241A;  /* re-point: solid dark, not pastel glass */
    --glass-brd: #363A2B;
    /* one typeface across every role; weight and tracking carry the hierarchy */
    --display: 'Arial MT', Arial, Helvetica, sans-serif;
    --label:   'Arial MT', Arial, Helvetica, sans-serif;
    --stamp:   'Arial MT', Arial, Helvetica, sans-serif;
    --mono:    'Arial MT', Arial, Helvetica, sans-serif;
    --serif:   'Arial MT', Arial, Helvetica, sans-serif;
    --sans:    'Arial MT', Arial, Helvetica, sans-serif;
  }
  body, button, input, select, textarea { font-family: var(--sans); }
  body { background: var(--bg); color: var(--ink); }

  /* overlays: invert to deepen depth on dark rather than haze on light */
  .vignette { z-index: 2; background:
    radial-gradient(135% 100% at 50% 36%, transparent 48%, rgba(0,0,0,.62) 100%),
    linear-gradient(to top, rgba(0,0,0,.42) 0%, transparent 26%); }
  .grain { opacity: .07; mix-blend-mode: overlay; }

  /* ================= HEADER — deliberate top bar ================= */
  /* wordmark anchored left, switcher a distinct right cluster; the hero
     reflows/restacks on narrow widths instead of being clipped by the tabs. */
  .topbar { position: absolute; top: 0; left: 0; right: 0; z-index: 9;
    display: flex; flex-direction: column; align-items: stretch;
    gap: 0; padding: 0 0 26px; pointer-events: none;
    /* scrim so long panels fade cleanly under the wordmark while scrolling */
    background: linear-gradient(to bottom,
      rgba(26,29,18,.97) 0%, rgba(26,29,18,.88) 46%, rgba(26,29,18,0) 100%); }
  .topbar > * { pointer-events: auto; }
  .title { position: static; max-width: none; flex: 1 1 auto; min-width: 0;
    padding: 26px 42px 0; }
  .title-stamp { display: block; font-family: var(--stamp); color: var(--accent);
    font-size: 20px; line-height: 1; letter-spacing: .01em; margin: 0 0 12px 2px;
    text-shadow: 0 0 20px rgba(var(--accent-rgb),.4);
    opacity: 0; animation: fadeUp .9s ease .2s forwards; }
  .title h1 { font-family: var(--display); font-weight: 700; color: var(--ink);
    font-size: clamp(40px, 6.2vw, 74px); line-height: .9; letter-spacing: -.01em; }
  .title h1 em { font-style: normal; font-weight: 700; color: var(--accent); }
  .dek { color: var(--muted); }

  /* view switcher: a dark control-panel object */
  .views { position: static; width: 100%; display: flex; gap: 0; padding: 0;
    background: var(--panel); border: 0; border-bottom: 1px solid var(--line);
    border-radius: 0; backdrop-filter: none; -webkit-backdrop-filter: none;
    box-shadow: 0 12px 32px -22px rgba(0,0,0,.85); }
  .vw { flex: 1 1 0; justify-content: center; align-items: center; gap: 9px;
    padding: 16px 12px; border-radius: 0;
    font-family: var(--display); font-weight: 700; letter-spacing: .04em;
    font-size: 13px; color: var(--faint); }
  .vw + .vw { box-shadow: inset 1px 0 0 var(--line); }
  .vw:hover { color: var(--ink); background: rgba(255,255,255,.05); }
  .vw.on { color: var(--ink); background: rgba(255,255,255,.04);
    box-shadow: inset 0 -2px 0 var(--accent); }
  .vw + .vw.on { box-shadow: inset 1px 0 0 var(--line), inset 0 -2px 0 var(--accent); }
  .vw-k { font-family: var(--label); font-size: 10px; color: var(--accent); opacity: .75; }
  @media (max-width: 720px) {
    .topbar { gap: 0; padding: 0 0 12px; }
    .title { padding: 18px 16px 0; }
    .vw { padding: 13px 6px; font-size: 11px; gap: 6px; }
  }

  /* ================= info card ================= */
  .infocard { top: 258px; background: var(--panel); border: 1px solid var(--line);
    backdrop-filter: none; -webkit-backdrop-filter: none;
    box-shadow: 0 26px 60px -32px rgba(0,0,0,.9), inset 0 1px 0 rgba(255,255,255,.04); }
  /* far-west countries (Pakistan, Afghanistan): right-align the card so it
     never covers the country on the left of the relief map */
  .infocard--right { left: auto; right: 42px; transform: translateX(18px); z-index: 8; }
  .infocard--right.open { transform: translateX(0); }
  @media (max-width: 720px) { .infocard--right { left: 14px; right: 14px; } }
  .ic-name { font-family: var(--display); font-weight: 700; color: var(--ink); }
  .ic-sub { color: var(--accent); }
  .ic-blurb { color: var(--ink); }
  .ic-data { border-top-color: var(--line); }
  .ic-data dt { color: var(--faint); }
  .ic-data dd { color: var(--ink); }
  .ic-data dd.mono { color: var(--muted); }
  .ic-sw { box-shadow: 0 0 0 1px rgba(255,255,255,.22) inset; }
  .ic-pin { color: var(--accent); border-color: rgba(var(--accent-rgb),.45); }
  .ic-tags-t { color: var(--faint); }
  .ic-tag { color: var(--accent); border-color: rgba(var(--accent-rgb),.4); background: rgba(var(--accent-rgb),.1); }
  .ic-tag:hover { background: rgba(var(--accent-rgb),.22); }
  .ic-hint { color: var(--faint); }
  .ic-threads { border-top-color: var(--line); }
  .ic-threads-t { color: var(--faint); }
  .ic-thread-eyebrow { color: var(--accent); }
  .ic-thread-x { color: var(--ink); }
  .infocard::-webkit-scrollbar-thumb { background: rgba(255,255,255,.14); }
  .infocard:hover::-webkit-scrollbar-thumb { background: rgba(255,255,255,.24); }

  /* ================= legend / controls / off-map rail ================= */
  .legend-belts { background: var(--panel); border: 1px solid var(--line);
    backdrop-filter: none; -webkit-backdrop-filter: none;
    box-shadow: 0 18px 50px -26px rgba(0,0,0,.85); }
  .lg-item { color: var(--muted); }
  .lg-item:hover, .lg-item.active { color: var(--ink); background: rgba(255,255,255,.06); }
  .lg-div { background: rgba(255,255,255,.12); }
  .lf-title { color: var(--accent); }
  .lf-item { color: var(--faint); }
  .lf-item b { color: var(--ink); }
  .ctl { background: var(--panel); border: 1px solid var(--line); color: var(--ink);
    backdrop-filter: none; -webkit-backdrop-filter: none; }
  .ctl:hover { background: rgba(255,255,255,.07); border-color: var(--line); }
  .ctl svg { color: var(--accent); }
  .offmap { background: var(--panel); border: 1px solid var(--line);
    backdrop-filter: none; -webkit-backdrop-filter: none;
    box-shadow: 0 18px 50px -28px rgba(0,0,0,.82); }
  .offmap-t { color: var(--faint); }
  .offmap-c:hover, .offmap-c.on { background: rgba(255,255,255,.06); border-color: var(--line); }
  .offmap-n { color: var(--ink); }
  .offmap-n small { color: var(--faint); }

  /* ================= relief map (Countries): dark, duotoned ================= */
  .cmap-img { filter: brightness(.4) contrast(1.08) saturate(.6) sepia(.08); }
  .cmap-shade { position: absolute; inset: 0; pointer-events: none; z-index: 1; background:
    radial-gradient(120% 92% at 50% 42%, transparent 44%, rgba(8,9,12,.78) 100%),
    linear-gradient(180deg, rgba(8,9,12,.55), rgba(8,9,12,0) 28%, rgba(8,9,12,.6)); }
  .cmap-svg { z-index: 2; }
  .cmap-arc-halo { stroke: rgba(8,9,12,.85); stroke-width: 7; }
  .cmap-arc { stroke: var(--accent); stroke-width: 2.6; filter: drop-shadow(0 0 6px rgba(var(--accent-rgb),.5)); }
  .cmap-label { font-family: var(--label); font-weight: 600; fill: var(--ink);
    paint-order: stroke; stroke: rgba(8,9,12,.92); stroke-width: 3.6px; }
  .cmap-label:not(.hot) { fill: var(--faint); }
  .cmap-label.hot:hover { fill: var(--accent); }
  .cmap-feature { fill: var(--accent-2); stroke: rgba(8,9,12,.85); }

  /* ================= 3D strata scene: flip dark-on-light labels ================= */
  .zone-label { fill: var(--ink); stroke: rgba(8,9,12,.62); }
  .country-name { fill: var(--accent); stroke: rgba(8,9,12,.6); }
  .map-city-label { fill: var(--ink); stroke: rgba(8,9,12,.7); }
  .map-city-dot { fill: var(--ink); stroke: rgba(8,9,12,.85); }
  .map-peak-tri { fill: var(--ink); }
  .map-peak { fill: var(--ink); stroke: rgba(8,9,12,.7); }
  .map-furn { fill: var(--faint); }
  .map-furn-line, .map-furn-tri { stroke: var(--faint); fill: var(--faint); }
  .map-river-label { fill: var(--accent-2); }
  .anc-label { fill: rgba(233,230,223,.6); }
  .fault-code { stroke: rgba(8,9,12,.55); }

  /* ================= issues: stationary, edge-anchored nav (dark) ================= */
  /* fixed top, never vertically centered -> no leap when a panel opens */
  .issues { display: block; place-items: unset; padding: 252px 42px 64px; }
  .issues-head { width: min(1100px, 94vw); margin: 0 auto; align-items: flex-start; }
  .issues-tabs { width: 100%; margin: 0; }
  .issues-tabs-track { justify-content: flex-start; width: auto; min-width: 0;
    margin: 0; gap: 30px; }
  .issue-tab { align-items: center; }
  .issue-tab .i-title { font-family: var(--display); font-weight: 700; color: var(--faint); }
  .issue-tab:hover .i-title, .issue-tab:focus-visible .i-title { color: var(--ink); }
  .issue-tab.is-active .i-title { color: var(--ink); }
  .issue-tab .i-ico { flex: none; width: 1.05em; height: 1.05em; margin-right: .5em;
    font-size: clamp(17px, 2.1vw, 25px); color: var(--tab, var(--accent)); opacity: .82;
    transition: opacity .2s ease; }
  .issue-tab .i-ico svg { width: 100%; height: 100%; display: block; }
  .issue-tab:hover .i-ico, .issue-tab:focus-visible .i-ico,
  .issue-tab.is-active .i-ico { opacity: 1; }
  .issue-tab::after { background: var(--tab, var(--accent)); }
  .issue-tab.is-active::after { box-shadow: 0 0 14px -1px var(--tab, var(--accent)); }
  .issue-inline { justify-content: flex-start; width: min(1100px, 94vw); margin: 30px auto 0; }
  @media (max-width: 720px) { .issues { padding: 190px 16px 40px; } }

  /* ================= panels (generic issue + polycrisis) ================= */
  .issues .issue-panel, .polycrisis-view .issue-panel {
    background: transparent; border: 0; box-shadow: none; padding: 0; }
  .strip { box-shadow: 0 0 22px -6px rgba(var(--accent-rgb),.4); filter: saturate(1.25) brightness(1.06); }
  .i-kicker { color: var(--accent); }
  .i-h { font-family: var(--display); font-weight: 700; color: var(--ink); }
  .i-p { color: var(--ink); }
  .i-fig b { font-family: var(--label); color: var(--accent); }
  .i-fig span { color: var(--faint); }
  .i-section-t { color: var(--accent); }
  .i-point { color: var(--muted); }
  .i-point-lead { color: var(--ink); }
  .i-bycountry { border-color: var(--line); }
  .i-cty-text { color: var(--muted); }
  .i-drivers-t { color: var(--faint); }
  .i-drivers li { color: var(--muted); border-color: var(--line); background: var(--panel-2); }
  .i-link { color: var(--accent); border-color: rgba(var(--accent-rgb),.4); background: rgba(var(--accent-rgb),.1); }
  .i-link:hover { background: rgba(var(--accent-rgb),.2); }
  .issue-card { background: var(--panel); border: 1px solid var(--line);
    backdrop-filter: none; -webkit-backdrop-filter: none;
    box-shadow: 0 16px 40px -26px rgba(0,0,0,.85); }
  .i-title { font-family: var(--display); font-weight: 700; color: var(--ink); }
  .i-dek { color: var(--muted); }
  .issue-backdrop { background: rgba(8,9,12,.72); }

  /* ================= water / case-study panel (dark) ================= */
  .wp-h { font-family: var(--display); font-weight: 700; color: var(--ink); }
  .wp-dek { font-family: var(--label); color: var(--accent-2); }
  .wp-sec-t { color: var(--accent-2); background: var(--panel-2); }
  .wp-sec-t-amber { color: var(--accent); background: rgba(var(--accent-rgb),.14); }
  .wp-cty { background: color-mix(in srgb, var(--c) 16%, var(--panel));
    border-color: color-mix(in srgb, var(--c) 42%, transparent);
    box-shadow: 0 12px 28px -20px rgba(0,0,0,.75); }
  .wp-cty-n { color: color-mix(in srgb, var(--c) 50%, var(--ink)); }
  .wp-cty-x { color: var(--muted); }
  .wp .wp-cty-x { color: var(--muted); }
  .wp-brief-sec { border-top-color: var(--line); }
  .wp-brief-h { font-family: var(--display); font-weight: 700; color: var(--ink); }
  .wp-brief-p { color: var(--ink); }
  .wp-up { background: #14303F; color: #CFE6EF; box-shadow: 0 16px 30px -20px rgba(0,0,0,.7); }
  .wp-down { background: var(--accent); color: #140F0C; box-shadow: 0 14px 26px -16px rgba(0,0,0,.7); }
  .wp-acard { border-color: var(--line); box-shadow: 0 12px 28px -20px rgba(0,0,0,.7); }
  .wp-acard:nth-child(1) { background: var(--panel-2); }
  .wp-acard:nth-child(2) { background: var(--panel-2); }
  .wp-acard b { font-family: var(--display); font-weight: 700; color: var(--ink); }
  .wp-acard span { color: var(--muted); }
  .wp-drivers li { color: var(--muted); border-color: var(--line); background: var(--panel-2); }
  .wp .wp-drivers-list li { color: var(--ink); }
  .wp .wp-drivers-list li::before { background: var(--accent); }

  /* photo cards: dark plates, photos duotoned to sit IN the dark */
  .wp .wp-cty--photo { background: color-mix(in srgb, var(--c) 14%, var(--panel));
    border-color: color-mix(in srgb, var(--c) 40%, transparent);
    box-shadow: 0 16px 36px -24px rgba(0,0,0,.85); }
  .wp .wp-cty--photo:hover { box-shadow: 0 24px 50px -24px rgba(0,0,0,.92); }
  .wp-photo-frame { background: var(--panel-2); }
  .wp-photo-img { filter: saturate(.82) brightness(.9) contrast(1.03); }
  .wp-plate-credit { color: var(--faint); }
  .wp-photo-cap { color: var(--ink); }
  .wp-duo-frame { background: var(--panel-2); border-color: var(--line);
    box-shadow: 0 16px 36px -24px rgba(0,0,0,.85); }
  .wp-duo-img { filter: saturate(.82) brightness(.9) contrast(1.03); }
  .wp-duo-credit { color: var(--faint); }
  .wp-duo-t { color: var(--ink); }
  .wp .wp-cty--flip .wp-face--front { background: color-mix(in srgb, var(--c) 14%, var(--panel));
    border-color: color-mix(in srgb, var(--c) 40%, transparent);
    box-shadow: 0 16px 36px -24px rgba(0,0,0,.85); }

  /* ================= case-study report (dark) ================= */
  .cs-h { font-family: var(--display); font-weight: 700; color: var(--ink); border-top-color: var(--line); }
  .cs-sub { color: var(--accent); }
  .cs-body .wp-brief-p { color: var(--ink); }
  .cs-figs-t { color: var(--faint); }
  .cs-note { color: var(--ink); }
  .cs-point::before { background: var(--accent); }
  .cs-body .cs-list li { color: var(--ink); }
  .cs-body .cs-list li::before { background: var(--accent); }
  .cs-body .cs-list-num li::before { background: none; color: var(--accent); }

  /* specificity guards — match the compound selectors in the layout CSS above
     so dark text never loses to the original light-theme colours */
  .wp .wp-brief-h { font-family: var(--display); font-weight: 700; color: var(--ink); }
  .wp .wp-brief-p { color: var(--ink); }
  .wp .wp-brief-sec { border-top-color: var(--line); }
  .wp .wp-cty--photo .wp-cty-x { color: var(--muted); }
  .wp .wp-cty--photo .wp-cty-n { color: color-mix(in srgb, var(--c) 50%, var(--ink)); }
  .issues .i-section { border-top-color: var(--line); }
  .issues .i-section-t { color: var(--accent); }
  .issues .i-point { color: var(--muted); }
  .issues .i-point-lead { color: var(--ink); }
  .cs-body .cs-h { color: var(--ink); }

  /* ================= scroll layer: parallax + reveal ================= */
  /* a haze that drifts against the scroll, so the flat ground has depth */
  .issues::before { content: ''; position: fixed; inset: -25% -10% auto -10%;
    height: 130vh; z-index: 0; pointer-events: none;
    background:
      radial-gradient(58% 42% at 28% 18%, rgba(var(--accent-rgb),.13), transparent 70%),
      radial-gradient(52% 40% at 80% 62%, rgba(111,183,201,.08), transparent 72%);
    transform: translate3d(0, calc(var(--sy, 0) * -.14px), 0); will-change: transform; }
  .issues-head, .issue-inline { position: relative; z-index: 1; }

  /* photographs drift inside their frames as they cross the viewport */
  .wp .wp-photo-img { transform: translate3d(0, var(--px, 0px), 0) scale(1.16);
    transition: transform .3s ease-out; will-change: transform; }
  .wp .wp-cty--photo:hover .wp-photo-img { transform: translate3d(0, var(--px, 0px), 0) scale(1.21); }

  /* panel sections settle in as they scroll up */
  .rv { opacity: 0; transform: translate3d(0, 26px, 0);
    transition: opacity .6s cubic-bezier(.22,1,.36,1) var(--rv-d, 0ms),
                transform .6s cubic-bezier(.22,1,.36,1) var(--rv-d, 0ms); }
  .rv.rv-in { opacity: 1; transform: none; }

  @media (prefers-reduced-motion: reduce) {
    .title-stamp { animation: none !important; opacity: 1 !important; }
    .rv { opacity: 1; transform: none; transition: none; }
    .issues::before, .wp .wp-photo-img { transform: none; }
  }
"""

assert '</style>' in template
inject = CSS + '\n' + font_css + '\n' + THEME + '\n  '
_idx = template.rfind('</style>')   # land after ALL base style blocks so the theme wins
template = template[:_idx] + inject + template[_idx:]

# drop the Google Fonts preconnect hints — everything is embedded, no network calls
import re as _re
template = _re.sub(r'\s*<link rel="preconnect"[^>]*>', '', template)

# Write the three blocks back.
def put(m, new_inner):
    return html[:m.start()] + m.group(1) + new_inner + m.group(3) + html[m.end():]

# Escape </script> so embedded script tags don't close the outer block
# (matches the bundler's own convention; JSON.parse restores it).
def enc(obj):
    return json.dumps(obj).replace('</script>', '<\\/script>')

# Apply from last to first so offsets stay valid.
for m, new_inner in sorted(
        [(man_m, enc(manifest)),
         (ext_m, enc(ext)),
         (tmpl_m, enc(template))],
        key=lambda x: x[0].start(), reverse=True):
    html = html[:m.start()] + m.group(1) + new_inner + m.group(3) + html[m.end():]

open(OUT, 'w', encoding='utf-8').write(html)
print('wrote', OUT)
print('  repacked     :', EDITED_UUIDS)
print('  images       :', [r for r, _, _ in IMAGES])
print('  ext_resources:', ext)
print('  out size     :', os.path.getsize(OUT))
