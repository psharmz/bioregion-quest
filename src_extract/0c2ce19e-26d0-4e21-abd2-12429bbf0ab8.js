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
      tags: ['water', 'waste'],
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
      tags: ['livelihoods', 'waste'],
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
      tags: ['water', 'waste'],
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
    { id: 'water', title: 'Water Crisis', waterPanel: true,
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
    { id: 'waste', title: 'Waste & Tourism',
      wastePanel: true, panelTitle: 'Himalayan Plastic & Waste',
      brief: [
        { h: 'A shared, transboundary crisis', p: [
          'The Himalayan region faces a shared transboundary plastic pollution crisis. Despite differing levels of development and governance, every country is seeing more plastic leak into fragile mountain ecosystems \u2014 driven by tourism, urbanisation, changing consumption and inadequate waste management.',
          'Plastic now turns up in glaciers, alpine lakes, forests and river systems, with microplastics detected in snow, ice and freshwater. The impacts run past biodiversity loss into water security, public health and climate resilience.',
          'Because the Himalaya feed many of Asia\u2019s largest rivers \u2014 the Indus, Ganges and Brahmaputra \u2014 plastic generated upstream is carried across national borders. That makes it a regional problem, not any one country\u2019s, and points to cross-border collaboration, mountain-specific waste systems, stronger producer responsibility and high-altitude circular-economy solutions.',
          'Framing note: Bangladesh is not geographically part of the range, but is a critical downstream stakeholder, receiving much of the plastic carried by Himalayan rivers. Afghanistan and Myanmar fall within the broader Hindu Kush Himalayan (HKH) region \u2014 the eight-country framework used by bodies such as ICIMOD.'] },
        { h: 'Special note \u00b7 the Eastern Himalayas', p: [
          'The Eastern Himalayas \u2014 Northeast India, Bhutan and parts of eastern Nepal and the Tibetan Plateau \u2014 are one of the world\u2019s richest biodiversity hotspots, and are fast emerging as a major plastic-waste concern.',
          'They are especially vulnerable: globally important forests, wetlands and river systems support many endemic and endangered species; heavy monsoons and steep terrain flush mismanaged plastic from roads and settlements into rivers; remote communities lack segregation, collection and recycling; and fast-growing eco- and religious tourism has outpaced waste capacity. Rivers here ultimately drain into the Brahmaputra, carrying plastics across India, Bhutan and Bangladesh.',
          'Research has confirmed microplastics in freshwater systems such as Loktak Lake, while community observations across Arunachal Pradesh report plastic piling up along mountain streams, forests and roadside settlements. Layered onto climate change, habitat fragmentation and infrastructure, plastic pollution threatens ecosystem resilience across one of the planet\u2019s most climate-sensitive mountain landscapes.'] }],
      byCountry: [
        ['c-afghanistan', 'Plastic waste management remains underdeveloped after decades of conflict, with weak municipal infrastructure and limited environmental governance. Open dumping and burning are common, and waste enters river systems rising in the Hindu Kush \u2014 an extension of the greater Himalaya.'],
        ['c-bhutan', 'Despite banning plastic carry bags and several single-use plastics as early as 1999, plastic still makes up a significant share of municipal waste. Growing reliance on packaged consumer goods in rural and high-altitude communities has outpaced waste-management systems.'],
        ['c-china', 'The Tibetan Plateau \u2014 the \u201cThird Pole\u201d \u2014 faces rising plastic pollution from expanding tourism, infrastructure and consumption. Microplastics have been detected in glaciers, lakes and snow, threatening one of Asia\u2019s most important freshwater reserves.'],
        ['c-india', 'From Jammu & Kashmir to Arunachal Pradesh, the Indian Himalayan Region generates over 5 million tonnes of solid waste a year, with tourism, pilgrimage and urbanisation driving plastic up fast. More than 70% is non-recyclable multilayer packaging; difficult terrain and weak recycling leave widespread dumping and open burning, with microplastics now found in rivers, glaciers and wildlife.'],
        ['c-nepal', 'Mountaineering and trekking have created severe waste hotspots around Everest, Annapurna and other corridors. Packaging, tents, oxygen cylinders and climbing gear accumulate on glaciers and high trails where retrieval systems fall short.'],
        ['c-pakistan', 'Gilgit-Baltistan and other Himalayan mountain regions face mounting waste from tourism, urbanisation and weak municipal services. Flash floods and monsoon events wash plastic into rivers, threatening freshwater ecosystems and biodiversity.'],
        ['c-bangladesh', 'Not part of the range, but downstream of it: plastic from upstream Himalayan countries collects in the Ganges-Brahmaputra-Meghna basin \u2014 fuelling river pollution, flooding, wetland degradation and marine leakage into the Bay of Bengal.']],
      driversList: true,
      drivers: [
        'Rapid growth in tourism, pilgrimage and mountaineering, alongside rising incomes and changing consumer behaviour.',
        'Increasing consumption of packaged food and single-use plastics.',
        'Difficult terrain and dispersed settlements limiting waste collection and recycling.',
        'Dominance of non-recyclable multilayer plastic packaging.',
        'Weak enforcement of plastic regulations and Extended Producer Responsibility (EPR), with limited producer accountability.',
        'Climate-induced floods, landslides and glacier melt transporting plastic across river basins.',
        'Insufficient circular-economy infrastructure tailored to high-altitude environments.'],
      strip: 'linear-gradient(90deg,#8E939E,#C0A98E 50%,#6F9AA8)',
      countries: ['c-india', 'c-pakistan', 'c-nepal', 'c-china', 'c-bhutan', 'c-bangladesh', 'c-afghanistan'], belt: 'greater' },
    { id: 'livelihoods', title: 'Livelihoods',
      livelihoodsPanel: true, panelTitle: 'Himalayan Livelihoods',
      photos: [
        { res: 'photo-l-farming',
          cap: 'Planting a hill terrace by hand',
          alt: 'Farmers plant seedlings by hand in a green upland field, with more workers and hills behind.' },
        { res: 'photo-l-development',
          cap: 'A Himalayan hydropower project under construction',
          alt: 'A large dam construction site carved into a steep river gorge, with a “Himalayan Hydropower — Caution” sign.' }],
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
    { id: 'legibility', caseStudy: true, title: 'Governance structure: a case study',
      panelTitle: 'Governance structure: a case study',
      report: [
        { k: 'p', t: 'The Eastern Himalaya is simultaneously one of Earth\u2019s richest biological systems and one of its poorest human ones. The same relief that makes it biologically abundant concentrates poverty in its valleys, so conservation and livelihoods cannot be solved separately. This report argues that the central failure across both is a legibility failure: real, functioning value \u2014 ecological and vernacular \u2014 is produced every year and then destroyed because official systems cannot read it.' },
        { k: 'p', t: 'Two frameworks address the two halves of this failure. ICIMOD\u2019s framework makes the invisible value of ecosystem services legible in economic terms and routes compensation upstream. The BALMOI framework keeps the invisible practice \u2014 stone-and-timber building, water management, terracing \u2014 alive and legible to codes, loans and insurance. Read together, they cover both what gets lost and why.' },
        { k: 'p', t: 'Mapped onto the conventional design process (Strategy \u2192 Design \u2192 Development & Production), the regenerative approach does not slot in neatly; it bends the pipeline. The conventional model is linear, proof-first, and ends in documentation; BALMOI explicitly refuses all three. The report uses that tension as its organising spine.' },
        { k: 'figs', t: 'What the evidence shows', items: [
          ['79%', 'of India\u2019s hydropower potential sits in the Indian Himalaya; only ~12.3% is tapped. (Springer / Uttarakhand study)'],
          ['20\u201370%', 'of CDM offset projects are estimated non-additional; large hydro is repeatedly business-as-usual. (Carbon Market Watch)'],
          ['\u20b940 B', 'in property losses from the 2013 Uttarakhand flood \u2014 more than all hydropower investment the state had attracted. (Mongabay / Govt estimate)'],
          ['16.16%', 'national AT&C grid losses in FY25 \u2014 still more than double the 6\u20138% global benchmark. (Ministry of Power)'],
          ['1.9 B', 'people downstream depend on HKH water \u2014 a quarter of humanity \u2014 served by ~240 million in the mountains. (ICIMOD)']] },
        { k: 'h', t: 'The problem: a legibility failure, not a knowledge failure' },
        { k: 'p', t: 'The conventional development story treats mountain knowledge as backward and mountain poverty as a gap to be filled with imported solutions. The evidence points the other way.' },
        { k: 'sub', t: 'The setting' },
        { k: 'p', t: 'The Hindu Kush Himalaya is the \u201cThird Pole\u201d \u2014 the largest store of snow, ice and permafrost outside the polar regions and the source of ten major Asian rivers. ICIMOD documents that it is indispensable to roughly 1.9 billion people, about a quarter of the world\u2019s population, living downstream, while around 240 million live in the mountains themselves. In the HKH, 60\u201385% of people are directly dependent on ecosystem services for subsistence (ICIMOD).' },
        { k: 'p', t: 'Yet the region is marked by what ICIMOD calls mountain specificities: inaccessibility, fragility, marginality, and physical and economic vulnerability. Critical conservation areas are remote and poorly accessible, and the communities there have limited livelihood options and receive little benefit from development activity (ICIMOD).' },
        { k: 'sub', t: 'The shared diagnosis' },
        { k: 'p', t: 'Both frameworks describe the same leak from two angles:' },
        { k: 'point', lead: 'ICIMOD', t: 'ecosystem services are \u201cnot fully captured in markets or adequately valued in monetary terms, so they are taken for granted and do not receive due importance in policy decisions.\u201d Real value \u2014 water regulation, nutrient cycling, flood control, biodiversity \u2014 is produced annually and degraded because nothing in the ledger defends it.' },
        { k: 'point', lead: 'BALMOI', t: 'working knowledge is destroyed because the paperwork cannot be read. Building codes, loan forms and insurance products have no field for a stone-and-timber house that outperforms concrete in a quake, so finance defaults to the form it can read.' },
        { k: 'note', t: 'Same structural failure: functioning value flowing out unpriced and unread.' },
        { k: 'h', t: 'The two frameworks and how they fit' },
        { k: 'sub', t: 'ICIMOD \u2014 making value legible' },
        { k: 'p', t: 'ICIMOD\u2019s 2011 framework (Rasul, Chettri & Sharma) is a method for the economic valuation of mountain ecosystem services. Its core machinery:' },
        { k: 'point', lead: 'Total Economic Value (TEV)', t: 'splits value into use values (direct: food, fuelwood, medicine; indirect: flood control, nutrient cycling, climate regulation; option: future use) and non-use values (existence and bequest). The categories being destroyed in the field are mostly the invisible ones \u2014 indirect and non-use \u2014 which carry no market price.' },
        { k: 'point', lead: 'Valuation methods', t: 'revealed preference (replacement cost, productivity change, travel cost, hedonic pricing) and stated preference (contingent valuation / willingness-to-pay). One method matters most for regenerative work \u2014 group / discourse-based valuation, a non-monetised participatory method used \u201cwhere other economic tools cannot be applied.\u201d' },
        { k: 'point', lead: 'PES (Payments for Ecosystem Services)', t: 'the headline mechanism \u2014 \u201cthose who benefit from ecosystem services should pay for them, and those who contribute to generating services should be compensated.\u201d It internalises what would otherwise be an externality.' },
        { k: 'point', lead: 'Stocks / flows / organisation', t: 'ICIMOD characterises an ecosystem by stocks (structural components / assets), flows (environmental functions / services), and the organisation of these (diversity / attributes).' }],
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
