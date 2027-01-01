/**
 * What the label checker needs on top of the entries: extra spellings, how a form is written on
 * a label, and doses as numbers. The entries stay the source of truth. Each number here restates
 * the "Studied range" or "Upper limit" text of its entry, and each form points at a rank in it.
 */

/** Label spellings that names and aliases miss, or that must win over another entry's alias. */
export const EXTRA_TERMS: Record<string, string[]> = {
  'vitamin-a': ['vit a'],
  'vitamin-c': ['vit c'],
  'vitamin-d3': ['vit d', 'vit d3', 'vitamin d2', 'ergocalciferol', 'd3'],
  'vitamin-e': ['vit e', 'tocopherol', 'tocopheryl'],
  'vitamin-k': ['vitamin k', 'k2', 'k1', 'phytonadione'],
  'vitamin-b1': ['b1', 'thiamine', 'thiamin'],
  'vitamin-b2': ['b2'],
  'vitamin-b3': ['b3'],
  'vitamin-b5': ['b5', 'pantothenate'],
  'vitamin-b6': ['b6'],
  'vitamin-b7': ['b7'],
  'vitamin-b9': ['b9', 'methyltetrahydrofolate', 'methyltetrahydrofolic', 'levomefolate', 'methyl folate', 'mthf'],
  'vitamin-b12': ['b12', 'mecobalamin', 'methyl b12'],
  iron: ['ferrous', 'ferric', 'iron'],
  copper: ['cupric', 'copper'],
  selenium: ['selenium', 'selenate'],
  potassium: ['potassium', 'potassium chloride'],
  sodium: ['sodium', 'sodium chloride', 'pink salt'],
  iodine: ['kelp', 'iodide', 'iodate'],
  magnesium: ['magnesium glycinate', 'magnesium taurate', 'magnesium chloride', 'magnesium lactate'],
  'magnesium-l-threonate': ['magnesium threonate', 'magnesium l threonate', 'magtein'],
  calcium: ['calcium lactate', 'oyster shell'],
  'omega-3': ['omega 3', 'omega 3s', 'omega 3 fatty acids', 'eicosapentaenoic acid', 'docosahexaenoic acid', 'algal oil', 'fish oil'],
  curcumin: ['turmeric', 'meriva', 'curcumin c3'],
  'green-tea-extract': ['green tea extract', 'green tea leaf', 'green tea'],
  'beetroot-nitrate': ['beet root', 'beetroot', 'beet powder'],
  bcaa: ['l isoleucine', 'l valine', 'isoleucine', 'valine'],
  'l-citrulline': ['citrulline'],
  'betaine-anhydrous': ['betaine', 'betaine hydrochloride', 'betaine hcl'],
  'panax-ginseng': ['ginseng', 'korean ginseng', 'panax ginseng root'],
  ginkgo: ['ginkgo', 'ginkgo leaf'],
  bacopa: ['bacopa', 'bacopa monnieri'],
  boswellia: ['boswellia', 'boswellia serrata'],
  'milk-thistle': ['milk thistle'],
  'nmn-nr': ['nmn', 'niagen'],
  'black-seed-oil': ['black seed', 'black cumin seed'],
  'st-johns-wort': ['st johns wort', 'saint johns wort', 'hypericum'],
  'lions-mane': ['lions mane', 'lion mane'],
  'diosmin-hesperidin': ['diosmin'],
  rhodiola: ['rhodiola'],
  'evening-primrose-oil': ['evening primrose'],
  saffron: ['saffron'],
  yohimbine: ['yohimbe', 'yohimbine', 'alpha yohimbine'],
  synephrine: ['bitter orange', 'synephrine'],
  capsaicin: ['cayenne', 'cayenne pepper', 'capsimax'],
  'lutein-zeaxanthin': ['lutein', 'zeaxanthin'],
  'tart-cherry': ['cherry extract'],
  blueberry: ['blueberry', 'bilberry extract'],
  pomegranate: ['pomegranate extract'],
  'pine-bark': ['pine bark', 'pine bark extract'],
  'magnolia-bark': ['magnolia bark extract', 'magnolia'],
  mucuna: ['mucuna pruriens', 'mucuna'],
  'red-yeast-rice': ['red yeast rice extract'],
  'cocoa-flavanols': ['cocoa'],
  'olive-leaf': ['olive leaf'],
  'plant-sterols': ['plant sterols', 'beta sitosterol'],
  'hyaluronic-acid': ['hyaluronic acid'],
  'digestive-enzymes': ['amylase', 'bromelain papain', 'digestive enzyme blend'],
  probiotics: ['bacillus coagulans', 'lactobacillus acidophilus', 'bifidobacterium lactis', 'probiotic blend', 'probiotic'],
  'uc-ii': ['uc ii', 'type ii collagen'],
  collagen: ['collagen'],
  'carbohydrate': ['maltodextrin'],
  sage: ['sage leaf'],
  jujube: ['jujube seed', 'jujube'],
};

