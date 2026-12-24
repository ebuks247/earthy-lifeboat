// Sample data for the prototype. Every lot, seller, bidder and price here is made up.
const H = 3600e3;

// What each commodity is measured in, and how it is described on a listing.
const GOODS = {
  // Ten major Nigerian crops. pos: the part of the photo to keep in view when it is cropped.
  cocoa:       { market: 'agro', name: 'Cocoa beans', unit: 'tonne', pos: '46% 55%' },
  cashew:      { market: 'agro', name: 'Raw cashew nut', unit: 'tonne' },
  sesame:      { market: 'agro', name: 'Sesame seed', unit: 'tonne', pos: '60% 55%' },
  soybean:     { market: 'agro', name: 'Soybeans', unit: 'tonne', pos: '50% 60%' },
  ginger:      { market: 'agro', name: 'Dried split ginger', unit: 'tonne' },
  hibiscus:    { market: 'agro', name: 'Hibiscus (zobo)', unit: 'tonne', pos: '50% 65%' },
  groundnut:   { market: 'agro', name: 'Groundnuts', unit: 'tonne', pos: '50% 70%' },
  cowpea:      { market: 'agro', name: 'Beans (cowpea)', unit: 'tonne', pos: '60% 90%' },
  maize:       { market: 'agro', name: 'Maize', unit: 'tonne', pos: '40% 90%' },
  sorghum:     { market: 'agro', name: 'Guinea corn (sorghum)', unit: 'tonne', pos: '50% 65%' },
  // Raw stones and ore, as they come out of the ground.
  lepidolite:  { market: 'minerals', name: 'Raw lithium ore', unit: 'tonne' },
  galena:      { market: 'minerals', name: 'Raw lead ore', unit: 'tonne', pos: '45% 40%' },
  cassiterite: { market: 'minerals', name: 'Raw tin ore', unit: 'tonne' },
  barite:      { market: 'minerals', name: 'Raw barite', unit: 'tonne', pos: '55% 50%' },
  sapphire:    { market: 'minerals', name: 'Raw sapphire', unit: 'gram', gem: true },
  tourmaline:  { market: 'minerals', name: 'Raw tourmaline', unit: 'gram', gem: true, pos: '50% 58%' },
  aquamarine:  { market: 'minerals', name: 'Raw aquamarine', unit: 'gram', gem: true },
  topaz:       { market: 'minerals', name: 'Raw topaz', unit: 'gram', gem: true },
};

// Photographers to credit. Every photo is from Wikimedia Commons and has been cropped.
const CREDITS = [
  ['Cocoa beans', 'Cocoa beans in a sack.jpg', "Ei'eke", 'CC BY-SA 4.0', 'Nigeria'],
  ['Cashew', 'Cashew Fruit and Nuts.jpg', 'Charipearl', 'CC BY-SA 4.0', 'Nigeria'],
  ['Sesame', 'Nigerian Sesame seeds the superfood rich in livegiving nutrients.jpg', 'Zend2020', 'CC BY-SA 4.0', 'Nigeria'],
  ['Soybeans', 'A bag full of Soybean.jpg', 'Dammy Kaka', 'CC BY-SA 4.0', 'Nigeria'],
  ['Ginger', 'Dried ginger rhizome.jpg', 'Friday musa', 'CC BY-SA 4.0', 'Nigeria'],
  ['Hibiscus', 'Zobo Leaves (Hibiscus Sabdariffa).jpg', 'Blossom Ozurumba', 'CC BY-SA 4.0', 'Garki Market, Abuja'],
  ['Groundnuts', 'Groundnut at monday market 01.jpg', 'Dorcas Atule', 'CC BY-SA 4.0', 'Monday Market, Kaduna'],
  ['Beans', 'Cowpea on sale at the Monday Market in Kakuri, Kaduna 01.jpg', 'Kambai Akau', 'CC BY-SA 4.0', 'Monday Market, Kaduna'],
  ['Maize', 'Corn grains on sale at the Monday Market in Kakuri, Kaduna 01.jpg', 'Kambai Akau', 'CC BY-SA 4.0', 'Monday Market, Kaduna'],
  ['Guinea corn', 'Guinea corn at monday market kaduna state 03.jpg', 'Dorcas Atule', 'CC BY-SA 4.0', 'Monday Market, Kaduna'],
  ['Farmers', 'Farmers in Tula.jpg', 'BarryTheOctopus', 'CC BY-SA 4.0', 'Tula, Gombe State'],
  ['Market bowls', 'Soybeans, different types of beans market.jpg', 'Bembety', 'CC BY-SA 4.0', 'Nigeria'],
  ['Tourmaline', 'Elbaite-120160.jpg', 'Robert M. Lavinsky', 'CC BY-SA 3.0', 'Jos Plateau'],
  ['Aquamarine', 'Beryl-60671.jpg', 'Robert M. Lavinsky', 'CC BY-SA 3.0', 'Jos Plateau'],
  ['Topaz', 'Topaz-120537.jpg', 'Robert M. Lavinsky', 'CC BY-SA 3.0', 'Jos Plateau'],
  ['Sapphire', 'Yogo sapphire rough, Montana, USA.jpg', 'Adam Kelliher / Rubble Rock and Gem', 'CC BY-SA 4.0', 'United States'],
  ['Lithium ore', 'Lepidolite (GeoDIL number - 842).jpg', 'Shannon Heinle', 'CC0', 'Brazil'],
  ['Tin ore', 'Cassiterite-139958.jpg', 'Robert M. Lavinsky', 'CC BY-SA 3.0', 'Namibia'],
  ['Lead ore', 'Galena-Quartz-Siderite-tuc1028d.jpg', 'Robert M. Lavinsky', 'CC BY-SA 3.0', 'Germany'],
  ['Barite', 'Barite (GeoDIL number - 575).jpg', 'Darla Sondrol', 'CC0', 'Not stated'],
];

