// Sample data for the prototype. Every lot, seller, bidder and price here is made up.
const H = 3600e3;

// What each commodity is measured in, and how it is described on a listing.
const GOODS = {
  sesame:      { market: 'agro', name: 'Sesame seed', unit: 'tonne' },
  soybean:     { market: 'agro', name: 'Soybeans', unit: 'tonne' },
  cowpea:      { market: 'agro', name: 'Brown cowpea', unit: 'tonne' },
  egusi:       { market: 'agro', name: 'Egusi (melon seed)', unit: 'tonne' },
  groundnut:   { market: 'agro', name: 'Groundnut kernels', unit: 'tonne' },
  sorghum:     { market: 'agro', name: 'Red sorghum', unit: 'tonne' },
  maize:       { market: 'agro', name: 'Yellow maize', unit: 'tonne' },
  cashew:      { market: 'agro', name: 'Raw cashew nut', unit: 'tonne' },
  lepidolite:  { market: 'minerals', name: 'Lithium ore (lepidolite)', unit: 'tonne' },
  galena:      { market: 'minerals', name: 'Lead ore (galena)', unit: 'tonne' },
  cassiterite: { market: 'minerals', name: 'Tin ore (cassiterite)', unit: 'tonne' },
  barite:      { market: 'minerals', name: 'Barite', unit: 'tonne' },
  sapphire:    { market: 'minerals', name: 'Blue sapphire', unit: 'carat', gem: true },
  tourmaline:  { market: 'minerals', name: 'Tourmaline', unit: 'carat', gem: true },
  aquamarine:  { market: 'minerals', name: 'Aquamarine', unit: 'carat', gem: true },
};

const PAPERS = {
  agro: ['Quality test report', 'Warehouse or weighbridge note', 'Seller ID and CAC number'],
  ore: ['Laboratory assay', 'Proof of source', 'Mineral trading licence'],
  gem: ['Gem laboratory certificate', 'Proof of source', 'Mineral trading licence'],
};
const papersFor = kind => GOODS[kind].gem ? PAPERS.gem : PAPERS[GOODS[kind].market === 'agro' ? 'agro' : 'ore'];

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
    L(1044, 'sapphire', 85, 'Taraba', 'Mambilla Stones', 210000, 260000, 5.2, { Pieces: '24', Cut: 'Oval, mixed', Clarity: 'Eye clean', Treatment: 'Heated', Origin: 'Mambilla Plateau' },
      [['Bidder 51', 210000, 28], ['Bidder 19', 236000, 11], ['Bidder 51', 248000, 2]]),
    L(1045, 'lepidolite', 120, 'Nasarawa', 'Keffi Rock Supply', 380000, 420000, 31, { 'Li2O': '3.1%', Size: '50 to 150 mm', Moisture: '1.2%', Packing: '1 tonne bulk bags', Origin: 'Nasarawa' },
      [['Bidder 36', 380000, 26], ['Bidder 22', 405000, 12], ['Bidder 36', 428000, 5]]),
    L(1046, 'soybean', 45, 'Benue', 'Gboko Farm Store', 690000, 740000, 1.1, { Protein: '38%', Moisture: '11%', 'Foreign matter': '1%', Packing: '100 kg bags', Harvest: '2026' },
      [['Bidder 14', 690000, 33], ['Bidder 60', 725000, 16], ['Bidder 14', 752000, 4]]),
    L(1047, 'galena', 75, 'Ebonyi', 'Abakaliki Ore Traders', 560000, 600000, 11, { Lead: '62%', Silver: '180 g/t', Size: '0 to 50 mm', Packing: 'Bulk', Origin: 'Ebonyi' },
      [['Bidder 45', 560000, 15], ['Bidder 03', 585000, 6]]),
    L(1048, 'sorghum', 50, 'Kano', 'Dawanau Grain Partners', 420000, 455000, 44, { Moisture: '12%', 'Foreign matter': '1.5%', Colour: 'Red', Packing: '100 kg bags', Harvest: '2026' },
      [['Bidder 09', 420000, 8]]),
    L(1049, 'tourmaline', 140, 'Oyo', 'Ogbomoso Gem Works', 65000, 78000, 26, { Pieces: '31', Cut: 'Octagon', Colour: 'Pink and green', Clarity: 'Lightly included', Origin: 'Oyo' },
      [['Bidder 19', 65000, 20], ['Bidder 72', 71000, 7]]),
    L(1050, 'groundnut', 25, 'Kano', 'Bichi Women Processors', 1150000, 1220000, 7.5, { Aflatoxin: 'Below 4 ppb', Moisture: '6.5%', Count: '50/60', Packing: '50 kg bags', Harvest: '2026' },
      [['Bidder 31', 1150000, 24], ['Bidder 08', 1195000, 10], ['Bidder 31', 1240000, 1]]),
    L(1051, 'egusi', 12, 'Niger', 'Bida Seed House', 1900000, 2050000, 16, { Purity: '98%', Moisture: '6%', Type: 'Shelled', Packing: '50 kg bags', Harvest: '2026' },
      [['Bidder 27', 1900000, 13], ['Bidder 55', 1980000, 4]]),
    L(1052, 'cassiterite', 18, 'Plateau', 'Jos Tin Buyers', 9800000, 10500000, 38, { Tin: '68%', Size: 'Concentrate', Moisture: '0.8%', Packing: '50 kg drums', Origin: 'Plateau' },
      [['Bidder 03', 9800000, 19], ['Bidder 48', 10200000, 6]]),
    L(1053, 'maize', 90, 'Kaduna', 'Giwa Farmers Group', 360000, 385000, 52, { Moisture: '12.5%', Broken: '2%', Colour: 'Yellow', Packing: '100 kg bags', Harvest: '2026' }, []),
    L(1054, 'aquamarine', 96, 'Plateau', 'Plateau Gem Cutters', 42000, 50000, 60, { Pieces: '18', Cut: 'Octagon', Clarity: 'Eye clean', Treatment: 'None stated', Origin: 'Plateau' },
      [['Bidder 72', 42000, 5]]),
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