/** Aliases too short or too broad to trust on a label. */
export const IGNORED_TERMS = [
  'age', 'ala', 'alc', 'arnica', 'asi', 'awa', 'channa', 'citrus flavonoids', 'coffee', 'cognitive', 'dhb', 'epo', 'ergo', 'esm',
  'gelatin', 'gla', 'gse', 'gte', 'mvm', 'ole', 'opc', 'ors', 'pbe', 'pea', 'phosphate', 'racetam', 'rosemary extract',
  'apple peel extract', 'salt', 'sfn', 'smi', 'the mother', 'trp', 'ump', 'vinegar', 'whey', 'protease', 'sodium phosphate laxative',
  'omega 6 fatty acid', 'fulvic acid resin', 'brahmi', 'first milk', 'cooling gel',
];

/** Fillers and label furniture, never treated as an active ingredient. */
export const FILLERS =
  /\b(stearate|stearic|sorbate|benzoate|silicate|carrageenan|palm oil|olive oil|ascorbyl palmitate|preserve|preservatives?|cellulose|silicon dioxide|silica|croscarmellose|crospovidone|gelatin|capsule|glycerin|rice (flour|bran|hulls?)|maltodextrin|starch|(dicalcium|dibasic calcium) phosphate|natural flavou?rs?|artificial flavou?rs?|citric acid|malic acid|sucralose|stevia|steviol|sorbitol|xylitol|erythritol|sugar|colou?rs?|water|beeswax|shellac|talc|gum|lecithin|coating|glaze|pectin|triglycerides|safflower oil|sunflower oil|soybean oil)\b/i;
export const NOT_INGREDIENTS =
  /^(supplement facts|nutrition facts|drug facts|directions|warnings?|serving size|servings? per|servings?\b|amount per|per serving|%|daily value|percent daily|calories|total (fat|carb|sugars?)|saturated fat|trans fat|cholesterol|dietary fiber|added sugars?|includes|protein\b|ingredients?:?$|vitamins?$|minerals?$|vitamins? (and|&) minerals?$|other$|contains?:|suggested use|gluten|non.?gmo|vegan|vegetarian|made in|[\w ]*multi.?vitamin\b|product may|\W*daily value|\W*percent)/i;

