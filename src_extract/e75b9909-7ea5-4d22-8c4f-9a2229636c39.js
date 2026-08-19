/* ------------------------------------------------------------------ *
 *  BlockScene — isometric geological BLOCK DIAGRAM of the Himalaya.
 *  Three axes are made explicit:
 *    HEIGHT  (vertical)  — elevation, mountains rising
 *    LENGTH  (→ right)   — the south→north cross-section of belts
 *    DEPTH   (↗ back)    — the block's thickness, the third dimension
 *  The front face is the layered cross-section (rock units + thrust
 *  faults); the top face is the sunlit terrain; the right cap shows
 *  the depth of the cut.
 * ------------------------------------------------------------------ */
(function () {
  const { useRef, useEffect, useState, useLayoutEffect, useMemo } = React;

  /* ---------- colour helpers ---------- */
  const hexToRgb = (h) => {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

  const SNOW   = [233, 241, 250];
  const SHADOW = [12, 14, 28];
  const LIGHT  = [206, 216, 240];

  function faceColors(belt) {
    const base = hexToRgb(belt.color);
    const terra = hexToRgb((belt.terra && belt.terra.color) || belt.color);
    const frontTop = mix(base, [150, 158, 188], 0.10);
    const frontBot = mix(base, SHADOW, 0.58);
    return {
      frontTop: rgb(frontTop), frontBot: rgb(frontBot),
      topLit: rgb(mix(terra, LIGHT, 0.12)),
      topDim: rgb(mix(terra, SHADOW, 0.32)),
      rim: rgb(mix(terra, SNOW, belt.snow > 0 ? 0.75 : 0.4)),
    };
  }

  /* ---------- seeded noise ---------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const cosInterp = (a, b, f) => {
    const ff = (1 - Math.cos(f * Math.PI)) / 2;
    return a * (1 - ff) + b * ff;
  };
  const sampleArr = (arr, t) => {
    const p = t * (arr.length - 1), i = Math.floor(p), f = p - i;
    return cosInterp(arr[i], arr[Math.min(i + 1, arr.length - 1)], f);
  };
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const clamp01 = (t) => Math.min(Math.max(t, 0), 1);

  /* projection unit directions (screen space, per data unit) */
  const LX = 1.00, LY = 0.19;     // length axis: right, slight down
  const VX = 0.55, VY = -0.55;    // depth axis: right & up (recede) — strongly tilted toward the top

  const RT = 220;                 // crest resolution
  /* chunky convergence arrow, pointing +x, centered on origin */
  const ARROW_D = 'M-26 -5 L10 -5 L10 -12 L27 0 L10 12 L10 5 L-26 5 Z';
  const STAG = 0.55, DUR = 1.10;  // rise cascade
  const TOTAL = STAG + DUR;

  function RidgeScene({ belts, activeId, onHover, onPin, playKey, mode, reduced, view = 'strata', mapHighlight = [] }) {
    const wrapRef = useRef(null);
    const fogRef = useRef(null);
    const refs = useRef({});                 // id -> {front, top, rim}
    const capRef = useRef(null);
    const [dims, setDims] = useState({ w: 1280, h: 720 });
    const [risen, setRisen] = useState(false);
    const rafRef = useRef(0);
    const Tref = useRef(0);
    const prevKey = useRef(playKey);
    const dimsRef = useRef(dims); dimsRef.current = dims;

    const N = belts.length;

    /* ----- camera: 0 = tilted block (strata), 1 = flat overhead map ----- */
    const [cam, setCam] = useState(view === 'strata' ? 0 : 1);
    const camRef = useRef(cam);
    useEffect(() => {
      const target = view === 'strata' ? 0 : 1;
      if (reduced) { camRef.current = target; setCam(target); return; }
      const from = camRef.current;
      if (from === target) return;
      const dur = Math.max(1, 1150 * Math.abs(target - from));
      const t0 = performance.now();
      const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      let raf;
      const tick = (ts) => {
        const p = clamp01((ts - t0) / dur);
        const v = from + (target - from) * ease(p);
        camRef.current = v; setCam(v);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }, [view, reduced]);

    /* ----- precompute belt layout + height field (once) ----- */
    const field = useMemo(() => {
      const weights = { sub: 1, lesser: 1, greater: 1.45, tethyan: 1,
                        indus: 0.8, gangdese: 1, trans: 1.25 };
      const tot = belts.reduce((s, b) => s + (weights[b.id] || 1), 0);
      const bounds = [0]; let acc = 0;
      belts.forEach((b) => { acc += (weights[b.id] || 1) / tot; bounds.push(acc); });
      const centers = belts.map((_, i) => (bounds[i] + bounds[i + 1]) / 2);

      // envelope through belt crest elevations (amp), boosted
      const elev = belts.map((b) => Math.min(b.amp * 1.28, 1));
      const env = (u) => {
        if (u <= centers[0]) return elev[0] * (0.45 + 0.55 * (u / centers[0]));
        if (u >= centers[N - 1]) return elev[N - 1];
        let i = 0; while (i < N - 1 && u > centers[i + 1]) i++;
        const f = (u - centers[i]) / (centers[i + 1] - centers[i]);
        return cosInterp(elev[i], elev[i + 1], f);
      };
      const roughAt = (u) => {
        let i = 0; while (i < N - 1 && u > centers[i + 1]) i++;
        const f = clamp01((u - centers[i]) / (centers[i + 1] - centers[i] || 1));
        return cosInterp(belts[i].rough, belts[Math.min(i + 1, N - 1)].rough, f);
      };
      const noise = Array.from({ length: 80 }, (_, k) => mulberry32(k * 131 + 7)());
      const us = new Array(RT), Hn = new Array(RT);
      for (let k = 0; k < RT; k++) {
        const u = k / (RT - 1); us[k] = u;
        const detail = (sampleArr(noise, u) - 0.5) * 0.20 * roughAt(u);
        Hn[k] = clamp01(env(u) + detail) ;
      }
      // index range per belt
      const ranges = belts.map((b, i) => {
        let i0 = RT, i1 = 0;
        for (let k = 0; k < RT; k++) if (us[k] >= bounds[i] && us[k] <= bounds[i + 1]) { i0 = Math.min(i0, k); i1 = Math.max(i1, k); }
        return [Math.max(0, i0 - 1), Math.min(RT - 1, i1 + 1)];
      });
      // peak index per belt with peakLabel
      const peakIdx = {};
      belts.forEach((b, i) => {
        if (!b.peakLabel) return;
        const [a0, a1] = ranges[i]; let mi = a0;
        for (let k = a0; k <= a1; k++) if (Hn[k] > Hn[mi]) mi = k;
        peakIdx[b.id] = mi;
      });
      // snow coverage segments per belt (top surface above the local snowline)
      const snowSegs = {};
      belts.forEach((b, i) => {
        const sl = b.terra && b.terra.snowline;
        if (sl == null || sl > 1) return;
        const [a0, a1] = ranges[i]; const segs = []; let s = -1;
        for (let k = a0; k <= a1 + 1; k++) {
          const on = k <= a1 && Hn[k] >= sl;
          if (on && s < 0) s = k;
          if (!on && s >= 0) { if (k - s >= 2) segs.push([s, k - 1]); s = -1; }
        }
        if (segs.length) snowSegs[b.id] = segs;
      });
      return { bounds, centers, us, Hn, ranges, peakIdx, snowSegs };
    }, [belts]);

    const HBASE = 0.30;            // basement slab thickness (h units)

    /* ----- geometry frame (dims + camera; stable during rise) ----- */
    const geo = useMemo(() => {
      const { w: W, h: H } = dims;
      const LXc = 1.00, LYc = LY * (1 - cam);
      const VXc = VX * (1 - cam), VYc = -(0.55 + 0.45 * cam);
      const L = W * (0.545 + 0.175 * cam);
      const D0 = Math.min(W * 0.30, H * 0.56);
      const D = D0 + (H * 0.78 - D0) * cam;
      const Hh = H * 0.42 * Math.pow(1 - cam, 1.35);
      const maxCrest = HBASE + Math.max(...field.Hn);
      // raw projector (origin 0)
      const raw = (u, v, h) => [u * L * LXc + v * D * VXc,
                                u * L * LYc + v * D * VYc - h * Hh];
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
      for (let s = 0; s <= 1; s += 1) for (let k = 0; k < RT; k += 8) {
        const p1 = raw(field.us[k], s, HBASE + field.Hn[k]);
        const p0 = raw(field.us[k], s, 0);
        [p1, p0].forEach(([x, y]) => {
          minX = Math.min(minX, x); maxX = Math.max(maxX, x);
          minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        });
      }
      const ox = (W - (maxX + minX)) / 2;
      const oy = (H - (maxY + minY)) / 2 + H * 0.05 * (1 - cam);
      return { W, H, L, D, Hh, ox, oy, LXc, LYc, VXc, VYc,
               proj: (u, v, h) => { const [x, y] = raw(u, v, h); return [ox + x, oy + y]; } };
    }, [dims, field, cam]);

    const geoRef = useRef(geo); geoRef.current = geo;
    const pAt = (u, T) => easeOutCubic(clamp01((T - (1 - u) * STAG) / DUR));

    /* ----- build all paths for timeline T ----- */
    const applyT = (T) => {
      const { proj } = geoRef.current;
      const { us, Hn, ranges } = field;
      const crest = new Array(RT);
      for (let k = 0; k < RT; k++) crest[k] = HBASE + Hn[k] * pAt(us[k], T);

      const P = (u, v, h) => { const [x, y] = proj(u, v, h); return x.toFixed(1) + ' ' + y.toFixed(1); };

      // depth cap at north end (u=1) — only the belt band; plates wrap statically below
      if (capRef.current) {
        const c1 = crest[RT - 1];
        capRef.current.setAttribute('d',
          `M${P(1,0,HBASE)} L${P(1,1,HBASE)} L${P(1,1,c1)} L${P(1,0,c1)} Z`);
      }

      belts.forEach((b, bi) => {
        const [i0, i1] = ranges[bi];
        const r = refs.current[b.id]; if (!r) return;
        // FRONT band: crest (v=0) i0->i1, down to basement top, back
        let f = 'M';
        for (let k = i0; k <= i1; k++) f += P(us[k], 0, crest[k]) + ' L';
        f += P(us[i1], 0, HBASE) + ' L' + P(us[i0], 0, HBASE) + ' Z';
        if (r.front) r.front.setAttribute('d', f);
        // TOP ribbon: front crest i0->i1, back crest i1->i0
        let t = 'M';
        for (let k = i0; k <= i1; k++) t += P(us[k], 0, crest[k]) + ' L';
        for (let k = i1; k >= i0; k--) t += P(us[k], 1, crest[k]) + ' L';
        t = t.slice(0, -2) + 'Z';
        if (r.top) r.top.setAttribute('d', t);
        // RIM (front crest edge)
        if (r.rim) {
          let m = 'M';
          for (let k = i0; k <= i1; k++) m += P(us[k], 0, crest[k]) + ' L';
          r.rim.setAttribute('d', m.slice(0, -2));
        }
        // SNOW caps riding the top surface
        if (r.snow) {
          const segs = field.snowSegs[b.id] || [];
          let sp = '';
          segs.forEach(([a, b2]) => {
            sp += 'M';
            for (let k = a; k <= b2; k++) sp += P(us[k], 0, crest[k]) + ' L';
            for (let k = b2; k >= a; k--) sp += P(us[k], 1, crest[k]) + ' L';
            sp = sp.slice(0, -2) + 'Z ';
          });
          r.snow.setAttribute('d', sp.trim());
        }
      });
      if (fogRef.current) fogRef.current.style.opacity = clamp01(T / TOTAL);
    };

    /* ----- animation ----- */
    useEffect(() => {
      cancelAnimationFrame(rafRef.current);
      const target = mode === 'flat' ? 0 : TOTAL;
      if (reduced) { Tref.current = target; applyT(target); setRisen(mode !== 'flat'); return; }
      if (playKey !== prevKey.current) { Tref.current = 0; prevKey.current = playKey; }
      setRisen(false);
      const dir = target >= Tref.current ? 1 : -1;
      const baseT = Tref.current;
      let startTs = null;
      const tick = (ts) => {
        if (startTs === null) startTs = ts;
        const elapsed = (ts - startTs) / 1000;
        let T = baseT + dir * elapsed;
        T = dir > 0 ? Math.min(T, target) : Math.max(T, target);
        Tref.current = T;
        applyT(T);
        if (T !== target) rafRef.current = requestAnimationFrame(tick);
        else setRisen(mode !== 'flat');
      };
      rafRef.current = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafRef.current);
      // eslint-disable-next-line
    }, [playKey, mode, reduced]);

    // redraw current frame whenever the size/geometry changes (no animation restart)
    useLayoutEffect(() => { applyT(Tref.current); /* eslint-disable-next-line */ }, [geo]);

    // reveal hook (used for static capture / reduced environments)
    useEffect(() => {
      window.__himReveal = () => { Tref.current = TOTAL; applyT(TOTAL); setRisen(true); };
    });

    useLayoutEffect(() => {
      const el = wrapRef.current; if (!el) return;
      const ro = new ResizeObserver(() => {
        const r = el.getBoundingClientRect();
        if (r.width && r.height) setDims({ w: r.width, h: r.height });
      });
      ro.observe(el);
      return () => ro.disconnect();
    }, []);

    /* ----- static overlays computed at full crest ----- */
    const overlay = useMemo(() => {
      const { proj, L } = geo;
      const cfull = field.Hn.map((h) => HBASE + h);
      const nearestK = (u) => Math.round(u * (RT - 1));

      // thrust faults along the front face (south→north)
      const faultDefs = [
        { u: 0.015, code: 'MFT' },
        { u: field.bounds[1], code: 'MBT' },
        { u: field.bounds[2], code: 'MCT' },
        { u: field.bounds[3], code: 'STDZ' },
      ];
      const faults = faultDefs.map((d) => {
        const k = nearestK(d.u);
        const top = proj(d.u, 0, cfull[k]);
        const bot = proj(Math.min(1, d.u + 0.045), 0, HBASE);   // north-dipping
        const lbl = proj(d.u, 0, cfull[k]);
        return { ...d, top, bot, lbl };
      });

      /* ---- subsurface: the two plates + MHT, below the belts ---- */
      const MHTh = (u) => HBASE * (0.97 - 0.50 * u - 0.29 * u * u);  // north-dipping decollement
      const Pf = (u, h) => { const [x, y] = proj(u, 0, h); return x.toFixed(1) + ' ' + y.toFixed(1); };
      const mhtPts = (u0, u1) => {
        const n = 36; let s = '';
        for (let i = 0; i <= n; i++) {
          const u = u0 + (u1 - u0) * (i / n);
          s += (i ? ' L' : '') + Pf(u, MHTh(u));
        }
        return s;
      };
      const uS = field.centers[4];      // Indus suture surface trace
      const uSb = uS + 0.045;           // suture foot on the MHT (dips north)
      const sub = {
        indiaD:   `M${mhtPts(0, 1)} L${Pf(1, 0)} L${Pf(0, 0)} Z`,
        wedgeD:   `M${Pf(0, HBASE)} L${Pf(uS, HBASE)} L${Pf(uSb, MHTh(uSb))} L${mhtPts(uSb, 0)} Z`,
        eurasiaD: `M${Pf(uS, HBASE)} L${Pf(1, HBASE)} L${Pf(1, MHTh(1))} L${mhtPts(1, uSb)} Z`,
        mhtD:     `M${mhtPts(0.015, 1)}`,
        sutureD:  `M${Pf(uS, HBASE)} L${Pf(uSb, MHTh(uSb))}`,
      };
      // plates wrap around onto the depth-cap face (u = 1)
      const Pc = (v, h) => { const [x, y] = proj(1, v, h); return x.toFixed(1) + ' ' + y.toFixed(1); };
      sub.capIndiaD = `M${Pc(0, 0)} L${Pc(1, 0)} L${Pc(1, MHTh(1))} L${Pc(0, MHTh(1))} Z`;
      sub.capEuD    = `M${Pc(0, MHTh(1))} L${Pc(1, MHTh(1))} L${Pc(1, HBASE)} L${Pc(0, HBASE)} Z`;
      sub.capMhtD   = `M${Pc(0, MHTh(1))} L${Pc(1, MHTh(1))}`;
      const ang2 = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      const slabMid = (u) => MHTh(u) * 0.45;
      const wedgeMid = (u) => (MHTh(u) + HBASE) / 2;
      const at = (u, h) => proj(u, 0, h);
      const slabAng  = ang2(at(0.30, slabMid(0.30)), at(0.62, slabMid(0.62)));
      const wedgeAng = ang2(at(0.22, wedgeMid(0.22)), at(0.55, wedgeMid(0.55)));
      const euAng    = ang2(at(0.72, wedgeMid(0.72)), at(0.95, wedgeMid(0.95)));
      sub.labels = [
        { id: 'in', text: 'INDIAN PLATE',    cls: 'plate-name',    size: 16,  p: at(0.47, slabMid(0.47)),  rot: slabAng },
        { id: 'eu', text: 'EURASIAN PLATE',  cls: 'plate-name eu', size: 12,  p: at(0.825, wedgeMid(0.825)), rot: euAng },
        { id: 'wg', text: 'HIMALAYAN WEDGE', cls: 'wedge-name',    size: 9.5, p: at(0.36, wedgeMid(0.36)), rot: wedgeAng },
      ];
      sub.mhtLbl = { p: at(0.58, MHTh(0.58)), rot: slabAng };
      sub.arrows = [
        { p: at(0.145, slabMid(0.145)), rot: ang2(at(0.06, slabMid(0.06)), at(0.24, slabMid(0.24))), s: 1 },
        { p: at(0.88,  slabMid(0.88)),  rot: ang2(at(0.80, slabMid(0.80)), at(0.95, slabMid(0.95))), s: 0.58 },
        { p: at(0.945, wedgeMid(0.945)), rot: euAng + 180, s: 0.8 },
        { p: at(field.centers[2], HBASE + 0.085), rot: -90, s: 0.78 },
      ];
      // each thrust roots down into the MHT (an imbricate fan)
      sub.roots = faultDefs.map((d) => {
        const bx = Math.min(1, d.u + 0.045);
        const ur = Math.min(0.97, d.u + 0.17);
        const b = proj(bx, 0, HBASE), t2 = proj(ur, 0, MHTh(ur));
        const c = proj(d.u + 0.10, 0, HBASE - (HBASE - MHTh(ur)) * 0.42);
        return { code: d.code,
          d: `M${b[0].toFixed(1)} ${b[1].toFixed(1)} Q${c[0].toFixed(1)} ${c[1].toFixed(1)} ${t2[0].toFixed(1)} ${t2[1].toFixed(1)}` };
      });

      // belt zone labels riding the top surface
      const zones = belts.map((b, i) => {
        const k = nearestK(field.centers[i]);
        const [x, y] = proj(field.centers[i], 0.5, cfull[k]);
        return { id: b.id, name: b.name, x, y };
      });

      // present-day countries (schematic central transect through Nepal)
      const crestAt = (u) => cfull[nearestK(u)];
      const uIN = 0.075;                                       // India–Nepal border, south of the Siwaliks
      const uNC = field.us[field.peakIdx['greater']] || 0.40;  // Nepal–China border rides the high crest (over Everest)
      const borderLine = (u) => { const h = crestAt(u); return { a: proj(u, 0, h), b: proj(u, 1, h) }; };
      const topAng = Math.atan2(geo.LYc, geo.LXc) * 180 / Math.PI;
      const cname = (text, u, v) => { const [x, y] = proj(u, v == null ? 0.82 : v, crestAt(u)); return { text, x, y, rot: topAng }; };
      const countries = {
        borders: [borderLine(uIN), borderLine(uNC)],
        names: [
          cname('INDIA', 0.035),
          cname('NEPAL', (uIN + uNC) / 2),
          cname('CHINA · TIBET', (uNC + 1) / 2 - 0.07, 0.92),
        ],
      };
      // hoverable country regions covering the top surface
      const ribbon = (u0, u1) => {
        const k0 = nearestK(u0), k1 = nearestK(u1);
        let p = 'M';
        for (let k = k0; k <= k1; k++) { const q = proj(field.us[k], 0, cfull[k]); p += q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ' L'; }
        for (let k = k1; k >= k0; k--) { const q = proj(field.us[k], 1, cfull[k]); p += q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ' L'; }
        return p.slice(0, -2) + 'Z';
      };
      countries.regions = [
        { id: 'c-india', d: ribbon(0, uIN) },
        { id: 'c-nepal', d: ribbon(uIN, uNC) },
        { id: 'c-china', d: ribbon(uNC, 1) },
      ];

      // --- overhead map detail: wandering borders, shading, rivers, places ---
      const wobR = mulberry32(817);
      const wob = Array.from({ length: 28 }, () => wobR() - 0.5);
      const wline = (uB, amp) => {
        const n = 22; let s = 'M';
        for (let i = 0; i <= n; i++) {
          const v = i / n;
          const u = uB + sampleArr(wob, (v + uB) % 1) * amp;
          const q = proj(u, v, crestAt(u));
          s += q[0].toFixed(1) + ' ' + q[1].toFixed(1) + (i < n ? ' L' : '');
        }
        return s;
      };
      countries.wborders = [wline(uIN, 0.016), wline(uNC, 0.030)];

      const river = (v0, seedK, len) => {
        const r2 = mulberry32(seedK);
        const m = Array.from({ length: 12 }, () => r2() - 0.5);
        const n = 26; let s = 'M';
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const u = Math.max(0.01, uNC - 0.012 - t * len);
          const v = clamp01(v0 + sampleArr(m, t) * 0.16 * t + Math.sin(t * 7 + seedK) * 0.012);
          const q = proj(u, v, crestAt(u));
          s += q[0].toFixed(1) + ' ' + q[1].toFixed(1) + (i < n ? ' L' : '');
        }
        return s;
      };
      const tsangpo = (() => {
        const r2 = mulberry32(99);
        const m = Array.from({ length: 10 }, () => r2() - 0.5);
        const n = 24; let s = 'M';
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const u = 0.78 + sampleArr(m, t) * 0.05;
          const q = proj(u, t, crestAt(u));
          s += q[0].toFixed(1) + ' ' + q[1].toFixed(1) + (i < n ? ' L' : '');
        }
        return s;
      })();
      const vAng = (() => {
        const a = proj(0.8, 0.4, crestAt(0.8)), b = proj(0.8, 0.6, crestAt(0.8));
        return Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
      })();
      const shade = [];
      for (let k = 0; k + 4 < RT; k += 4) {
        const dH = field.Hn[k + 4] - field.Hn[k];
        if (Math.abs(dH) < 0.015) continue;
        const a = proj(field.us[k], 0, cfull[k]), b = proj(field.us[k + 4], 0, cfull[k + 4]),
              c2 = proj(field.us[k + 4], 1, cfull[k + 4]), d2 = proj(field.us[k], 1, cfull[k]);
        shade.push({ d: `M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)} L${c2[0].toFixed(1)} ${c2[1].toFixed(1)} L${d2[0].toFixed(1)} ${d2[1].toFixed(1)}Z`,
                     dark: dH > 0, o: Math.min(0.13, Math.abs(dH) * 0.85) });
      }
      const mapd = {
        shade,
        rivers: [
          { d: river(0.16, 11, uNC - 0.02) },
          { d: river(0.42, 23, uNC - 0.02) },
          { d: river(0.68, 37, uNC - 0.02) },
          { d: river(0.88, 53, (uNC - 0.02) * 0.75) },
          { d: tsangpo },
        ],
        rlabels: [
          { text: 'Koshi', p: proj(uNC * 0.5, 0.715, crestAt(uNC * 0.5)), rot: topAng },
          { text: 'Karnali', p: proj(uNC * 0.55, 0.135, crestAt(uNC * 0.55)), rot: topAng },
          { text: 'Yarlung Tsangpo', p: proj(0.825, 0.42, crestAt(0.825)), rot: vAng },
        ],
        cities: [
          { name: 'KATHMANDU', u: 0.20, v: 0.42 },
          { name: 'DARJEELING', u: 0.085, v: 0.74 },
          { name: 'LHASA', u: 0.875, v: 0.62 },
        ].map((c) => { const q = proj(c.u, c.v, crestAt(c.u)); return { name: c.name, x: q[0], y: q[1] }; }),
        everest: (() => { const q = proj(uNC, 0.52, crestAt(uNC)); return { x: q[0], y: q[1] }; })(),
        furn: (() => {
          const o = proj(0.025, 0.06, crestAt(0.025));
          const b = proj(0.09, 0.06, crestAt(0.09));
          const dx = b[0] - o[0], dy = b[1] - o[1], m = Math.hypot(dx, dy) || 1;
          return { o, n: [dx / m, dy / m], scaleEnd: proj(0.145, 0.06, crestAt(0.145)) };
        })(),
      };

      // peak callouts
      const peaks = belts.filter((b) => b.peakLabel).map((b) => {
        const k = field.peakIdx[b.id];
        const [x, y] = proj(field.us[k], 0.5, cfull[k]);
        return { id: b.id, x, y, ...b.peakLabel };
      });

      // axis gnomon (fixed-pixel arrows from a corner)
      const norm = (x, y, len) => { const m = Math.hypot(x, y) || 1; return [x / m * len, y / m * len]; };
      const AL = 64;
      const gx = 92, gy = geo.H - 104;
      const Lv = norm(LX, LY, AL), Dv = norm(VX, VY, AL), Hv = [0, -AL];
      const gnomon = { ox: gx, oy: gy,
        L: [gx + Lv[0], gy + Lv[1]],
        D: [gx + Dv[0], gy + Dv[1]],
        H: [gx + Hv[0], gy + Hv[1]] };

      return { faults, zones, peaks, gnomon, sub, countries, mapd };
    }, [geo, field]);

    const { w: W, h: H } = dims;
    const geoFade = Math.max(0, 1 - cam * 2.2);   // cross-section faces & plates
    const annFade = Math.max(0, 1 - cam * 3);     // geological annotations
    const mapDetail = Math.max(0, (cam - 0.7) / 0.3);  // rivers, cities, shading
    const beltPE = view === 'strata' ? 'auto' : 'none';
    const arrow = (a, b) => `M${a[0]} ${a[1]} L${b[0]} ${b[1]}`;

    return (
      <div className={'scene-wrap' + (activeId ? ' has-active' : '')} ref={wrapRef}>
        <svg className="scene-svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`}
             preserveAspectRatio="none">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#22261A" />
              <stop offset="0.5" stopColor="#1D2015" />
              <stop offset="0.78" stopColor="#1B1E13" />
              <stop offset="1" stopColor="#1A1D12" />
            </linearGradient>
            <radialGradient id="sun" cx="0.6" cy="0.26" r="0.6">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
            <filter id="softer" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="40" />
            </filter>
            <linearGradient id="base-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#3C3022" />
              <stop offset="1" stopColor="#241B12" />
            </linearGradient>
            <linearGradient id="cap-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#B06080" />
              <stop offset="1" stopColor="#7A4259" />
            </linearGradient>
            <linearGradient id="cap-in" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#CC5F73" />
              <stop offset="1" stopColor="#963D50" />
            </linearGradient>
            <linearGradient id="cap-eu" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#D98E58" />
              <stop offset="1" stopColor="#A5633A" />
            </linearGradient>
            <linearGradient id="plate-in" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#E57E92" />
              <stop offset="1" stopColor="#B14E62" />
            </linearGradient>
            <linearGradient id="plate-eu" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ECA76F" />
              <stop offset="1" stopColor="#BC7642" />
            </linearGradient>
            <pattern id="hatch-i" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
              <line x1="0" y1="0" x2="0" y2="9" stroke="rgba(110,25,45,.22)" strokeWidth="1.3" />
            </pattern>
            <pattern id="hatch-e" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)">
              <line x1="0" y1="0" x2="0" y2="10" stroke="rgba(120,60,15,.20)" strokeWidth="1.3" />
            </pattern>
            {belts.map((b) => {
              const c = faceColors(b);
              return (
                <React.Fragment key={b.id}>
                  <linearGradient id={`f-${b.id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor={c.frontTop} />
                    <stop offset="1" stopColor={c.frontBot} />
                  </linearGradient>
                  <linearGradient id={`t-${b.id}`} x1="0" y1="1" x2="0.65" y2="0">
                    <stop offset="0" stopColor={c.topLit} />
                    <stop offset="1" stopColor={c.topDim} />
                  </linearGradient>
                </React.Fragment>
              );
            })}
          </defs>

          <rect x="0" y="0" width={W} height={H} fill="url(#sky)" />

          <g className="cloud" filter="url(#softer)">
            <ellipse cx={W * 0.18} cy={H * 0.20} rx={W * 0.13} ry={H * 0.05} fill="#3A4150" opacity="0.22" />
            <ellipse cx={W * 0.30} cy={H * 0.15} rx={W * 0.10} ry={H * 0.045} fill="#333A48" opacity="0.18" />
            <ellipse cx={W * 0.72} cy={H * 0.12} rx={W * 0.11} ry={H * 0.04} fill="#2E3441" opacity="0.16" />
          </g>

          {/* ===== THE BLOCK ===== */}
          {/* depth cap (north end): belt band, animated */}
          <path ref={capRef} d="" fill="url(#cap-grad)" stroke="rgba(30,20,30,.4)" strokeWidth="1" opacity={geoFade} />

          {/* per-belt: top ribbon then front band */}
          {belts.map((b) => {
            const c = faceColors(b);
            const active = b.id === activeId;
            return (
              <g key={b.id} className={'layer layer-' + b.id + (active ? ' active' : '')}
                 style={{ pointerEvents: beltPE }}
                 onMouseEnter={() => onHover(b.id)}
                 onMouseLeave={() => onHover(null)}
                 onClick={() => onPin(b.id)}>
                <path ref={(el) => (refs.current[b.id] = { ...(refs.current[b.id] || {}), top: el })}
                      d="" fill={`url(#t-${b.id})`} stroke="rgba(8,10,20,.32)" strokeWidth="1" strokeLinejoin="round" />
                {field.snowSegs[b.id] && (
                  <path ref={(el) => (refs.current[b.id] = { ...(refs.current[b.id] || {}), snow: el })}
                        d="" fill="#ECF2F9" fillOpacity="0.95" stroke="rgba(150,168,196,.4)" strokeWidth="0.8" strokeLinejoin="round" style={{ pointerEvents: 'none' }} />
                )}
                <path ref={(el) => (refs.current[b.id] = { ...(refs.current[b.id] || {}), front: el })}
                      d="" fill={`url(#f-${b.id})`} stroke="rgba(8,10,20,.4)" strokeWidth="1" strokeLinejoin="round" opacity={geoFade} />
                {b.snow > 0.35 && (
                  <path ref={(el) => (refs.current[b.id] = { ...(refs.current[b.id] || {}), rim: el })}
                        d="" fill="none" stroke={c.rim} strokeWidth="2" strokeOpacity="0.7" strokeLinejoin="round" opacity={geoFade} />
                )}
              </g>
            );
          })}

          {/* ===== subsurface: plates on the front face ===== */}
          <g className="plates" opacity={geoFade} style={{ pointerEvents: beltPE }}>
            <path d={overlay.sub.wedgeD} fill="url(#base-grad)" stroke="rgba(90,60,25,.3)" strokeWidth="1" />
            <g className={'layer layer-eurasia' + (activeId === 'plate-eurasia' ? ' active' : '')}
               onMouseEnter={() => onHover('plate-eurasia')}
               onMouseLeave={() => onHover(null)}
               onClick={() => onPin('plate-eurasia')}>
              <path d={overlay.sub.eurasiaD} fill="url(#plate-eu)" stroke="rgba(60,35,15,.35)" strokeWidth="1" />
              <path d={overlay.sub.eurasiaD} fill="url(#hatch-e)" style={{ pointerEvents: 'none' }} />
              <path d={overlay.sub.capEuD} fill="url(#cap-eu)" stroke="rgba(60,35,15,.35)" strokeWidth="1" />
              <path d={overlay.sub.capEuD} fill="url(#hatch-e)" style={{ pointerEvents: 'none' }} />
            </g>
            <g className={'layer layer-india' + (activeId === 'plate-india' ? ' active' : '')}
               onMouseEnter={() => onHover('plate-india')}
               onMouseLeave={() => onHover(null)}
               onClick={() => onPin('plate-india')}>
              <path d={overlay.sub.indiaD} fill="url(#plate-in)" stroke="rgba(80,25,40,.4)" strokeWidth="1" />
              <path d={overlay.sub.indiaD} fill="url(#hatch-i)" style={{ pointerEvents: 'none' }} />
              <path d={overlay.sub.capIndiaD} fill="url(#cap-in)" stroke="rgba(80,25,40,.4)" strokeWidth="1" />
              <path d={overlay.sub.capIndiaD} fill="url(#hatch-i)" style={{ pointerEvents: 'none' }} />
            </g>
            <path d={overlay.sub.sutureD} stroke="rgba(30,130,85,.7)" strokeWidth="2" fill="none" style={{ pointerEvents: 'none' }} />
            <path d={overlay.sub.mhtD} className="mht-line" fill="none" style={{ pointerEvents: 'none' }} />
            <path d={overlay.sub.capMhtD} className="mht-line" fill="none" style={{ pointerEvents: 'none' }} />
          </g>

          {/* fog */}
          <g ref={fogRef} className="fog" style={{ opacity: 0 }} />

          {/* ===== annotations ===== */}
          <g className={'annotations' + (risen ? ' show' : '')}>
           <g opacity={annFade}>
            {/* thrust faults */}
            {overlay.faults.map((f) => (
              <g key={f.code}>
                <line x1={f.top[0]} y1={f.top[1]} x2={f.bot[0]} y2={f.bot[1]} className="fault-line" />
              </g>
            ))}
            {/* zone labels on the surface */}
            {overlay.zones.map((z) => (
              <text key={z.id} x={z.x} y={z.y} className="zone-label" textAnchor="middle">{z.name}</text>
            ))}
            {/* fault roots soling into the MHT */}
            {overlay.sub.roots.map((r) => (
              <path key={r.code} d={r.d} className="fault-root" />
            ))}
            {/* plate labels */}
            {overlay.sub.labels.map((l) => (
              <text key={l.id} className={l.cls} fontSize={l.size} textAnchor="middle"
                    transform={`translate(${l.p[0]} ${l.p[1]}) rotate(${l.rot})`}>{l.text}</text>
            ))}
            {/* convergence + uplift arrows */}
            {overlay.sub.arrows.map((a, i) => (
              <g key={i} transform={`translate(${a.p[0]} ${a.p[1]}) rotate(${a.rot}) scale(${a.s})`}>
                <path className="push-arrow" d={ARROW_D} />
              </g>
            ))}
           </g>
          </g>

          {/* ===== countries layer (survives the camera move) ===== */}
          <g className={'countries-layer' + (risen ? ' show' : '')}>
            {mapDetail > 0 && (
              <g className="map-detail" opacity={mapDetail} style={{ pointerEvents: 'none' }}>
                {overlay.mapd.shade.map((s, i) => (
                  <path key={i} d={s.d} fill={s.dark ? '#1d2430' : '#ffffff'} opacity={s.o} />
                ))}
                {overlay.mapd.rivers.map((r, i) => (
                  <path key={i} d={r.d} className="map-river" />
                ))}
                {overlay.mapd.rlabels.map((l) => (
                  <text key={l.text} className="map-river-label" textAnchor="middle"
                        transform={`translate(${l.p[0]} ${l.p[1]}) rotate(${l.rot})`}>{l.text}</text>
                ))}
                {overlay.mapd.cities.map((c) => (
                  <g key={c.name}>
                    <circle cx={c.x} cy={c.y} r="3" className="map-city-dot" />
                    <text x={c.x + 7} y={c.y + 3.5} className="map-city-label">{c.name}</text>
                  </g>
                ))}
                <g>
                  <path d={`M${overlay.mapd.everest.x} ${overlay.mapd.everest.y - 6} L${overlay.mapd.everest.x + 5} ${overlay.mapd.everest.y + 3} L${overlay.mapd.everest.x - 5} ${overlay.mapd.everest.y + 3} Z`} className="map-peak-tri" />
                  <text x={overlay.mapd.everest.x + 9} y={overlay.mapd.everest.y + 3} className="map-peak">EVEREST · 8,849 m</text>
                </g>
                <g>
                  <line x1={overlay.mapd.furn.o[0]} y1={overlay.mapd.furn.o[1]}
                        x2={overlay.mapd.furn.o[0] + overlay.mapd.furn.n[0] * 34} y2={overlay.mapd.furn.o[1] + overlay.mapd.furn.n[1] * 34}
                        className="map-furn-line" />
                  <path d={`M${overlay.mapd.furn.o[0] + overlay.mapd.furn.n[0] * 40} ${overlay.mapd.furn.o[1] + overlay.mapd.furn.n[1] * 40} L${overlay.mapd.furn.o[0] + overlay.mapd.furn.n[0] * 28 - overlay.mapd.furn.n[1] * 5} ${overlay.mapd.furn.o[1] + overlay.mapd.furn.n[1] * 28 + overlay.mapd.furn.n[0] * 5} L${overlay.mapd.furn.o[0] + overlay.mapd.furn.n[0] * 28 + overlay.mapd.furn.n[1] * 5} ${overlay.mapd.furn.o[1] + overlay.mapd.furn.n[1] * 28 - overlay.mapd.furn.n[0] * 5} Z`} className="map-furn-tri" />
                  <text x={overlay.mapd.furn.o[0] + overlay.mapd.furn.n[0] * 50} y={overlay.mapd.furn.o[1] + overlay.mapd.furn.n[1] * 50 + 3} className="map-furn" textAnchor="middle">N</text>
                  <line x1={overlay.mapd.furn.o[0]} y1={overlay.mapd.furn.o[1] - 18}
                        x2={overlay.mapd.furn.scaleEnd[0]} y2={overlay.mapd.furn.scaleEnd[1] - 18} className="map-furn-line" />
                  <text x={(overlay.mapd.furn.o[0] + overlay.mapd.furn.scaleEnd[0]) / 2} y={overlay.mapd.furn.o[1] - 25} className="map-furn" textAnchor="middle">≈ 150 KM</text>
                  <text x={overlay.mapd.furn.o[0]} y={overlay.mapd.furn.o[1] - 42} className="map-furn">SCHEMATIC TRANSECT · NOT TO SCALE</text>
                </g>
              </g>
            )}
            {overlay.countries.regions.map((r) => {
              const cd = (window.HIMALAYA.countries || []).find((c) => c.id === r.id) || {};
              const on = activeId === r.id || (mapHighlight || []).indexOf(r.id) >= 0;
              return (
                <path key={r.id} d={r.d} className="country-region"
                      fill={cd.color || '#d97a2b'} fillOpacity={on ? 0.28 : 0.001}
                      stroke={cd.color || '#d97a2b'} strokeOpacity={on ? 0.9 : 0} strokeWidth="2.5" strokeLinejoin="round"
                      style={{ pointerEvents: view === 'countries' ? 'all' : 'none', cursor: 'pointer', transition: 'fill-opacity .3s ease, stroke-opacity .3s ease' }}
                      onMouseEnter={() => onHover(r.id)}
                      onMouseLeave={() => onHover(null)}
                      onClick={() => onPin(r.id)} />
              );
            })}
            {overlay.countries.wborders.map((d, i) => (
              <path key={i} d={d} className="country-line" fill="none" style={{ pointerEvents: 'none' }} />
            ))}
            {overlay.countries.names.map((c) => (
              <text key={c.text} className="country-name" textAnchor="middle" fontSize={11 + 7 * cam}
                    style={{ pointerEvents: 'none' }}
                    transform={`translate(${c.x} ${c.y}) rotate(${c.rot})`}>{c.text}</text>
            ))}
          </g>

        </svg>
      </div>
    );
  }

  window.RidgeScene = RidgeScene;
})();