// State capitals (latitude, longitude), used to draw routes and estimate distance.
const PLACES = { Abia: [5.53, 7.49], Adamawa: [9.21, 12.48], 'Akwa Ibom': [5.04, 7.91], Anambra: [6.21, 7.07], Bauchi: [10.31, 9.84], Bayelsa: [4.92, 6.26], Benue: [7.73, 8.54], Borno: [11.83, 13.15], 'Cross River': [4.96, 8.32], Delta: [6.2, 6.73], Ebonyi: [6.32, 8.11], Edo: [6.34, 5.62], Ekiti: [7.62, 5.22], Enugu: [6.45, 7.5], 'FCT Abuja': [9.06, 7.49], Gombe: [10.29, 11.17], Imo: [5.48, 7.03], Jigawa: [11.76, 9.34], Kaduna: [10.52, 7.44], Kano: [12, 8.52], Katsina: [12.99, 7.6], Kebbi: [12.45, 4.2], Kogi: [7.8, 6.74], Kwara: [8.5, 4.55], Lagos: [6.52, 3.38], Nasarawa: [8.49, 8.52], Niger: [9.61, 6.56], Ogun: [7.15, 3.35], Ondo: [7.25, 5.19], Osun: [7.77, 4.56], Oyo: [7.38, 3.9], Plateau: [9.9, 8.86], Rivers: [4.82, 7.03], Sokoto: [13.06, 5.24], Taraba: [8.89, 11.36], Yobe: [11.75, 11.96], Zamfara: [12.17, 6.66] };

const PAPERS = {
  agro: ['Quality test report', 'Warehouse or weighbridge note', 'Seller ID and CAC number'],
  ore: ['Laboratory assay', 'Proof of source', 'Mineral trading licence'],
  gem: ['Gem test report', 'Proof of source', 'Mineral trading licence'],
};
const papersFor = kind => GOODS[kind].live ? PAPERS.live : GOODS[kind].gem ? PAPERS.gem : PAPERS[GOODS[kind].market === 'agro' ? 'agro' : 'ore'];

const STATES = ['Abia', 'Adamawa', 'Akwa Ibom', 'Anambra', 'Bauchi', 'Bayelsa', 'Benue', 'Borno', 'Cross River', 'Delta', 'Ebonyi', 'Edo', 'Ekiti', 'Enugu', 'FCT Abuja', 'Gombe', 'Imo', 'Jigawa', 'Kaduna', 'Kano', 'Katsina', 'Kebbi', 'Kogi', 'Kwara', 'Lagos', 'Nasarawa', 'Niger', 'Ogun', 'Ondo', 'Osun', 'Oyo', 'Plateau', 'Rivers', 'Sokoto', 'Taraba', 'Yobe', 'Zamfara'];