/** [how it is written on a label, rank of that form in `best_forms`]. Checked in order; matched words are used up. */
export const FORM_RULES: Record<string, [RegExp, number][]> = {
  'vitamin-a': [[/mixed carotenoids?/, 1], [/retinyl (palmitate|acetate)|retinol|vitamin a (palmitate|acetate)/, 2], [/cod liver oil/, 3]],
  'vitamin-c': [[/liposomal/, 4], [/ester c/, 3], [/(sodium|calcium|magnesium) ascorbate/, 2], [/ascorbic acid/, 1]],
  'vitamin-d3': [[/ergocalciferol|\bd2\b/, 7], [/calcifediol/, 6], [/liposomal/, 5], [/lichen/, 3], [/cholecalciferol|\bd3\b/, 1]],
  'vitamin-e': [
    [/\bdl alpha tocopher\w+( acetate| succinate)?|all rac\w*( alpha tocopher\w+)?|synthetic/, 7],
    [/tocotrienols?/, 6],
    [/tpgs/, 5],
    [/mixed tocopherols?/, 3],
    [/\bd alpha tocopheryl( acetate| succinate)?|\bd alpha tocopherol (acetate|succinate)/, 4],
    [/\bd alpha tocopherol|rrr alpha tocopherol/, 1],
  ],
  'vitamin-k': [
    [/all trans (mk ?7|menaquinone ?7)|(mk ?7|menaquinone ?7).*all trans/, 1],
    [/mk ?7|menaquinone ?7/, 5],
    [/mk ?4|menaquinone ?4|menatetrenone/, 4],
    [/\bk1\b|phylloquinone|phytonadione/, 2],
  ],
  'vitamin-b1': [[/benfotiamine/, 2], [/ttfd|fursultiamine|allithiamine/, 3], [/thiamine? (hcl?|hydrochloride|mononitrate)/, 1]],
  'vitamin-b2': [[/riboflavin 5 ?phosphate|r5p/, 2], [/riboflavin/, 1]],
  'vitamin-b3': [
    [/inositol hexan\w+|no flush/, 4],
    [/niacinamide|nicotinamide/, 1],
    [/(sustained|slow|timed?|extended) release/, 3],
    [/nicotinic acid/, 2],
  ],
  'vitamin-b5': [[/pantethine/, 2], [/panthenol/, 3], [/calcium (d )?pantothenate|d calcium pantothenate/, 1]],
  'vitamin-b6': [[/pyridoxal( 5 ?phosphate)?|p5p/, 1], [/pyridoxine( hcl| hydrochloride)?/, 2]],
  'vitamin-b9': [
    [/\b(l )?5 ?(mthf|methyltetrahydrofolate)|methyl ?folate|methyltetrahydrofol\w*|levomefol\w*|metafolin|quatrefolic/, 1],
    [/folinic acid|calcium folinate/, 4],
    [/folic acid/, 2],
  ],
  'vitamin-b12': [[/methyl ?cobalamin|mecobalamin|methyl b12/, 2], [/cyanocobalamin/, 1], [/hydroxocobalamin|hydroxycobalamin/, 3], [/adenosylcobalamin|dibencozide/, 4]],
  magnesium: [
    [/\boxide/, 9],
    [/sucrosomial/, 6],
    [/threonate/, 7],
    [/taurate|taurinate/, 8],
    [/bisglycinate|glycinate/, 2],
    [/citrate/, 1],
    [/malate/, 4],
    [/chloride|lactate|aspartate/, 3],
  ],
  zinc: [[/\boxide/, 7], [/bisglycinate|glycinate/, 1], [/gluconate|citrate/, 2], [/picolinate/, 3], [/aspartate/, 4], [/sulfate|sulphate/, 5], [/acetate/, 6]],
  iron: [[/carbonyl|electrolytic|reduced/, 7], [/enteric/, 6], [/bisglycinate|glycinate/, 1], [/sulfate|sulphate/, 2], [/fumarate|gluconate/, 3], [/heme/, 4], [/polysaccharide/, 5]],
  calcium: [[/coral|oyster|bone meal|dolomite/, 6], [/citrate malate/, 3], [/citrate/, 1], [/carbonate/, 2], [/hydroxyapatite/, 4], [/lactate|gluconate/, 5]],
  selenium: [[/selen\w*thionine/, 1], [/yeast/, 2], [/selenite|selenate/, 4]],
  iodine: [[/kelp|seaweed|bladderwrack/, 4], [/lugol|nascent/, 5], [/potassium iodide/, 1]],
  potassium: [[/gluconate/, 4], [/chloride/, 2], [/citrate|bicarbonate/, 3]],
  copper: [[/\boxide/, 4], [/bisglycinate|glycinate|gluconate/, 1], [/citrate|sulfate|sulphate/, 3]],
  boron: [[/fructoborate/, 1], [/borax|boric acid/, 4], [/citrate|glycinate|aspartate/, 3]],
  chromium: [[/picolinate/, 1], [/polynicotinate|nicotinate|yeast/, 2], [/chloride/, 4]],
  manganese: [[/oxide|dioxide/, 5], [/bisglycinate|glycinate/, 2], [/gluconate|sulfate|sulphate/, 3]],
  molybdenum: [[/molybdate/, 2], [/glycinate/, 3]],
  'creatine-monohydrate': [[/ethyl ester/, 5], [/hcl|hydrochloride/, 2], [/kre alkalyn|buffered/, 3], [/monohydrate/, 1]],
  'whey-protein': [[/isolate/, 1], [/concentrate/, 2], [/hydroly[sz]\w+/, 3]],
  'l-citrulline': [[/malate/, 2], [/l citrulline/, 1]],
  'betaine-anhydrous': [[/hcl|hydrochloride/, 4], [/anhydrous|trimethylglycine/, 1]],
  coq10: [[/ubiquinol/, 2], [/ubiquinone/, 1]],
  curcumin: [[/phytosome|meriva/, 1], [/turmeric (root )?powder/, 5], [/95 ?%? curcuminoids|curcuminoids/, 3]],
  berberine: [[/dihydroberberine/, 2], [/goldenseal|barberry/, 4], [/hcl|hydrochloride/, 1]],
  glucosamine: [[/hcl|hydrochloride/, 2], [/sulfate|sulphate/, 1]],
  'omega-3': [[/re esterified|rtg/, 1], [/alga[el]/, 2], [/krill/, 4], [/ethyl esters?/, 5], [/triglyceride/, 3]],
  ashwagandha: [[/root (and|&) leaf|sensoril/, 2], [/ksm 66|root extract/, 1], [/root powder/, 3]],
  cinnamon: [[/ceylon|verum/, 1], [/cassia/, 3]],
  'l-tyrosine': [[/n acetyl|nalt/, 3], [/l tyrosine/, 1]],
  'alpha-lipoic-acid': [[/\br (alpha )?lipoic/, 1]],
  'nmn-nr': [[/riboside|niagen/, 1], [/mononucleotide|nmn/, 2]],
  quercetin: [[/phytosome/, 1], [/isoquercetin|emiq/, 2], [/dihydrate/, 3]],
  choline: [[/bitartrate/, 3], [/phosphatidylcholine|lecithin/, 2]],
  'lions-mane': [[/myceli\w+/, 4], [/fruiting body extract/, 2], [/fruiting body/, 1]],
  reishi: [[/myceli\w+/, 4], [/fruiting body/, 1]],
  cordyceps: [[/cs 4/, 2], [/myceli\w+/, 4], [/fruiting body/, 1]],
  'milk-thistle': [[/phytosome|siliphos/, 1], [/silymarin/, 2]],
};

