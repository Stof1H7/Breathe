# Breathe 🌲

Klidná, atmosférická webová aplikace s relaxačními, pracovními a studijními timery, propojená s minihrou o budování a pečování o les.

## O projektu

Uživatel spustí timer ("pauzu") a během ní mu v lese roste strom. Každý biome (práce, studium, relax) je samostatný svět s vlastní paletou, stromy, zvířaty a zvuky. Les bude časem vykreslen v šikmém shora (2.5D) pohledu s generativními stromy, den/noc cyklem a rozšiřující se mapou.

## Stav

🚧 **První verze (základ)** — jen úvodní stránka s loading screenem. Žeď, timery a les ještě nejsou implementovány.

## Struktura

```
Breathe/
├── index.html          # Úvodní stránka
├── css/
│   └── style.css       # Styly
├── js/
│   └── app.js          # Loading screen + základní interakce
└── Media/              # Loga a palety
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

## Budoucnost

- Timery (práce / studie / relax)
- Generativní stromy v SVG/Canvas
- 2.5D pohled na les
- Den/noc cyklus
- Biomy s vlastními zvuky

---

Vytvořeno s klidem. 🌿