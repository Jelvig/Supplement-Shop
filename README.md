# Supplement Shop

An interactive supplement shop and research database: React, Tailwind CSS and validated JSON data. Nothing is for sale, and nothing here is medical advice.

## Run it

```sh
npm install
npm run dev            # local dev server
npm test               # logic and data tests
npm run validate:data  # data files only
npm run build          # typecheck, validate data, then build to dist/
```

## Status

- [x] **Phase 1:** app shell, schema, filters, compare, stack builder, two sample entries
- [x] **Phase 2:** researched entries, one aisle at a time
  - [x] `muscle`: creatine, whey, casein, plant protein, EAA, BCAA, HMB, betaine, phosphatidic acid, ecdysteroids, tongkat ali, fenugreek, leucine, egg protein, beef protein, mass gainer, glutamine, D-aspartic acid, tribulus, arginine, agmatine, oral ATP, epicatechin, arachidonic acid, urolithin A, fortetropin, shilajit, maca, cissus, KIC, OKG, ursolic acid, deer antler velvet, colostrum, DHEA, Velositol and SMI extract done
  - [x] `endurance`: citrulline, beetroot nitrate, beta-alanine, sodium bicarbonate, electrolytes, taurine, cordyceps, L-carnitine, glycerol, pine bark, grape seed, cocoa flavanols, nitrate salts, red spinach, sodium citrate, lactate, sodium phosphate, pickle juice, coconut water, PQQ, carbohydrate, ketone esters, MCT oil, alpha-lipoic acid, D-ribose, MitoQ, tart cherry, blackcurrant, capsaicin, menthol, Panax ginseng, eleuthero, echinacea, inosine, yohimbine, synephrine, hydrogen water and Nitrosigine done
  - [x] `vitamins`: A, C, D3, E, K, all eight B vitamins, magnesium, zinc, iron, calcium, selenium, iodine, potassium, copper, boron, chromium, sodium, chloride, phosphorus, manganese, molybdenum, fluoride and multivitamins done (`vitamins_minerals.json`)
  - [x] `health`: collagen, omega-3, evening primrose, borage and flax oils, CLA, CoQ10, curcumin, berberine, NAC, resveratrol, pterostilbene, quercetin, fisetin, green tea extract, olive leaf, sulforaphane, pomegranate, bergamot, garlic, diosmin and hesperidin, milk thistle, astaxanthin, lutein and zeaxanthin, lycopene, spermidine, NMN and NR, calcium AKG, ergothioneine, methylene blue, fiber, psyllium, inulin and prebiotics, probiotics, butyrate, digestive enzymes, ginger, peppermint oil, glucosamine, chondroitin, boswellia, MSM, hyaluronic acid, UC-II, ASU, eggshell membrane, cinnamon, red yeast rice, plant sterols, nattokinase, apple cider vinegar and black seed oil done (`longevity_health.json`)
  - [x] `cognitive`: alpha-GPC, citicoline, choline, lion's mane, bacopa, L-tyrosine, caffeine with L-theanine, ginkgo, huperzine A, ALCAR, phosphatidylserine, piracetam, aniracetam and oxiracetam, phenylpiracetam, noopept, vinpocetine, uridine, galantamine, DMAE, sulbutiamine, gotu kola, sage, spearmint, blueberry, guarana, theacrine, paraxanthine, methylliberine, adrafinil, mucuna and polygala done (`cognition_mood.json`)
  - [x] `mood`: ashwagandha, rhodiola, L-theanine, saffron, St. John's wort, apigenin, glycine, magnesium L-threonate, valerian, chamomile, lemon balm, inositol, melatonin, 5-HTP, SAMe, lavender oil, holy basil, ZMA, phenylalanine, phenylethylamine, GABA, kava, passionflower, hops, skullcap, magnolia bark, jujube seed, L-tryptophan, lithium orotate, CBD, phenibut, tianeptine, kratom, picamilon, kanna, schisandra, reishi, casein hydrolysate, palmitoylethanolamide, pregnenolone, gynostemma, shatavari and California poppy done (`cognition_mood.json`)

## Layout

| Path | Purpose |
| --- | --- |
| `src/schema/constants.ts` | Allowed categories, tags, pathways, tiers and time slots |
| `src/schema/supplement.ts` | The Zod schema and the `Supplement` type |
| `src/data/*.json` | One file per aisle (the `vitamins` aisle is `vitamins_minerals.json`, the `health` aisle is `longevity_health.json`, and `cognitive` and `mood` share `cognition_mood.json`) |
| `src/lib/filter.ts` | Search, filters and sorting |
| `src/lib/stack.ts` | Schedule, shared mechanisms and interaction checks |
| `src/lib/label.ts` | Label checker: reads a facts panel, an ingredients list or both, then judges form and dose apart |
| `src/data/label_rules.ts` | Label spellings, form patterns, doses as numbers, red-flag ingredients and the methylated-vitamin preference |
| `src/data/shopping.json` | The Amazon search for each product, or why it has none |
| `src/components/` | UI |

## Adding a compound

1. Add it to the JSON file of its **first** category. That is its home aisle; its other categories make it appear in those aisles too, so never copy an entry between files.
2. Every proven use must cite an entry in `references`. Read the abstract, not just a search snippet, before citing a study.
3. Cite the dose, upper limit, side effects, interactions and "who should avoid it" lines too, through their `refs` fields. If no listed study supports a line, leave its `refs` empty: the page then marks it "no study cited". Never attach a study that does not support the words.
4. For product-to-product interactions, fill in `matches_ids` or `matches_tags` so the stack builder raises them. Leave both empty for medicines.
5. Tags such as `Stimulant`, `Vasodilator` and `Serotonergic` also trigger stack checks, so apply them only when the effect is real at normal doses.
6. Set `research_status` to `reviewed` once the entry has had its full research pass, then run `npm run validate:data`.
7. Add the compound to `src/data/shopping.json`: a search aimed at its best-ranked form, or `avoid`, `weak` or `food` if it should have no store link.
8. If you change a dose, an upper limit or the order of the forms, check `src/data/label_rules.ts` too. It repeats those as numbers for the label checker.