/** At or above this daily amount (mg), the entry ranks the product by dose, whatever the salt. */
export const DOSE_RANKS: Record<string, { from: number; rank: number }> = {
  'vitamin-c': { from: 1000, rank: 5 },
  'vitamin-e': { from: 268, rank: 8 },
  'vitamin-b6': { from: 50, rank: 4 },
  'vitamin-b7': { from: 5, rank: 3 },
  selenium: { from: 0.2, rank: 5 },
  molybdenum: { from: 0.5, rank: 4 },
};

export interface Limit {
  /** mg per day. When Europe and the US differ, `low` is the stricter one. */
  low?: { mg: number; who: string };
  high: { mg: number; who: string };
  /** The limit does not apply to these forms. */
  unless?: RegExp;
  /** Going over is a comfort problem rather than a danger. */
  soft?: boolean;
}
const both = (low: number, high: number): Limit => ({ low: { mg: low, who: 'European' }, high: { mg: high, who: 'US' } });
export const LIMITS: Record<string, Limit> = {
  'vitamin-a': { high: { mg: 3, who: 'adult' }, unless: /carot/ },
  'vitamin-c': { high: { mg: 2000, who: 'adult' } },
  'vitamin-d3': { high: { mg: 0.1, who: 'adult' } },
  'vitamin-e': both(300, 1000),
  'vitamin-b3': { high: { mg: 35, who: 'US' }, unless: /niacinamide|nicotinamide|hexan/ },
  'vitamin-b6': both(12, 100),
  'vitamin-b9': { high: { mg: 1, who: 'adult' }, unless: /methyl|mthf|metafolin|quatrefolic|folinic|levomefol/ },
  magnesium: { high: { mg: 350, who: 'US supplement' }, soft: true },
  zinc: { high: { mg: 40, who: 'adult' } },
  iron: both(40, 45),
  calcium: { low: { mg: 2000, who: 'over-50s' }, high: { mg: 2500, who: 'adult' } },
  selenium: both(0.255, 0.4),
  iodine: both(0.6, 1.1),
  copper: both(5, 10),
  boron: both(10, 20),
  chromium: { high: { mg: 0.4, who: 'suggested' }, soft: true },
  manganese: both(8, 11),
  molybdenum: both(0.6, 2),
  caffeine: { high: { mg: 400, who: 'adult' } },
};
/**
 * [normal daily need, highest amount still in ordinary supplement use], in mg, from the "Studied range"
 * line of each entry. Past the second number a product gives far more than the body needs.
 */
