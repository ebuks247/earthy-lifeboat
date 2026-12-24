// Everything a seller can pick. To add a product, add a line to the right group.
// Each line: name | other names people search for | options
//   "=key"  uses a product already described in data.js, with its photo
//   home    raw export is restricted, so delivery to the port is not offered (check the current list before launch)
//   u:kg    sold by this unit instead of the group's usual one
const CATALOGUE = {
  agro: [
    ['Cereals and grains', 'tonne', ['=maize|corn masara agbado oka|home', '=sorghum|guinea corn dawa', 'Millet|gero', 'Paddy rice|shinkafa rice unmilled', 'Milled rice|ofada local rice shinkafa', 'Wheat|alkama', 'Fonio|acha hungry rice', 'Barley', 'Popcorn maize|guguru|home']],
    ['Beans and pulses', 'tonne', ['=cowpea|brown beans white beans wake ewa agwa', '=soybean|soya beans waken soya', 'Honey beans|oloyin drum beans', 'Bambara nut|okpa gurjiya', 'Pigeon pea|fiofio otili', 'African yam bean|sese okpodudu', 'Lima beans', 'Mung beans|green gram', 'Locust beans|iru dawadawa dorowa', 'African oil bean|ugba ukpaka']],
    ['Oil seeds and nuts', 'tonne', ['=sesame|beniseed ridi', '=groundnut|peanut gyada epa', '=cashew|kashu', 'Cashew kernels|shelled cashew', 'Egusi (melon seed)|agushi agusi', 'Ogbono seed|apon wild mango dika', 'Shea nuts|kadanya kariti ori|home', 'Palm kernels|ekuro', 'Tiger nuts|aya ofio', 'Cotton seed|auduga', 'Castor seed|ogiri', 'Sunflower seed', 'Moringa seed|zogale', 'Neem seed|dogonyaro', 'Coconut|agbon kwakwa', 'Walnut (African)|asala ukpa', 'Fluted pumpkin seed|ugu', 'Jatropha seed', 'Linseed|flax']],
    ['Cocoa, coffee and cash crops', 'tonne', ['=cocoa|koko', '=hibiscus|zobo yakuwa roselle isapa', 'Coffee beans|robusta arabica', 'Tea leaves|mambilla highland tea', 'Kola nut|goro obi oji', 'Bitter kola|orogbo namijin goro', 'Cotton lint|auduga', 'Sugar cane|rake', 'Tobacco leaf|taba', 'Kenaf|fibre jute', 'Date fruit|dabino', 'Gum arabic|karo danko', 'Natural rubber|latex roba', 'Rubber seed', 'Stevia leaf']],
    ['Spices and herbs', 'tonne', ['=ginger|citta atale', 'Fresh ginger|citta', 'Turmeric|ata ile pupa gangamau', 'Garlic|tafarnuwa', 'Dried chilli pepper|barkono ata gungun shombo', 'Black pepper|iyere', 'Alligator pepper|atare ose oji', 'Cloves|kanumfari', 'Calabash nutmeg|ehuru gyadar miya', 'Uziza seed|ashanti pepper', 'Negro pepper|uda kimba', 'Bay leaf', 'Scent leaf|efinrin nchanwu', 'Moringa leaf|zogale', 'Baobab leaf|kuka', 'Bitter leaf|onugbu ewuro', 'Lemongrass', 'Senna leaf|cassia', 'Aloe vera']],
    ['Roots and tubers', 'tonne', ['Yam|doya isu ji', 'Cassava tuber|rogo ege akpu', 'Dried cassava chips', 'Sweet potato|dankali anamo', 'Irish potato|jos potato', 'Cocoyam|gwaza ede koko', 'Water yam|ewura', 'Beetroot']],
    ['Fruits', 'tonne', ['Mango|mangwaro', 'Pineapple|abarba ope', 'Orange|lemu osan', 'Banana|ayaba ogede', 'Plantain|ogede agbagba', 'Watermelon|kankana', 'Pawpaw|gwanda ibepe papaya', 'Guava|gwaba', 'Avocado|pear', 'Lime and lemon|lemun tsami', 'Tangerine', 'African star apple|agbalumo udara', 'African pear|ube', 'Soursop', 'Cashew apple', 'Tamarind|tsamiya', 'Baobab fruit|kuka', 'Strawberry|jos', 'Apple', 'Grapes']],
    ['Vegetables', 'tonne', ['Onion|albasa alubosa', 'Tomato|tumatir', 'Dried tomato', 'Fresh pepper|tatashe rodo tattasai', 'Okra|kubewa ila', 'Carrot|karas', 'Cabbage', 'Cucumber', 'Garden egg|gauta igba anara', 'Lettuce', 'Pumpkin|kabewa elegede', 'Fluted pumpkin leaf|ugu', 'Spinach|alayyahu efo tete', 'Jute leaf|ewedu', 'Mushroom', 'Green beans', 'Sweet corn']],
    ['Oils and processed foods', 'tonne', ['Palm oil|manja epo pupa red oil|u:litre', 'Palm kernel oil|adin|u:litre', 'Groundnut oil|mai gyada|u:litre', 'Shea butter|man kadanya ori|u:kg', 'Sesame oil|u:litre', 'Soybean oil|u:litre', 'Coconut oil|u:litre', 'Cocoa butter|u:kg', 'Cocoa powder|u:kg', 'Garri|gari cassava flakes', 'Cassava flour|lafun hqcf', 'Cassava starch', 'Yam flour|elubo', 'Plantain flour', 'Soybean meal|cake', 'Groundnut cake|kuli kuli', 'Palm kernel cake', 'Wheat bran and offal|dusa', 'Rice bran', 'Dried mango']],
    ['Livestock and animal products', 'head', ['Cattle|shanu cow malu', 'Goats|awaki ewure', 'Sheep and rams|tunkiya agbo', 'Camels|rakumi', 'Pigs|alade', 'Chickens|kaji adie broiler layers', 'Turkeys|talo talo', 'Guinea fowl|zabo', 'Rabbits|zomo', 'Eggs|kwai eyin|u:crate', 'Fresh milk|nono|u:litre', 'Honey|zuma oyin|u:litre', 'Beeswax|u:kg', 'Snails|igbin|u:kg', 'Hides and skins|fata ponmo|u:piece home', 'Organic manure|taki|u:tonne']],
    ['Fish and seafood', 'kg', ['Dried catfish|eja kika tarwada', 'Fresh catfish', 'Tilapia|karfasa', 'Crayfish|oporo', 'Shrimps and prawns', 'Dried bonga fish|sawa', 'Periwinkle|isam', 'Crab', 'Oysters']],
    ['Seeds and planting material', 'kg', ['Certified maize seed', 'Certified rice seed', 'Certified cowpea seed', 'Certified soybean seed', 'Vegetable seed', 'Cassava stems|u:piece', 'Yam seedlings|seed yam|u:piece', 'Oil palm seedlings|u:piece', 'Cocoa seedlings|u:piece', 'Cashew seedlings|u:piece']],
    ['Forest products', 'tonne', ['Bamboo', 'Charcoal|gawayi eedu|home', 'Sawn timber|planks wood katako|home', 'Rattan cane', 'Raffia', 'Bush mango fruit|oro ugiri', 'Chewing stick|orin pako aswaki']],
  ],
  minerals: [
    ['Precious metals', 'gram', ['Raw gold|zinariya wura dore alluvial', 'Raw silver|azurfa', 'Platinum group metals']],
    ['Metal ores', 'tonne', ['=lepidolite|lithium lepidolite', 'Raw lithium ore (spodumene)|lithium spodumene', 'Iron ore|hematite magnetite itakpe', '=galena|lead galena', 'Raw zinc ore|sphalerite', '=cassiterite|tin cassiterite kuza', 'Columbite|niobium', 'Tantalite|coltan tantalum', 'Wolframite|tungsten', 'Manganese ore', 'Copper ore|malachite chalcopyrite', 'Nickel ore', 'Chromite|chrome', 'Bauxite|aluminium', 'Ilmenite and rutile|titanium', 'Zircon sand', 'Molybdenite|molybdenum', 'Antimony ore|stibnite', 'Bismuth ore', 'Cobalt ore', 'Pyrite']],
    ['Industrial minerals', 'tonne', ['=barite|baryte barytes', 'Limestone|farar kasa cement', 'Marble', 'Dolomite', 'Gypsum|alli', 'Kaolin|china clay', 'Ball clay', 'Bentonite', 'Fire clay', 'Feldspar', 'Quartz', 'Silica sand|glass sand', 'Talc|soapstone', 'Mica', 'Kyanite', 'Phosphate rock', 'Graphite', 'Serpentine', 'Diatomite', 'Fluorspar|fluorite', 'Magnesite', 'Rock salt|gishiri brine', 'Trona and potash|kanwa kaun', 'Sulphur', 'Sillimanite', 'Vermiculite']],
    ['Building stone and quarry', 'tonne', ['Granite blocks', 'Crushed granite|gravel chippings', 'Laterite', 'Sharp sand', 'Plaster sand', 'Basalt', 'Clay|brick']],
    ['Energy minerals', 'tonne', ['Coal|gawayin kwal', 'Lignite|brown coal', 'Bitumen and tar sand|asphalt']],
    ['Rough gemstones', 'gram', ['=sapphire|corundum', '=tourmaline|elbaite rubellite', '=aquamarine|beryl', '=topaz', 'Raw ruby|corundum', 'Raw emerald|beryl', 'Raw garnet', 'Raw amethyst|purple quartz', 'Raw zircon gems', 'Raw spinel', 'Raw heliodor|golden beryl', 'Raw morganite|pink beryl', 'Raw agate', 'Raw jasper', 'Raw citrine', 'Raw smoky quartz', 'Raw crystal quartz|rock crystal', 'Raw fluorite', 'Raw kunzite', 'Raw phenakite', 'Raw opal']],
  ],
};
// Units a seller can choose, with the weight of one in tonnes for working out delivery.
const UNITS = { tonne: 1, '100 kg bag': .1, '50 kg bag': .05, kg: .001, gram: 1e-6, carat: 2e-7, litre: .00092, crate: .002, head: .2, piece: .004 };
const unitName = (u, n) => u.endsWith(' bag') ? `${n === 1 ? 'bag' : 'bags'} of ${u.slice(0, -4)}` : n === 1 || u === 'head' || u === 'kg' ? u : u + 's';

PAPERS.live = ['Veterinary health certificate', 'Animal movement permit', 'Seller ID and CAC number'];
const FIND = {};   // key -> words to search on
for (const [market, groups] of Object.entries(CATALOGUE)) for (const g of groups) {
  g[2] = g[2].map(line => {
    const parts = line.split('|'), isOpt = s => /^(home|u:)/.test(s || ''), opt = isOpt(parts.at(-1)) ? parts.pop() : '';
    const key = parts[0][0] === '=' ? parts[0].slice(1) : parts[0].toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '');
    if (parts[0][0] !== '=') GOODS[key] = { market, name: parts[0], unit: opt.match(/u:(\w+)/)?.[1] || g[1], nophoto: true, group: g[0] };
    const it = GOODS[key]; it.group = g[0];
    if (g[0] === 'Rough gemstones') it.gem = true;
    if (g[0] === 'Precious metals') it.fine = true;
    if (it.unit === 'head') it.live = true;
    if (opt.includes('home')) it.home = true;
    FIND[key] = (it.name + ' ' + (parts[1] || '')).toLowerCase();
    return key;
  });
}
