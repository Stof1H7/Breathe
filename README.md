# Breathe 🌲

Klidná, atmosférická webová aplikace s relaxačními, pracovními a studijními timery, propojená s minihrou o budování a pečování o les.

## O projektu

Uživatel spustí timer („pauzu“) a během ní mu v lese roste strom. Každý biome (práce, studium, relax) je samostatný svět s vlastní paletou, stromy, zvířaty a zvuky. Les je vykreslen v pohledu zezhora (bird's-eye) jako jemná malba lesní podlahy, do které se sází stromy na šachovnici polí.

## Stav

🚧 **Prototyp Focus lesa** — celoobrazovková scéna zezhora, světlý glass overlay časovače a menu biomů. Funguje časovač, loading animace, sázení stromů na šachovnici, postupná mlha a rozšiřování lesa:

- šachovnice 4 × 4 → 6 × 6 → 8 × 8 (jeden strom na políčko),
- plynulá mlha, která se sázením odkrývá a mezi fázemi na chvíli zavře,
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
│   ├── app.js          # Loading, časovač, sázení, mlha, fáze a kamera
│   └── trees.js        # Top-down SVG modely flóry (window.BreatheFlora)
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

- **Kliknutí na prázdné políčko** zasadí strom.
- **Mezerník** spustí nebo pozastaví časovač.
- Po zaplnění celé desky se les rozšíří a mlha odhalí nová pole.

Pro rychlé testování je v konzoli dostupné `window.Breathe` (`fillField()`, `plant(r, c)`, `resetField()`, `stage()`, `planted()`, `capacity()`).

## Budoucnost

- Fauna v lese (jelen, veverka, datel, vzácně rys)
- Další biomy s vlastními paletami a zvuky
- Den/noc cyklus
- Zvuková kulisa a haptická odezva
- Trvalé uložení lesa mezi návštěvami

---

Vytvořeno s klidem. 🌿