export const DAILY_NEED: Record<string, [number, number]> = {
  'vitamin-a': [0.7, 3], 'vitamin-c': [100, 1000], 'vitamin-d3': [0.015, 0.05], 'vitamin-e': [15, 150], 'vitamin-k': [0.09, 0.72],
  'vitamin-b1': [1.1, 100], 'vitamin-b2': [1.1, 27], 'vitamin-b3': [14, 500], 'vitamin-b5': [5, 50], 'vitamin-b6': [1.6, 12],
  'vitamin-b7': [0.03, 0.3], 'vitamin-b9': [0.4, 1], 'vitamin-b12': [0.0024, 2], magnesium: [310, 420], zinc: [8, 25],
  iron: [8, 45], calcium: [1000, 1200], selenium: [0.055, 0.2], iodine: [0.15, 0.6], potassium: [2600, 3400], copper: [0.9, 5],
  manganese: [1.8, 8], chromium: [0.03, 0.4], molybdenum: [0.045, 0.45], choline: [425, 1000],
};

/**
 * The US "100% daily value" in mg (21 CFR 101.9). Used only to work out which amount belongs to which
 * name: 50 mcg at 250% can only be vitamin D.
 */
export const DAILY_VALUE: Record<string, number> = {
  'vitamin-a': 0.9, 'vitamin-c': 90, 'vitamin-d3': 0.02, 'vitamin-e': 15, 'vitamin-k': 0.12, 'vitamin-b1': 1.2, 'vitamin-b2': 1.3,
  'vitamin-b3': 16, 'vitamin-b5': 5, 'vitamin-b6': 1.7, 'vitamin-b7': 0.03, 'vitamin-b9': 0.4, 'vitamin-b12': 0.0024, choline: 550,
  calcium: 1300, iron: 18, phosphorus: 1250, iodine: 0.15, magnesium: 420, zinc: 11, selenium: 0.055, copper: 0.9, manganese: 2.3,
  chromium: 0.035, molybdenum: 0.045, potassium: 4700,
};