function sampleLots() {
  const now = Date.now();
  // id, kind, qty, state, seller, start, reserve, hours left, specs, bids as [bidder, price, hours ago]
  const L = (id, kind, qty, state, seller, start, reserve, left, specs, bids, extra) => ({
    id, kind, qty, state, seller, start, reserve, ends: now + left * H, specs, status: 'live', sample: true,
    bids: bids.map(([who, amt, ago]) => ({ who, amt, at: now - ago * H })), ...extra,
  });
  return [
    L(1042, 'sesame', 30, 'Jigawa', 'Hadejia Valley Growers', 1450000, 1600000, 2.4, { Purity: '99.1%', Moisture: '5.8%', 'Oil content': '52%', Packing: '50 kg PP bags', Harvest: '2026' },
      [['Bidder 27', 1450000, 30], ['Bidder 08', 1520000, 22], ['Bidder 27', 1585000, 9], ['Bidder 41', 1630000, 3]]),
    L(1043, 'cashew', 60, 'Kogi', 'Okene Cashew Union', 1300000, 1450000, 20, { 'Nut count': '178 per kg', 'Out-turn': '48 lbs', Moisture: '8.2%', Packing: '80 kg jute bags', Harvest: '2026' },
      [['Bidder 12', 1300000, 40], ['Bidder 33', 1390000, 18]]),
    L(1044, 'sapphire', 420, 'Taraba', 'Mambilla Stones', 38000, 46000, 5.2, { Form: 'Raw, uncut', Pieces: '310', Size: '4 to 12 mm', Colour: 'Blue to grey-blue', Treatment: 'None', Origin: 'Mambilla Plateau' },
      [['Bidder 51', 38000, 28], ['Bidder 19', 41500, 11], ['Bidder 51', 43000, 2]]),
    L(1045, 'lepidolite', 120, 'Nasarawa', 'Keffi Rock Supply', 380000, 420000, 31, { 'Li2O': '3.1%', Size: '50 to 150 mm', Moisture: '1.2%', Packing: '1 tonne bulk bags', Origin: 'Nasarawa' },
      [['Bidder 36', 380000, 26], ['Bidder 22', 405000, 12], ['Bidder 36', 428000, 5]]),
    L(1046, 'soybean', 45, 'Benue', 'Gboko Farm Store', 690000, 740000, 1.1, { Protein: '38%', Moisture: '11%', 'Foreign matter': '1%', Packing: '100 kg bags', Harvest: '2026' },
      [['Bidder 14', 690000, 33], ['Bidder 60', 725000, 16], ['Bidder 14', 752000, 4]]),
    L(1047, 'galena', 75, 'Ebonyi', 'Abakaliki Ore Traders', 560000, 600000, 11, { Lead: '62%', Silver: '180 g/t', Size: '0 to 50 mm', Packing: 'Bulk', Origin: 'Ebonyi' },
      [['Bidder 45', 560000, 15], ['Bidder 03', 585000, 6]]),
    L(1048, 'sorghum', 50, 'Kano', 'Dawanau Grain Partners', 420000, 455000, 44, { Moisture: '12%', 'Foreign matter': '1.5%', Colour: 'Red', Packing: '100 kg bags', Harvest: '2026' },
      [['Bidder 09', 420000, 8]]),
    L(1059, 'cocoa', 40, 'Ondo', 'Idanre Cocoa Growers', 5200000, 5600000, 3.6, { Moisture: '7.2%', 'Bean count': '98 per 100 g', Mould: '2%', Packing: '62.5 kg jute bags', Harvest: 'Main crop 2026' },
      [['Bidder 12', 5200000, 26], ['Bidder 44', 5450000, 13], ['Bidder 12', 5640000, 2]]),
    L(1040, 'hibiscus', 28, 'Jigawa', 'Gumel Zobo Traders', 1150000, 1250000, 13, { Colour: 'Deep red', Moisture: '10%', Form: 'Whole dried calyx', Packing: '25 kg bales', Harvest: '2026' },
      [['Bidder 33', 1150000, 17], ['Bidder 58', 1210000, 5]]),
    L(1041, 'topaz', 900, 'Plateau', 'Plateau Gem Diggers', 2600, 3200, 48, { Form: 'Raw crystals', Pieces: '140', Size: '10 to 30 mm', Colour: 'Pale straw', Treatment: 'None', Origin: 'Jos Plateau' },
      [['Bidder 72', 2600, 9]]),
    L(1049, 'tourmaline', 650, 'Plateau', 'Jos Rough Stones', 14000, 17000, 26, { Form: 'Raw crystals', Pieces: '88', Size: '10 to 25 mm', Colour: 'Pink and green', Treatment: 'None', Origin: 'Jos Plateau' },
      [['Bidder 19', 14000, 20], ['Bidder 72', 15600, 7]]),
    L(1050, 'groundnut', 25, 'Kano', 'Bichi Women Processors', 1150000, 1220000, 7.5, { Aflatoxin: 'Below 4 ppb', Moisture: '6.5%', Count: '50/60', Packing: '50 kg bags', Harvest: '2026' },
      [['Bidder 31', 1150000, 24], ['Bidder 08', 1195000, 10], ['Bidder 31', 1240000, 1]]),
    L(1051, 'ginger', 32, 'Kaduna', 'Kafanchan Ginger Union', 2400000, 2600000, 16, { Form: 'Dried, split', Moisture: '9%', 'Oil content': '2%', Packing: '40 kg bags', Harvest: '2026' },
      [['Bidder 27', 2400000, 13], ['Bidder 55', 2520000, 4]]),
    L(1052, 'cassiterite', 18, 'Plateau', 'Jos Tin Buyers', 9800000, 10500000, 38, { Tin: '68%', Size: 'Concentrate', Moisture: '0.8%', Packing: '50 kg drums', Origin: 'Plateau' },
      [['Bidder 03', 9800000, 19], ['Bidder 48', 10200000, 6]]),
    L(1053, 'maize', 90, 'Kaduna', 'Giwa Farmers Group', 360000, 385000, 52, { Moisture: '12.5%', Broken: '2%', Colour: 'White', Packing: '100 kg bags', Harvest: '2026' }, []),
    L(1054, 'aquamarine', 780, 'Plateau', 'Plateau Gem Diggers', 9000, 11000, 60, { Form: 'Raw crystals', Pieces: '64', Size: '10 to 35 mm', Colour: 'Sea blue', Treatment: 'None', Origin: 'Jos Plateau' },
      [['Bidder 72', 9000, 5]]),
    L(1055, 'cowpea', 20, 'Borno', 'Biu Seed Cooperative', 1050000, 1120000, 29, { Moisture: '10%', Purity: '98.5%', Damaged: '1%', Packing: '100 kg bags', Harvest: '2026' },
      [['Bidder 14', 1050000, 12], ['Bidder 60', 1090000, 3]]),
    L(1056, 'barite', 200, 'Cross River', 'Obubra Minerals', 145000, 158000, 70, { 'Specific gravity': '4.2', Size: '0 to 100 mm', Moisture: '1%', Packing: 'Bulk', Origin: 'Cross River' },
      [['Bidder 45', 145000, 9]]),

    // Lots further along, so the seller and team screens have something to show.
    L(1036, 'soybean', 40, 'Kaduna', 'Zaria Road Farms', 680000, 720000, -30, { Protein: '37%', Moisture: '11%', 'Foreign matter': '1%', Packing: '100 kg bags', Harvest: '2026' },
      [['Bidder 14', 680000, 70], ['Bidder 22', 735000, 40], ['Bidder 09', 748000, 31]], { status: 'paid', mineAsSeller: true, rate: 3 }),
    L(1031, 'sesame', 20, 'Kaduna', 'Zaria Road Farms', 1400000, 1500000, -190, { Purity: '98.7%', Moisture: '6%', 'Oil content': '51%', Packing: '50 kg PP bags', Harvest: '2026' },
      [['Bidder 41', 1400000, 230], ['Bidder 08', 1560000, 191]], { status: 'settled', mineAsSeller: true, rate: 3 }),
    L(1029, 'galena', 50, 'Zamfara', 'Gusau Ore Depot', 540000, 570000, -240, { Lead: '60%', Silver: '150 g/t', Size: '0 to 50 mm', Packing: 'Bulk', Origin: 'Zamfara' },
      [['Bidder 45', 540000, 280], ['Bidder 03', 592000, 241]], { status: 'settled', rate: 3 }),
    L(1057, 'sorghum', 35, 'Kaduna', 'Zaria Road Farms', 410000, 440000, 72, { Moisture: '12%', 'Foreign matter': '1.4%', Colour: 'Red', Packing: '100 kg bags', Harvest: '2026' },
      [], { status: 'review', mineAsSeller: true, hours: 72, papers: ['Quality test report', 'Warehouse or weighbridge note', 'Seller ID and CAC number'] }),
    L(1058, 'lepidolite', 60, 'Kwara', 'Ilorin Stone Yard', 370000, 400000, 72, { 'Li2O': '2.4%', Size: '50 to 100 mm', Packing: '1 tonne bulk bags', Origin: 'Kwara' },
      [], { status: 'review', hours: 72, papers: ['Laboratory assay'] }),
  ];
}

