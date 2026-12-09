# Breathe 🌲

Klidná, atmosférická webová aplikace s relaxačními, pracovními a studijními timery, propojená s minihrou o budování a pečování o les.

## O projektu

Uživatel spustí timer („pauzu“) a po jeho plném uplynutí dostane sazenici náhodné rostliny. Sazenice se ukládají do košíku; uživatel si je odtud vybírá a sází na šachovnici přes 2D plán aktuálního pole. Každý biome (práce, studium, relax) je samostatný svět s vlastní paletou, stromy, zvířaty a zvuky. Focus les je vykreslený jako 3D diorama: nakloněná kamera shora, objemná lesní podlaha, stromy stojící na desce a dynamická mlha, která obklopuje vše kromě aktuální šachovnice.

## Stav

🚧 **Prototyp Focus lesa** — celoobrazovková 3D scéna s nakloněnou kamerou, světlý glass overlay časovače a menu biomů. Funguje časovač, loading animace, odměny za dokončenou pauzu, košík sazenic, sázení přes 2D plán, dynamická mlha a rozšiřování lesa:

- dokončený časovač odmění sazenicí náhodné rostliny, která se uloží do košíku,
- výběr sazenice otevře 2D plán aktuální šachovnice; klepnutím na volné pole se rostlina zasadí a vyroste,
- šachovnice 4 × 4 → 6 × 6 → 8 × 8 (jeden strom na políčko),
- stromy jako objemné billboard modely se stínem, světlem a vrstvenou korunou,
- celou diorámu lze mírně natočit kurzorem nebo prstem (malý vizuální gimick s omezeným rozsahem, aby nepřekryl mlhu); po puštění se pohled plynule srovná zpět,
- dynamická mlha, která se pomalu přelévá přes podlahu a odkrývá jen aktuální desku,
- jemné oddálení kamery a rozšíření pole, když je deska plná,
- 7 druhů flóry (smrk, jedle, borovice, modřín, borůvčí, kapradí, mech).

Biomy Study a Chill jsou zatím připravené, ale zakázané. Fauna (jelen, veverka, datel, vzácně rys) přijde v další fázi.

## Struktura

```
Breathe/
├── index.html          # Hlavní stránka (scéna, šachovnice, časovač, menu biomů)
├── css/
│   └── style.css       # Komponentové styly scény, mlhy, desky a UI
├── js/
│   ├── app.js          # Loading, časovač, košík, 2D plán, mlha, fáze a kamera
│   └── trees.js        # Objemné SVG modely flóry (window.BreatheFlora)
├── src/
│   └── styles/
│       └── theme.css   # Design tokeny (barvy, spacing, motion)
└── Media/              # Loga, části ikony a lesní podlaha
    ├── forest-floor.svg
    ├── forest.svg
    ├── parts/
    │   ├── core.png
    │   ├── leaves-left.png
    │   └── leaves-right.png
    ├── Main_logo.png
    ├── Main_logo_type.png
    ├── Main_icon.png
    └── Color Hunt Palette ...
```

## Spuštění lokálně

Stačí otevřít `index.html` v prohlížeči, nebo použít jakýkoli statický server, například:

```bash
# Python 3
python -m http.server 8000

# Node (npx serve)
npx serve .
```

Pak otevřít `http://localhost:8000`.

## Ovládání

- Po dokončení celého časovače se do košíku přidá sazenice náhodné rostliny.
- **Košík** vlevo dole (nebo klepnutí na prázdné pole) otevře seznam sazenic. Výběrem sazenice se zobrazí 2D plán šachovnice.
- Klepnutím na volné pole v 2D plánu sazenici zasadíš; rostlina na desce vyroste.
- **Mezerník** spustí nebo pozastaví časovač.
- Po zaplnění celé desky se les rozšíří; na chvíli ho zahalí mlžná opona a pak se odhalí nová, větší šachovnice.

Pro rychlé testování je v konzoli dostupné `window.Breathe` (`finishTimer()`, `seed('smrk')`, `seedlings()`, `fillField()`, `plant(r, c)`, `resetField()`, `stage()`, `planted()`, `capacity()`).

## Budoucnost

- Fauna v lese (jelen, veverka, datel, vzácně rys)
- Další biomy s vlastními paletami a zvuky
- Den/noc cyklus
- Zvuková kulisa a haptická odezva
- Trvalé uložení lesa mezi návštěvami

---

Vytvořeno s klidem. 🌿
