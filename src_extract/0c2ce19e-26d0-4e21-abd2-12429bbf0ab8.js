/* ------------------------------------------------------------------ *
 *  HIMALAYA BIOREGION — geological belt data + scene geometry
 *  Order: SOUTH (front) -> NORTH (back), matching the cross-section.
 * ------------------------------------------------------------------ */
window.HIMALAYA = (function () {
  // Each belt keeps the IDENTITY hue from the source-map legend,
  // refined into a harmonious, premium palette.
  const belts = [
    {
      id: 'sub',
      name: 'Sub Himalaya',
      sub: 'Siwalik foothills',
      color: '#8C95A8',          // legend grey -> cool slate
      rock: 'Cenozoic molasse: sandstone, mudstone & conglomerate',
      elevation: '300 – 1,500 m',
      age: 'Miocene–Pleistocene · ~16–1 Ma',
      fault: 'MFT – MBT',
      blurb: 'Young eroded debris of the rising range, shed southward onto the plains.',
      terra: { color: '#5F7B4D', snowline: 9 },   // forested foothills
      geo: 'Miocene molasse · 300–1,500 m · MFT–MBT',
      story: 'Where the range meets the plains: flash floods tear through fast-growing towns, and the springs that feed them are failing.',
      water: 'Roughly half of all perennial springs in the foothill belt now run dry or only seasonally.',
      knowledge: 'Centuries of flood-wise siting and water harvesting in these foothills fit no official form.',
      tags: ['water', 'livelihoods', 'legibility'],
      // geometry (fractions of scene height H)
      base: 0.96, amp: 0.085, rough: 0.55, peaks: 9, seed: 12, snow: 0,
    },
    {
      id: 'lesser',
      name: 'Lesser Himalaya',
      sub: 'Lower Himalayan sequence',
      color: '#E2A23C',          // legend gold -> warm amber
      rock: 'Proterozoic metasediments: slate, phyllite, quartzite & dolomite',
      elevation: '1,500 – 3,000 m',
      age: 'Paleo–Mesoproterozoic · ~1,800–850 Ma',
      fault: 'MBT – MCT',
      blurb: 'Folded ancient sediments thrust over the foothills along the Main Boundary Thrust.',
      terra: { color: '#74814F', snowline: 9 },   // terraced green-brown mid hills
      geo: 'Proterozoic metasediments · 1,500–3,000 m · MBT–MCT',
      story: 'The terraced heartland: most of the range’s people farm here, and most of its young people now work somewhere else.',
      water: 'Spring depletion in these mid-hills touches ~50 M people across 12 Indian states.',
      knowledge: 'Stone-and-timber houses here survive earthquakes that flatten modern concrete ones.',
      tags: ['livelihoods', 'water', 'legibility'],
      base: 0.91, amp: 0.20, rough: 0.62, peaks: 8, seed: 47, snow: 0,
    },
    {
      id: 'greater',
      name: 'Greater Himalaya',
      sub: 'Higher Himalayan Crystallines',
      color: '#A9C6DC',          // legend light-blue -> glacial blue
      rock: 'High-grade gneiss, schist, migmatite & leucogranite',
      elevation: '> 5,000 m · peaks > 8,000 m',
      age: 'Protolith Proterozoic · metamorphosed ~35–15 Ma',
      fault: 'MCT – STDZ',
      blurb: 'The crystalline core: Everest and Kangchenjunga ride this exhumed slab of deep crust.',
      terra: { color: '#8E939E', snowline: 0.52 }, // bare rock, heavy snow above the line
      geo: 'Crystalline core · peaks > 8,000 m · MCT–STDZ',
      story: 'Everest’s belt: shrinking glaciers, expedition waste, and an economy carried up the icefall on Sherpa backs.',
      water: 'Glacier mass loss here has doubled since 2000.',
      tags: ['water', 'waste', 'tourism'],
      base: 0.87, amp: 0.62, rough: 0.92, peaks: 6, seed: 91, snow: 1,
      peakLabel: { text: 'EVEREST', sub: '8,849 m', at: 0.42 },
    },
    {
      id: 'tethyan',
      name: 'Tethyan Himalaya',
      sub: 'Tibetan Sedimentary Sequence',
      color: '#9FC9A8',          // legend pale-green -> soft sage
      rock: 'Marine limestone, shale & fossiliferous strata (ammonites)',
      elevation: '4,000 – 6,000 m',
      age: 'Neoproterozoic – Eocene',
      fault: 'above STDZ',
      blurb: 'A near-complete ocean record: seafloor sediments lifted onto the roof of the world.',
      terra: { color: '#A8906A', snowline: 0.47 }, // high arid tan, sporadic snow
      geo: 'Tethyan marine strata · 4,000–6,000 m · above STDZ',
      story: 'High, dry valleys in the rain shadow: meltwater is the only water, and there is less of it every year.',
      water: 'Four consecutive years of below-average snow persistence on these slopes.',
      tags: ['water', 'livelihoods'],
      base: 0.81, amp: 0.34, rough: 0.6, peaks: 7, seed: 23, snow: 0.4,
    },
    {
      id: 'indus',
      name: 'Indus Suture Zone',
      sub: 'Indus–Tsangpo Suture',
      color: '#37B07A',          // legend green -> vivid emerald (the seam)
      rock: 'Ophiolites & mélange: fragments of vanished Tethys ocean crust',
      elevation: '~ 4,000 m valley',
      age: 'India–Asia collision · ~55–50 Ma',
      fault: 'the suture itself',
      blurb: 'The scar where India welded to Asia, sealing an entire ocean shut.',
      terra: { color: '#A29067', snowline: 9 },   // arid suture valley
      geo: 'Ophiolitic suture mélange · ~4,000 m valleys',
      story: 'The old trade corridor along the seam: herders and caravan towns now bet their futures on roads and tourism.',
      tags: ['livelihoods', 'tourism'],
      base: 0.77, amp: 0.14, rough: 0.45, peaks: 10, seed: 64, snow: 0,
    },
    {
      id: 'gangdese',
      name: 'Gangdese Batholiths',
      sub: 'Trans-Himalayan / Ladakh batholith',
      color: '#9D86CC',          // legend muted-purple -> violet
      rock: 'Calc-alkaline granitoids: granodiorite & diorite',
      elevation: 'high arc terrain',
      age: 'Andean-type arc · ~103–50 Ma',
      fault: 'north of suture',
      blurb: 'Roots of an Andean-type volcanic arc, fired by the subducting Tethys ocean.',
      terra: { color: '#8C7C64', snowline: 9 },   // dry Tibetan arc terrain
      geo: 'Arc granitoids · edge of the Tibetan plateau',
      story: 'Plateau pastoralism under pressure: degrading rangeland and resettlement are reshaping nomad life.',
      tags: ['livelihoods'],
      base: 0.735, amp: 0.30, rough: 0.7, peaks: 7, seed: 5, snow: 0.25,
    },
    {
      id: 'trans',
      name: 'Trans Himalaya',
      sub: 'Karakoram · Ladakh · Zanskar',
      color: '#CD6E93',          // legend magenta -> rose
      rock: 'Granitoids, gneiss & uplifted marine sediments',
      elevation: '> 6,000 m · K2 8,611 m',
      age: 'Mesozoic – Cenozoic',
      fault: 'north of ISZ',
      blurb: 'The arid northern ranges in the rain shadow, beyond the monsoon’s reach.',
      terra: { color: '#9C8B75', snowline: 0.50 }, // rain-shadow desert, snow on the crests
      geo: 'Karakoram granitoids & gneiss · K2 8,611 m',
      story: 'The arid extreme: villages here live on glacier tongues alone, the first to feel it as the ice retreats.',
      water: 'Glacier-melt contributions to the Indus are already declining.',
      tags: ['water', 'tourism'],
      base: 0.705, amp: 0.5, rough: 0.85, peaks: 6, seed: 78, snow: 0.7,
      peakLabel: { text: 'KARAKORAM', sub: 'K2 · 8,611 m', at: 0.66 },
    },
  ];

  const faults = [
    { code: 'MFT', name: 'Main Frontal Thrust' },
    { code: 'MBT', name: 'Main Boundary Thrust' },
    { code: 'MCT', name: 'Main Central Thrust' },
    { code: 'STDZ', name: 'South Tibetan Detachment Zone' },
    { code: 'MHT', name: 'Main Himalayan Thrust, the plate interface' },
  ];

  /* The two colliding plates, shown beneath the surface belts. */
  const plates = [
    {
      id: 'plate-india',
      name: 'Indian Plate',
      sub: 'Subducting continental lithosphere',
      color: '#B05A4C',
      rock: 'Archean–Proterozoic cratonic basement: granite & gneiss',
      elevation: 'subsurface · roof = MHT',
      age: 'Craton > 2.5 Ga · colliding since ~55 Ma',
      fault: 'MHT (roof thrust)',
      blurb: 'The engine of the range, still driving north at ~4–5 cm a year, sliding beneath the Himalaya along the Main Himalayan Thrust.',
    },
    {
      id: 'plate-eurasia',
      name: 'Eurasian Plate',
      sub: 'Overriding plate · Tibetan crust',
      color: '#5E5B85',
      rock: 'Thickened continental crust, ~70 km deep beneath Tibet',
      elevation: 'subsurface · north of the suture',
      age: 'Assembled Paleozoic–Mesozoic terranes',
      fault: 'backstop behind the ISZ',
      blurb: 'The unyielding backstop. India’s push doubles the crust here, floating the Tibetan plateau five kilometres into the sky.',
    },
  ];

  /* ---- present-day countries on the surface ---- */
  const countries = [
    { id: 'c-india', name: 'India', sub: 'Indian Himalayan Region', color: '#D98E3B',
      blurb: 'Eleven states and territories ride the arc, from Ladakh\u2019s high desert to the wet hills of Arunachal.',
      facts: [['In range', 'Ladakh \u00b7 Himachal \u00b7 Uttarakhand \u00b7 Sikkim \u00b7 Arunachal'],
              ['People', '~50 M in the Indian Himalayan Region'],
              ['Water', 'spring depletion across 12 states; ~\u00bd of perennial springs dry or seasonal'],
              ['Rivers born here', 'Ganga \u00b7 Indus tributaries \u00b7 Brahmaputra']] },
    { id: 'c-nepal', name: 'Nepal', sub: 'The all-Himalayan nation', color: '#C04A55',
      blurb: 'The only country that is Himalaya end to end: Terai plain to Everest\u2019s summit in 150 km.',
      facts: [['In range', 'the whole country: 8 of the world\u2019s 14 eight-thousanders'],
              ['People', '~30 M, Tharu plains to Sherpa Khumbu'],
              ['Rivers', 'Koshi \u00b7 Gandaki \u00b7 Karnali, all bound for the Ganga']] },
    { id: 'c-china', name: 'China \u00b7 Tibet', sub: 'The plateau behind the wall', color: '#7E74B8',
      blurb: 'North of the crest the rain stops and the land stays high: the plateau the collision built.',
      facts: [['In range', 'Tibet Autonomous Region \u00b7 mean elevation ~4,500 m'],
              ['People', '~3.7 M across the plateau'],
              ['Rivers born here', 'Yarlung Tsangpo \u00b7 Indus \u00b7 Sutlej']] },
    /* west & east of the transect — shown in the countries rail, not on the ridge */
    { id: 'c-afghanistan', name: 'Afghanistan', sub: 'Hindu Kush, far west', color: '#4E7FB0', offMap: true,
      blurb: 'Kabul, nestled in the Hindu Kush, is rapidly running out of water as snow cover declines and glacier melt thins \u2014 urban scarcity without recent precedent.',
      facts: [['Capital', 'Kabul \u00b7 traditional sources failing'],
              ['Drivers', 'declining snow cover \u00b7 diminishing glacier melt']] },
    { id: 'c-pakistan', name: 'Pakistan', sub: 'Karakoram & the Indus', color: '#4F9A6B', offMap: true,
      blurb: 'The suspension of the Indus Waters Treaty in April 2025 turned a hydrological squeeze into an existential one: most of the country drinks from treaty-governed rivers.',
      facts: [['At stake', '80% of agricultural production on treaty-governed flows'],
              ['Since', 'treaty suspended April 2025'],
              ['Compounding', 'glacier-melt share of the Indus is declining']] },
    { id: 'c-bhutan', name: 'Bhutan', sub: 'Eastern Himalaya', color: '#8FA04A', offMap: true,
      blurb: 'Forest cover stayed high, yet about a quarter of its mountain springs are gone \u2014 depletion driven by climate, not the axe.',
      facts: [['Springs lost', '~25%, despite high forest cover'],
              ['Signal', 'climate-driven, not deforestation-driven']] },
    { id: 'c-bangladesh', name: 'Bangladesh', sub: 'The delta downstream', color: '#3F93A6', offMap: true,
      blurb: 'Downstream of the drying range: the Ganges Water Sharing Treaty expires in December 2026 just as its own groundwater gives way.',
      facts: [['Groundwater', 'down ~\u2153 in a single decade'],
              ['Projection', 'declines up to 115 m by 2050 in places'],
              ['Deadline', 'Ganges Treaty expires Dec 2026']] },
  ];

  /* ---- issues ---- */
  const issues = [
    { id: 'water', kicker: 'THE THIRD POLE', title: 'Water Crisis', waterPanel: true,
      dek: 'One frozen water tower, six nations downstream.',
      story: [
        'Hindu Kush Himalayan ice is the largest frozen store of fresh water outside the poles: the headwaters of the Ganga, Indus, Brahmaputra and seven other great rivers.',
        'The range is warming faster than the global average. Glaciers are losing mass, the snowline is climbing, and the mid-hill springs that villages actually drink from are drying first.'],
      byCountry: [
        ['c-india', 'Half of all perennial springs are dry or seasonal; ~50 M people across 12 states feel it, and sensitive border districts are emptying.'],
        ['c-pakistan', 'The Indus Waters Treaty, suspended April 2025, governed the rivers behind 80% of its agriculture \u2014 just as glacier melt declines.'],
        ['c-nepal', 'Groundwater is falling from mountains to Tarai; Kathmandu\u2019s shallow aquifers have dried, so non-replenishable deep ones are now mined.'],
        ['c-bhutan', 'About 25% of mountain springs lost despite high forest cover \u2014 a climate signal, not a deforestation one.'],
        ['c-bangladesh', 'The Ganges Treaty expires December 2026; groundwater is down ~\u2153 in a decade, with drops of up to 115 m projected by 2050.'],
        ['c-afghanistan', 'Kabul is rapidly running out of water as snow cover and glacier melt fail \u2014 scarcity without recent precedent.']],
      drivers: [
        'glacier mass loss \u2014 doubled since 2000',
        '4 straight years of below-average snow persistence',
        'shifting rainfall & monsoon variability',
        'dams, hydropower & irrigation outpacing their sources'],
      asymmetry: {
        upstream: 'UPSTREAM \u00b7 Tibet / China',
        downstream: 'six nations downstream \u00b7 no veto over the source',
        cards: [
          ['Weaponized Water', 'Upstream can restrict flows in conflict, fill reservoirs to flood downstream, or divert rivers. Downstream defense is diplomacy only \u2014 and it\u2019s eroding.'],
          ['Speed of Crisis', 'Dam closures and diversions at the source create acute shortages thousands of kilometres downstream within days.']],
      },
      strip: 'linear-gradient(90deg,#8E939E,#ECF2F9 40%,#A9C6DC)',
      countries: ['c-india', 'c-pakistan', 'c-nepal', 'c-china', 'c-bhutan', 'c-bangladesh', 'c-afghanistan'], belt: 'greater' },
    { id: 'waste', kicker: 'SAGARMATHA \u00b7 CHOMOLUNGMA', title: 'Waste & Pollution',
      dek: 'Everest\u2019s high camps became the world\u2019s highest dump; cleanup is now an institution.',
      story: [
        'Every expedition hauls oxygen bottles, tents, fuel and food up the mountain, and for decades much of it stayed where it was dropped.',
        'Deposit schemes now require climbers to carry their waste back down, and army-led campaigns have dragged tonnes off the slopes. The harder problem sits below: trekking towns with no landfill for booming traffic.'],
      figures: [['~119 t', 'of waste removed by Nepal\u2019s cleanup campaigns since 2019'],
                ['$4,000', 'garbage deposit, refunded only if ~8 kg comes back down']],
      strip: 'linear-gradient(90deg,#ECF2F9,#8E939E 55%,#A8906A)',
      countries: ['c-nepal'], belt: 'greater' },
    { id: 'tourism', kicker: 'KHUMBU \u00b7 THE EVEREST ECONOMY', title: 'The Effect of Tourism',
      dek: 'For clients, a once-in-a-lifetime summit. For Sherpas, a workplace, and a goddess.',
      story: [
        'For most foreign climbers, Everest is a single summit push. For the Sherpas who make it possible, it is a workplace: fixing ropes, ferrying loads, crossing the Khumbu Icefall, the most dangerous stretch, again and again in one season.',
        'It is also a different mountain: Chomolungma, a goddess climbed with pujas and obligations, not conquered. The wages anchor Khumbu\u2019s economy; the risk is carried disproportionately by the people who live at its foot.'],
      figures: [['20\u201330\u00d7', 'icefall crossings a working Sherpa may make per season; clients make ~2\u20134'],
                ['~$11,000+', 'Nepal\u2019s permit fee per foreign climber'],
                ['~1/3', 'of all deaths on Everest have been Nepali staff']],
      strip: 'linear-gradient(90deg,#ECF2F9,#8E939E 45%,#5F7B4D)',
      countries: ['c-nepal'], belt: 'greater' },
    { id: 'livelihoods', kicker: 'FIELDS, HERDS & REMITTANCES', title: 'Livelihoods',
      livelihoodsPanel: true, panelTitle: 'Himalayan Livelihoods',
      dek: 'Terraces, transhumance and trade: an economy now hollowed by out-migration.',
      brief: [
        { h: 'The common crisis', p: [
          'Gender inequality structurally compounds vulnerability. Across all eight countries, women bear disproportionate burdens of climate and livelihood change \u2014 taking on increased agricultural labor as men migrate, facing reduced decision-making power over land and resources, and confronting greater exposure to disaster risk.',
          'Upstream\u2013downstream linkages create both shared interests and governance conflicts. Hydropower, water extraction, and land-use changes in mountain areas have direct consequences for hundreds of millions of downstream users, yet transboundary governance mechanisms remain fragmented and often inadequate.'] }],
      byCountry: [
        ['c-india', 'Agrarian decline, outmigration, hydropower development, indigenous livelihood pressures, fisheries decline, and growing disaster vulnerability affect Himalayan states. The Forest Rights Act is a major policy that recognizes the rights of forest-dwelling Scheduled Tribes and Other Traditional Forest Dwellers over forest land and resources.'],
        ['c-afghanistan', 'Severe food insecurity, pastoral livelihood disruption, deforestation, climate vulnerability, and conflict-linked mining dependence are undermining rural livelihoods.'],
        ['c-pakistan', 'Glacier-dependent agriculture, pastoralism, labor migration, hydropower expansion, and increasing flood and disaster risks are major livelihood challenges. The Indus Waters Treaty affects agriculture.'],
        ['c-nepal', 'Climate impacts, agricultural abandonment, labor migration, hydropower expansion, tourism dependence, and disaster exposure are reshaping mountain livelihoods. The Community Forestry Programme empowers local communities to manage and protect nearby forests. Launched in response to severe deforestation in the 1970s, it grants legal rights to Community Forest User Groups (CFUGs) to utilize forest resources, double national forest cover, and alleviate poverty.'],
        ['c-bhutan', 'Livelihoods are increasingly shaped by hydropower, tourism, forest governance, climate risks, and changing pastoral systems despite strong conservation outcomes.'],
        ['c-china', 'Glacier retreat, pastoral sedentarization, large-scale hydropower and mining development, and erosion of indigenous livelihoods are the dominant issues. The Payment for Ecosystem Services (PES) scheme financially compensates upstream landowners for protecting crucial natural assets like watersheds and forests.'],
        ['c-bangladesh', 'Livelihoods are heavily affected by upstream water management, declining fisheries, flood risks, climate impacts, and downstream consequences of Himalayan development.'],
        ['c-myanmar', 'Forest loss, indigenous livelihood erosion, resource extraction pressures, and river-system changes are the most significant livelihood concerns.']],
      driversList: true,
      drivers: [
        'Climate change is altering glaciers, water systems, agricultural productivity, rangelands, forests, and disaster patterns, creating cascading impacts across nearly all livelihood sectors.',
        'Traditional livelihoods are becoming less viable due to rising costs, market integration, resource commercialization, and unequal access to emerging opportunities in tourism, hydropower, and mining.',
        'Large-scale migration, aging rural populations, labor shortages, and rapid urbanization are weakening traditional livelihood systems while increasing dependence on remittances and external economies.',
        'Weak recognition of indigenous and community rights, fragmented natural resource governance, inadequate climate adaptation and disaster preparedness, and limited local participation are reducing communities\u2019 ability to respond to change.'],
      strip: 'linear-gradient(90deg,#5F7B4D,#74814F 50%,#D8B287)',
      countries: ['c-india', 'c-afghanistan', 'c-pakistan', 'c-nepal', 'c-bhutan', 'c-china', 'c-bangladesh'], belt: 'lesser' },
    { id: 'legibility', kicker: 'WHAT THE PAPERWORK CAN\u2019T READ', title: 'Indigenous Knowledge',
      dek: 'Centuries of mountain know-how keeps working \u2014 and keeps vanishing, because no form can read it.',
      story: [
        'Mountain communities have spent centuries learning to build, farm and manage water on steep, shaky, freezing land \u2014 and it works: their stone-and-timber houses survive earthquakes that flatten modern concrete ones.',
        'But none of it fits the forms. So when money arrives to help, it bulldozes what was working and replaces it with designs made for flat cities. We\u2019re not losing this knowledge because it\u2019s old; we\u2019re losing it because the paperwork can\u2019t read it. The work is to translate it, so it counts.'],
      driversTitle: 'CAN\u2019T SEE IT',
      drivers: ['building codes', 'bank loans', 'insurance', 'government programs'],
      figures: [['79%', 'of India\u2019s hydropower potential sits in the Himalaya \u2014 only ~12.3% is tapped'],
                ['\u20b940 B', 'property losses in the 2013 Uttarakhand flood \u2014 more than all hydropower investment the state attracted'],
                ['20\u201370%', 'of CDM carbon offsets estimated non-additional; large hydro is business-as-usual']],
      strip: 'linear-gradient(90deg,#8C95A8,#B08D6A 45%,#74814F)',
      countries: ['c-india', 'c-nepal'], belt: 'lesser' },
  ];

  /* ---- the polycrisis: a synthesis view (its own top-level tab) ---- */
  const polycrisis = {
    kicker: 'TRANSBOUNDARY · THE HKH BELT', title: 'The Polycrisis Effect',
    story: [
      'One common transboundary link across the Himalayan belt countries explored here — India, Pakistan, Nepal, Bhutan, Bangladesh, Afghanistan — is the interlocking hydro-geopolitical network of major river basins, specifically the Ganges-Brahmaputra-Meghna (GBM) and Indus river systems.',
      'This shared hydrology dictates regional dependencies, livelihood structures, and transboundary challenges.'],
    sections: [
      { title: 'How these elements link together', items: [
        ['Water (Shared Basins)', 'More than a billion people across these nations rely directly on glacial melt and river flows that originate in the Hindu Kush Himalayan (HKH) region. For instance, Afghanistan and Pakistan share the Kabul River, while India, Nepal, Bhutan, and Bangladesh are bound by the GBM system.'],
        ['Livelihood Governance Structure', 'Governance in this belt is predominantly top-down and technocratic. Upstream nations (e.g., Afghanistan, Nepal, Bhutan) seek to utilize these transboundary waters for hydropower and economic sovereignty. However, downstream nations (e.g., Pakistan, Bangladesh) depend heavily on these same rivers for agrarian livelihoods, making water an intensely political and contested resource.'],
        ['Waste & Tourism Issues', 'The recent boom in unregulated mountain tourism has compounded regional vulnerabilities. Unchecked tourist influxes generate massive amounts of solid and liquid waste directly at the headwaters of these river basins. This contaminates the shared water supply, degrades local ecosystems, and threatens the fragile agrarian and tourism-based livelihoods downstream.']] },
      { title: 'Deep dives', items: [
        ['The GBM River Basin', 'Shared by Nepal, Bhutan, India, and Bangladesh, this basin serves as a primary case study for upstream-downstream interdependency. Research from the International Centre for Integrated Mountain Development (ICIMOD) emphasizes that a failure to holistically govern these shared waters severely impacts regional food security and economic growth.'],
        ['The Kabul River', 'The basin shared by Afghanistan and Pakistan highlights the consequences of disjointed governance. The lack of a formal water-sharing treaty between these countries causes tension, especially as climate change accelerates glacial melt and shifts water availability.'],
        ['Tourism Waste', 'Organizations like the World Wildlife Fund (WWF) Living Himalayas Initiative actively document how plastics and waste from high-altitude tourism contaminate the headwaters of the Indus, Ganges, and Brahmaputra, directly compromising the water quality for vulnerable lower-basin populations.']] }],
    strip: 'linear-gradient(90deg,#4F9A6B,#C9A24B 50%,#4F9AB0)',
    countries: ['c-india', 'c-pakistan', 'c-nepal', 'c-bhutan', 'c-bangladesh', 'c-afghanistan'], belt: 'greater',
  };

  return { belts, faults, plates, countries, issues, polycrisis };
})();