/**
 * The shop owner prefers methylated B vitamins, so the checker highlights the other kinds. This is
 * a preference: it never changes the form ranking. Only folate and B12 are sold in methylated form.
 */
export const METHYL: Record<string, { is: RegExp; isNot: RegExp; look: string; search: string; evidence: string }> = {
  'vitamin-b9': {
    is: /mthf|methyl ?folate|methyltetrahydrofol\w*|levomefol\w*|metafolin|quatrefolic/,
    isNot: /folic acid|folinic acid|calcium folinate/,
    look: '5-MTHF (L-methylfolate)',
    search: 'L-methylfolate 400 mcg',
    evidence:
      'Studies find 5-MTHF is absorbed as well as folic acid or better. If you could become pregnant, note that folic acid is the only form proven to prevent neural tube defects.',
  },
  'vitamin-b12': {
    is: /methyl ?cobalamin|mecobalamin|methyl b12/,
    isNot: /cyanocobalamin|hydrox[oy]cobalamin|adenosylcobalamin|dibencozide/,
    look: 'methylcobalamin',
    search: 'methylcobalamin 1000 mcg',
    evidence:
      'Methylcobalamin works, but studies have not shown that it is absorbed better. In a small study of vegans, cyanocobalamin kept active B12 higher.',
  },
};

/** Label weight may be the whole compound or only the mineral, so an over-limit reading needs care. */
export const MINERALS = ['magnesium', 'zinc', 'iron', 'calcium', 'selenium', 'copper', 'boron', 'chromium', 'manganese', 'molybdenum', 'potassium'];

/** Studied daily range in mg, for products where a too-small dose is common. */
export const STUDIED_MG: Record<string, [number, number]> = {
  boron: [3, 10],
  'creatine-monohydrate': [3000, 20000], hmb: [3000, 3000], 'betaine-anhydrous': [2500, 4000], 'phosphatidic-acid': [750, 750],
  'l-citrulline': [3000, 8000], 'beta-alanine': [4000, 6000], taurine: [1000, 6000], 'l-carnitine': [2000, 2000], pqq: [20, 20],
  'alpha-lipoic-acid': [300, 600], coq10: [100, 300], curcumin: [500, 1500], berberine: [1000, 1500], nac: [600, 2400],
  quercetin: [250, 1000], astaxanthin: [4, 12], glucosamine: [1500, 1500], chondroitin: [800, 1200], msm: [2000, 6000],
  'hyaluronic-acid': [120, 200], 'uc-ii': [40, 40], ashwagandha: [300, 600], rhodiola: [200, 600], 'l-theanine': [100, 400],
  glycine: [3000, 3000], 'alpha-gpc': [300, 1200], citicoline: [250, 1000], bacopa: [300, 600], ginkgo: [240, 240],
  phosphatidylserine: [100, 300], saffron: [28, 30], valerian: [300, 3000], melatonin: [0.5, 4], '5-htp': [50, 300],
  same: [400, 1600], maca: [2000, 3000], 'tongkat-ali': [100, 200], fenugreek: [600, 600], leucine: [2000, 3000],
  glutamine: [5000, 10000], 'oral-atp': [400, 400], 'urolithin-a': [500, 1000], shilajit: [500, 500], 'pine-bark': [100, 200],
  'grape-seed-extract': [150, 300], 'acetyl-l-carnitine': [1000, 3000], 'l-tyrosine': [500, 10000], spearmint: [900, 900],
  gaba: [100, 300], passionflower: [250, 500], 'l-tryptophan': [1000, 3000], palmitoylethanolamide: [600, 1200],
  lycopene: [5, 30], bergamot: [500, 1000], garlic: [600, 1200], inositol: [4000, 18000], resveratrol: [150, 500],
  psyllium: [5000, 10000], ginger: [750, 2000], bcaa: [5000, 10000], 'essential-amino-acids': [6000, 15000],
  'eggshell-membrane': [300, 500], nitrosigine: [1500, 1500], kanna: [8, 25], theacrine: [100, 200], 'holy-basil': [250, 250],
  'lemon-balm': [300, 600], chamomile: [500, 1500], 'lavender-oil': [80, 160], 'nmn-nr': [250, 1000], 'calcium-akg': [1000, 1000],
  pterostilbene: [100, 250], eleuthero: [800, 1200], 'omega-3': [250, 4000], 'lutein-zeaxanthin': [10, 12], 'st-johns-wort': [900, 900], 'd-ribose': [10000, 15000], 'plant-sterols': [2000, 3000],
  'milk-thistle': [420, 2100], 'olive-leaf': [1000, 1000], shatavari: [300, 300], gynostemma: [400, 400],
};