// Outline of Nigeria from Natural Earth (public domain). x = (longitude - 2.5) * 50, y = (14.1 - latitude) * 51.
const NIGERIA = 'M555.3 20.2L563.2 31.1L571.7 42.9L578.2 52.1L583.0 75.9L583.6 80.4L583.9 82.4L584.3 84.3L584.8 87.5L588.6 89.0L595.8 89.6L601.0 91.9L604.1 95.8L604.3 96.4L605.9 99.4L606.4 101.5L605.9 107.8L604.8 115.8L603.0 120.9L604.1 127.9L603.7 130.9L603.0 133.0L599.8 135.3L595.5 137.7L585.2 144.4L582.1 145.4L577.8 145.6L574.0 147.3L569.5 150.9L560.0 164.6L551.7 178.2L548.8 189.5L545.8 200.3L538.6 207.2L537.5 211.1L537.1 213.3L537.0 218.6L536.1 227.2L535.0 231.3L533.7 232.6L526.0 235.2L521.5 238.3L518.8 244.6L517.9 251.4L516.3 259.1L515.4 265.9L514.1 269.4L511.6 273.1L507.6 277.0L504.2 279.3L495.2 280.7L490.5 289.7L486.7 296.7L486.6 299.5L482.8 314.0L476.3 325.0L475.8 328.9L475.8 332.0L467.7 341.6L465.5 344.5L463.3 348.2L465.5 351.8L467.7 355.1L468.0 356.2L464.4 359.3L457.9 364.6L454.0 367.8L453.1 369.5L452.5 377.5L451.5 379.7L448.9 382.6L445.2 385.9L441.2 388.4L436.9 390.2L432.7 390.8L430.4 389.7L429.0 387.3L426.6 377.5L425.4 375.4L422.7 373.5L417.3 368.1L411.9 362.7L405.4 358.9L403.9 359.2L402.9 360.2L400.9 365.6L399.1 367.7L395.7 368.4L389.7 368.4L385.2 367.7L384.3 366.5L383.4 364.2L382.2 362.3L376.9 366.1L368.7 372.1L366.0 373.2L364.0 374.3L361.3 380.0L358.0 386.0L353.7 389.1L349.6 391.7L347.1 394.1L343.6 396.8L337.0 403.6L328.0 412.6L324.9 417.3L321.7 424.2L319.9 431.9L317.9 440.4L315.0 454.0L310.7 461.7L307.1 467.8L304.2 472.6L302.8 476.6L302.2 476.5L300.8 478.2L296.7 477.0L294.7 473.6L292.2 473.0L287.7 468.0L286.8 468.8L291.4 481.6L289.6 486.7L276.5 486.7L265.0 488.4L257.2 488.3L253.3 486.5L251.5 481.7L250.9 482.1L250.4 484.8L248.1 486.7L239.2 487.2L235.3 483.9L232.2 480.2L228.8 478.6L229.3 480.1L233.3 483.7L232.8 488.9L225.7 494.8L221.2 495.2L218.4 492.6L216.9 488.4L216.2 482.2L214.4 478.2L213.3 478.2L214.2 481.9L214.6 484.9L214.6 491.2L218.0 496.0L212.8 497.6L210.8 497.6L206.7 497.7L205.9 496.0L205.0 491.9L204.0 490.8L202.7 497.7L200.0 498.2L198.2 498.1L189.9 499.6L188.1 499.3L187.8 498.1L188.8 496.1L188.5 493.0L185.8 495.4L185.2 500.2L183.6 500.9L178.8 500.3L173.5 497.8L170.3 495.3L164.9 491.9L154.5 482.1L152.7 477.7L149.6 472.3L147.4 466.8L144.2 457.5L145.1 456.8L147.6 457.6L148.9 456.3L144.4 455.2L143.5 454.2L143.3 450.9L143.5 446.9L146.9 445.5L150.1 444.8L151.6 442.4L152.5 439.9L144.4 443.6L136.6 439.5L135.0 436.9L135.7 435.0L139.5 434.7L144.7 434.8L147.8 432.9L146.0 432.2L142.6 432.3L141.3 431.1L141.3 428.0L140.2 428.7L138.8 431.4L133.6 433.4L130.7 431.4L130.3 427.0L129.6 425.0L127.1 423.4L118.1 411.8L106.8 402.0L96.5 395.3L81.4 392.1L49.3 392.3L47.5 391.3L49.5 389.8L52.4 388.7L62.7 383.3L60.9 382.6L50.2 386.0L46.5 386.3L41.8 392.9L13.7 394.0L10.3 394.2L10.5 391.3L11.7 382.7L12.6 379.4L13.7 376.8L12.6 373.8L11.5 369.6L11.0 363.1L12.4 361.1L12.8 358.6L12.6 354.8L12.6 342.0L13.3 340.6L14.2 339.5L14.2 337.7L12.6 334.5L11.0 330.7L11.0 325.3L10.5 319.9L9.4 317.6L10.1 308.5L10.6 297.2L10.1 292.1L11.2 288.6L11.7 279.8L11.7 271.2L13.7 257.6L20.0 257.0L27.2 255.8L30.6 250.5L32.4 243.7L31.9 237.1L33.3 234.9L36.2 231.2L41.4 226.1L41.2 220.4L42.7 218.7L45.2 217.3L48.8 216.6L52.9 213.8L55.1 208.8L57.3 201.0L53.8 195.4L53.8 194.2L55.3 191.2L57.3 188.2L59.1 187.3L63.0 188.0L63.6 187.8L64.3 186.9L66.8 178.1L66.4 175.7L62.8 169.9L62.3 165.7L61.8 159.5L60.9 154.0L59.8 152.0L57.8 150.2L56.9 149.1L49.3 137.9L49.5 132.6L52.8 125.9L54.7 122.6L57.6 120.7L58.2 119.2L57.4 117.3L56.0 115.9L55.6 112.9L56.0 110.8L57.1 108.6L56.7 103.9L56.7 96.8L57.3 86.4L57.3 80.1L63.6 75.4L72.4 67.5L76.9 59.5L79.4 53.3L82.5 32.7L84.6 31.5L87.1 30.5L96.1 23.1L103.0 20.3L108.2 18.7L116.1 17.3L121.2 17.9L130.0 18.2L137.2 17.5L143.1 13.4L145.8 12.3L149.6 11.6L166.9 17.1L184.2 22.3L187.4 21.8L189.9 22.5L194.2 25.3L200.7 31.3L204.5 35.2L206.3 37.5L215.3 50.6L218.5 53.9L221.8 55.7L225.2 56.3L227.9 56.1L230.2 54.6L233.7 51.7L238.7 50.4L242.8 50.6L264.4 38.8L266.6 38.8L272.7 39.6L279.7 41.2L297.7 53.1L312.5 60.8L322.9 63.4L335.0 65.2L355.9 65.8L371.5 49.2L377.3 45.6L384.3 42.3L386.5 41.8L398.7 39.3L423.0 37.2L445.5 38.0L450.0 38.8L459.7 40.9L474.5 46.3L481.0 51.5L490.9 52.3L498.1 51.3L500.6 46.2L507.8 39.5L513.0 36.7L518.6 33.2L527.4 28.8L534.6 26.9L541.3 21.8L546.3 20.3L555.3 20.2Z';