/** Not something to buy without a doctor, or at all. The reason shown is the entry's own dose line. */
export const AVOID_IDS = [
  'kratom', 'phenibut', 'tianeptine', 'adrafinil', 'picamilon', 'noopept', 'phenylpiracetam', 'piracetam', 'aniracetam-oxiracetam',
  'vinpocetine', 'galantamine', 'dmae', 'methylene-blue', 'yohimbine', 'phenylethylamine', 'mucuna', 'red-yeast-rice',
  'pregnenolone', 'dhea', 'inosine',
];

const pubmed = (id: number) => `https://pubmed.ncbi.nlm.nih.gov/${id}/`;
/** Ingredients outside the shop that a label should not contain. Each source was read before it was added. */
export const RED_FLAGS: { match: RegExp; name: string; level: 'avoid' | 'note'; why: string; url: string }[] = [
  {
    match: /dmaa|1 ?3 ?dimethylamylamine|methylhexan\w+|geranamine/,
    name: 'DMAA',
    level: 'avoid',
    why: 'A banned stimulant. Two soldiers died after their hearts stopped during exercise while using products that contained it.',
    url: pubmed(23397688),
  },
  {
    match: /dmha|octodrine|2 ?amino ?(isoheptane|6 ?methylheptane)|dimethylhexylamine|aconitum kusnezoffii/,
    name: 'DMHA (octodrine)',
    level: 'avoid',
    why: 'A close relative of DMAA. The mixes it was found in have never been tested in people.',
    url: pubmed(33755516),
  },
  {
    match: /bmpea|beta methylphen\w+|acacia rigidula/,
    name: 'BMPEA or Acacia rigidula',
    level: 'avoid',
    why: 'An amphetamine relative with no human safety tests. It was found in 11 of 21 Acacia rigidula products.',
    url: pubmed(25847603),
  },
  {
    match: /higenamine|norcoclaurine/,
    name: 'Higenamine',
    level: 'avoid',
    why: 'A stimulant. Five of 24 products tested listed an amount, and none of the five was accurate.',
    url: pubmed(30188222),
  },
  {
    match: /ephedra|ephedrine|ma huang/,
    name: 'Ephedra',
    level: 'avoid',
    why: 'Linked to a higher risk of heart palpitations and psychiatric and gut symptoms, for a small weight loss.',
    url: pubmed(12672771),
  },
  {
    match: /\bsarms?\b|ostarine|mk ?2866|ligandrol|lgd ?4033|rad ?140|testolone|andarine|cardarine|gw ?501516/,
    name: 'SARMs and similar drugs',
    level: 'avoid',
    why: 'Unapproved muscle drugs. A 2025 review of athletes calls their use unsafe.',
    url: pubmed(39755947),
  },
  {
    match: /titanium dioxide|\be ?171\b/,
    name: 'Titanium dioxide (E171)',
    level: 'note',
    why: 'A white coloring with no benefit to you. In 2021, European regulators said it can no longer be considered safe in food.',
    url: pubmed(33976718),
  },
];
