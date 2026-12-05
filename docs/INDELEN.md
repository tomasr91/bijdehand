# INDELEN — aantekeningen laten indelen door Claude

Status: werkwijze en app-ondersteuning **[Gebouwd]** (via de privé repo). De notaties per soort zijn een **voorstel**
dat de eigenaar bijschaaft. Claude volgt dit document; pas het aan als je iets anders wilt.

## Werkwijze

Zet aantekeningen ongesorteerd in Bijdehand (Toevoegen, zonder soort). Ze komen in de **Inbox**.

**Hoe het werkt [Gebouwd]:** de app staat gekoppeld aan de privé repo `bijdehand-data` (Instellingen → Synchronisatie) en
zet daar automatisch `data/bijdehand.json` neer. Claude zet voorstellen in `voorstellen/`. De app past bij de volgende
synchronisatie alles toe wat **ok** is (zonder te vragen; met een melding en *Ongedaan maken*) en verwijdert het bestand.
Wat "let op" of "kan niet" is, blijft gewoon in de Inbox staan.

Het gedeelde bestand bevat alleen de Inbox-items (titel, tekst, checklist, tags, links), de velden per
soort en bestaande schrijfwijzen (zoals plaatsen en kenmerken). Er gaat niets anders mee.

## Regels voor Claude

0. **Wens en tip van de eigenaar gaan voor (D29).** Bij een Inbox-item kan `wens` (de soort die de eigenaar koos) en `tip` (een vrije
   aanwijzing) staan. Deel in volgens de wens, tenzij dat duidelijk niet kan (zeg dan in `reden` waarom). Gebruik de tip als
   aanwijzing bij het indelen en opzoeken (bijv. "naam vergeten, bij de Dom" → zoek de zaak; "splits in drie" → `nieuw` per ding).
   De tip is geen feit over de zaak: verzin niets op basis ervan. Items hebben vaak geen titel: de hele tekst staat in `tekst`;
   geef altijd een `titel` mee.

1. **Alleen wat er staat.** Verzin geen adressen, auteurs, prijzen of datums die niet in de aantekening
   staan. Eigen kennis mag alleen als `reden` ("Andy Weir is de auteur — controleer"), niet als veld.
2. **Bij twijfel: laten staan.** Gebruik actie `laten` en stel in `reden` één concrete vraag. Doe dit
   bijvoorbeeld bij een onduidelijke soort, of als een plaats ook een restaurantnaam kan zijn.
3. **Niets weggooien.** De tekst die niet in een veld past, blijft in `tekst` (Mijn notities). Splits je
   een aantekening, dan krijgt elk nieuw item zijn deel van de tekst.
4. **Bestaande schrijfwijzen volgen.** Gebruik de waarden onder `bekend` (bijv. "Leiden", "fancy")
   in plaats van een nieuwe variant ("utrecht", "chique").
5. **Eén aantekening, meerdere dingen?** Gebruik voor elk ding `nieuw` met hetzelfde `itemId`. De
   aantekening gaat na toepassen naar de prullenbak; de oorspronkelijke tekst blijft bij elk nieuw item.
6. **Datums** als `JJJJ-MM-DD`. Relatieve datums ("volgende vrijdag") reken je vanaf `gebaseerdOp`,
   en dat meld je in `reden`.
7. **Kenmerken en tags:** kleine letters, kort ("kleine gerechten", niet "ze hebben kleine gerechtjes").
8. **Titels:** de naam zelf, zonder de soort ervoor ("Pamir", niet "Restaurant Pamir"), tenzij
   dat de echte naam is ("Restaurant 512").

## Notatie per soort

Zo kun je een aantekening opschrijven zodat Claude hem zeker goed indeelt. "Lijst plakken" in de app
herkent nu alleen de restaurantnotatie; bij andere soorten wordt daar elke regel een titel. Schrijf je het anders, dan probeert Claude het toch, maar met meer kans op `laten`.

| Soort | Notatie | Voorbeeld | Velden |
|---|---|---|---|
| Restaurant | `Plaats - Naam (keuken, kenmerken)` | `Leiden - Pamir (Afghaans, reserveren)` | city, cuisine, traits (labels). Geen status: "geweest" volgt uit je eigen cijfer; dat en `favorite` vult Claude nooit in |
| Album | `Album: Titel - Artiest` | `Album: Blue - Joni Mitchell (opnieuw)` | artist, status |
| Uitje met kinderen | `Plaats - Naam (kenmerken)` of `Uitje: Naam` | `Utrecht - Kinderboerderij Zuid (dieren, buiten)` | city, traits (labels), address, summary, website; geen keuken |
| Date | `Plaats - Naam (kenmerken)` of `Date: Naam` | `Amersfoort - Wijnproeverij (eten en drinken, avond)` | idem |
| Congres | `Congres: Naam` of gewoon de naam | `PyData Amsterdam` | alleen startDate (JJJJ-MM-DD), city (of Online), website; verder niets invullen |
| Kleding | `Merk stuk maat, stuk maat` | `Cast Iron polo M, blouse S/M` | titel = merk; `sizes` = lijst "stuk maat" in kleine letters, maat in hoofdletters (`trui M`, `broek 32/34`) |
| Boek | `Boek: Titel - Schrijver` | `Boek: The Way of Kings - Brandon Sanderson` | author, status (`lezen` / `bezig` / `gelezen`; standaard `lezen`) |
| Recept | een link naar een recept, of `Recept:` + de tekst | `https://www.ah.nl/allerhande/recept/…` | zie **Recepten** hieronder: icon, prepTime, servings, url, traits, ingredients, steps |
| Paklijst | `Paklijst Naam:` + één punt per regel | `Paklijst skiën:` / `- skibril` | checklist (één punt per regel). Er is **één** paklijst: bestaat die al, dan `aanvullen` met `itemId` en `checklist` (dubbele punten slaat de app over) en de Inbox-notitie met `verwijderen` naar de prullenbak |

**Uitjes en dates (D26):** alles wat de eigenaar met de kinderen kan doen (speeltuin, dierentuin, pretpark, museum, wandeling, bos) is een
`activity`; alles wat hij samen met zijn partner kan doen (diner buiten de deur, workshop, wijnproeverij, bioscoop, weekendje weg
voor twee) een `date`. Een eetgelegenheid is een `restaurant` (ook als de eigenaar er met de kinderen of op een date heen wil). Is het
onduidelijk of het met de kinderen of met z'n tweeën is: `laten` met die vraag. Labels in kleine letters, 2–6, bestaande
schrijfwijzen volgen (`bekend`). *Uitjes:* plek (*binnen*, *buiten*), wat (*dieren*, *speeltuin*, *natuur*, *museum*, *zwemmen*), praktisch
(*regenproof*, *gratis*). *Dates:* sfeer (*romantisch*, *actief*, *cultuur*), wat (*eten en drinken*, *buiten*, *binnen*), moment (*avond*, *thuis*).
Zoek bij een uitje of date met een vaste plek op: adres (*Straat huisnummer, postcode Plaats*), website, samenvatting (3–5 zinnen,
zonder prijzen), `openStatus`, `checkedAt`. Zonder vaste plek (een date thuis): geen adres, zet "geen vast adres" in `uncertain`.

**Congressen (D27):** conferenties, congressen, summits, meetups en festivals voor werk of studie (vooral data/AI). Zoek alleen op: officiële naam, datum, plaats (of Online) en website. Geen samenvatting, labels of einddatum (de app toont ze niet). Datum alleen uit de eigen website of een agenda van de organisator; niet gevonden = leeg laten. Staat er één notitie met meerdere congressen, dan `nieuw` per congres.

**Kleding (D28):** één item per merk. Bestaat het merk al (zie `bekend` / de lijst), dan `aanvullen` met `zoek: { titel: "<merk>" }` en de nieuwe regels in `velden.sizes` (lijsten worden samengevoegd). Verandert de maat van een stuk dat er al staat, haal dan de oude regel weg met `weghalen: { sizes: ["trui S"] }`. Niets opzoeken: alleen wat in de notitie staat.

**Recepten (D34):** een link naar een receptensite (Allerhande, Picnic, 24Kitchen, een foodblog, NYT Cooking…), een geplakt recept, of een
item met wens *Recept*. Haal het recept op (WebFetch) en vul het **Receptenkist-template** in, als `velden`:

- `titel`: de naam van het gerecht, in het Nederlands als de bron Nederlands is; een Engelse titel mag blijven.
- `icon`: één passende emoji (🍝, 🍲, 🥗…). `prepTime`: totale tijd zoals "30 min" of "1 uur 15 min". `servings`: aantal porties als getal ("4").
- `url`: de link van het recept. `traits`: 2–5 labels in kleine letters, bij voorkeur uit de vaste groepen: *Soort* vlees, vis, vega, vegan,
  gevogelte · *Gerecht* pasta, rijst, soep, salade, ovengerecht, saus, toetje, avg · *Keuken* italiaans, mexicaans, aziatisch, frans, grieks,
  indiaas, marokkaans · *Eigenschap* kindvriendelijk, makkelijk, gezond, comfort food, eenpansgerecht, mealprep, dag van tevoren te maken.
- `ingredients`: lijst, één regel per ingrediënt als `hoeveelheid eenheid naam`: "200 g bloem", "1 ui", "2 tenen knoflook", "1/2 tl komijn",
  "peper en zout". Metrisch (g, kg, ml, l), lepels als el/tl, breuken als 1/2 of 1 1/2; geen "stuks". Vertaal Engelse recepten naar het Nederlands
  en reken cups, oz en °F om.
- `steps`: lijst, één stap per regel, in eigen woorden en in het Nederlands; zet kooktijden erin als "10 minuten" (de app maakt daar een timer van).
- Niet invullen: `stars`, `timesMade`, `lastMade` (die zijn van de eigenaar). Lukt ophalen niet (betaalmuur, geen recept op de pagina): `laten` met die reden.

Er zijn alleen deze negen soorten (D25–D28, D33, D34). Past iets nergens bij (bijv. een cadeau-idee), dan `laten`: het blijft in de
Inbox. Stel nooit een soort voor die er niet is; de app weigert dat voorstel.

**[Aanname] — nog te bepalen door de eigenaar:**

- Moet "fancy" bij restaurants een kenmerk blijven of een prijsniveau (€–€€€€) worden?
- Krijgen boeken, albums en games ook kenmerken (bijv. genre), net als restaurants?
- Wat is de standaardpersoon bij kleermaten als er alleen "maat broek 32" staat: "ik"?

## Restaurants opzoeken

Per restaurant zoekt Claude: adres, keuken, website (veld `website`, de eigen site van de zaak), prijsniveau (alleen als een bron het noemt), Google-cijfer
(van 5) en aantal, TheFork-cijfer (van 10) en aantal, Michelin-vermelding, of de zaak open is, en links
(website + de pagina waar het cijfer staat). Nooit reviewteksten; geen openingstijden als veld. Bij elk restaurant
staan `checkedAt`, `ratingSource` en wat onzeker is (`uncertain`). Niet gevonden = leeg laten.

**[Gebouwd]** een **samenvatting** (veld `summary`, 3–5 zinnen): wat voor zaak het is, de keuken, hoe het werkt (menu,
opzet), sfeer of ligging, en wat opvalt. Geen cijfers of prijzen in de samenvatting (die horen in hun eigen velden); openingsdagen alleen globaal. In eigen woorden, alleen uit feiten die in de bronnen staan, zonder reviewteksten te citeren. Google levert
soms zelf een korte beschrijving (`editorialSummary`); die mag als basis dienen, met de bron erbij.

**[Gebouwd]** **Soort zaak** (veld `venue`, verplicht bij opzoeken) — wat je kunt verwachten. In de app is alleen **fine dining**
zichtbaar: als gewoon label "Fine dining", vóór de keuken en andere labels, zonder symbool. De andere waarden blijven bewaard
maar worden niet getoond en er kan niet op gefilterd worden (wel op het label "Fine dining").

| Waarde | Wanneer | In de app |
|---|---|---|
| `finedining` | Proef-/gangenmenu, Michelinster of -vermelding als fine dining, chef's menu, wijnarrangement | label **Fine dining** |
| `restaurant` | Gewoon uit eten, à la carte of shared dining | niets |
| `bistro` | Ongedwongen: bistro, eetcafé, grand café, brouwerij met keuken, ook voor lunch/borrel | niets |
| `casual` | Streetfood, afhaal, lunchroom, snackbar | niets |

Daarnaast `experience: true` bij een show, pop-up, table d'hôte of geheim/verrassingsmenu, en `michelin` voor de vermelding.
Beide worden niet als symbool getoond; wat ervan belangrijk is, staat in de labels.

**[Gebouwd]** **Labels** (veld `traits`): zeggen in één oogopslag **wat je kunt verwachten**. Het kaartje toont de **eerste drie**
(bij fine dining staat *fine dining* er automatisch vóór, uit `venue`; zet het dus niet zelf in `traits`). De volgorde is daarom
belangrijk. Claude zet ze in deze volgorde, en laat een groep weg als er niets typerends is:

1. **Plek** — alleen als het geen gewoon restaurant is: *bistro*, *eetcafé*, *grand café*, *brouwerij*, *streetfood*, *pop-up*,
   *table d'hôte*, of een bijzondere plek (*in een kas*, *boerderij*).
2. **Keuken** — altijd precies één label: *frans*, *italiaans*, *afghaans*, *indonesisch*, *grill*, *vis*, *kroegeten*,
   *farm to table*, of samengevoegd (*frans-aziatisch*, *frans-mediterraan*). Kaart met van alles door elkaar: *van alles*.
3. **Volledig vegetarisch of veganistisch** — alleen als de hele kaart dat is: *vegetarisch*, *veganistisch*.
4. **Onderscheiding** — *michelinster*, *bib gourmand*, *michelin-gids*.
5. **Hoe je eet** — alleen als het afwijkt van à la carte: *set menu* (vast menu of chef's menu), *verrassingsmenu*,
   *shared dining*, *kleine gerechten*, *rijsttafel*, *high tea*.
6. **Beleving** — *zingende bediening*, *show* en dergelijke.
7. **Rest** (alleen in het detailscherm zichtbaar): *vega-opties*, *glutenvrij*, *halal*, *biologisch*, *lokaal*, *cocktails*, *speciaalbier*.

- **Niet:** *à la carte*, terras, open keuken, groepen, kindvriendelijk, openingstijden, cijfers, prijzen of oordelen. Alleen wat
  de bronnen zeggen.
- **Vorm:** kleine letters, kort (1–3 woorden), 2–6 labels, bestaande schrijfwijzen volgen (`bekend`). Labels van de eigenaar
  blijven altijd staan. Om de volgorde of een fout label te herstellen: `weghalen` met de oude labels en `velden.traits` met
  de nieuwe lijst in de goede volgorde (zie hieronder).

## Dagelijkse taak (route 2) — **[Gebouwd]**

Een geplande Claude-taak draait **elke dinsdag om 05:42** (en op verzoek van de eigenaar: "Bijdehand bijwerken").

1. Kloon `tomasr91/bijdehand` (code, openbaar) en `tomasr91/bijdehand-data` (gegevens, privé); `npm ci` in de code-repo.
2. `npx tsx scripts/claude-taak.ts todo ../bijdehand-data` geeft: Inbox-items, plekken (restaurants, uitjes, dates) die nog niet zijn opgezocht (`plekkenOpzoeken`, met `soort`)
   (geen `checkedAt`), plekken zonder bruikbaar adres (`adresNodig`: geen adres, of de app vond het niet op de kaart), bestaande schrijfwijzen (`bekend`), velden per soort (`soorten`) en `gebaseerdOp`.
   Items met een wachtend voorstel staan er niet in. Niets te doen → stoppen, niets committen.
3. Per Inbox-item: `indelen` / `nieuw` / `laten` volgens de regels hierboven. Wordt het een restaurant, dan meteen ook opzoeken
   (zelfde voorstel, velden hieronder). Per al ingedeeld restaurant zonder `checkedAt`: `aanvullen`.
   Per restaurant in `adresNodig`: `aanvullen` met het juiste adres (eigen website of Google/OSM). Heeft de zaak geen vast
   adres, zet dat dan in `uncertain` met de woorden "geen vast adres"; dan vraagt de taak er niet meer naar.
4. **Opzoeken (restaurant):** `venue` (soort zaak, zie hierboven), `experience` als het een beleving is, `city`, `cuisine`, `address` (altijd in de vorm *Straat huisnummer, postcode Plaats*, zonder
   toelichting of wijk tussen haakjes: de app zet het adres om naar een punt op de kaart), `website` (eigen site), `summary` (3–5 zinnen), `traits` (labels in de
   volgorde hierboven), `openStatus`, `checkedAt` (vandaag), `uncertain` (wat niet zeker is) en `links`. Cijfers en
   prijsniveau zijn verborgen in de app: niet nodig. Alleen feiten uit bronnen; niets gevonden = leeg laten.
5. Schrijf `voorstellen/JJJJ-MM-DD-UUMM.json` met `gebaseerdOp` uit stap 2, controleer met
   `npx tsx scripts/claude-taak.ts check ../bijdehand-data voorstellen/<bestand>` (moet "Alles in orde" geven) en commit
   **alleen dat bestand** in `bijdehand-data`. Nooit `data/bijdehand.json` wijzigen; nooit gegevens in de openbare code-repo.
6. Meld kort (Nederlands) wat er is ingedeeld en opgezocht, en welke items bewust zijn blijven staan (met de vraag).

## Voorstellenbestand (formaat versie 1)

```json
{
  "format": "bijdehand-voorstellen",
  "formatVersion": 1,
  "gemaaktOp": "2026-10-24T12:00:00Z",
  "gebaseerdOp": "<exportedAt uit het inbox-bestand>",
  "voorstellen": [
    {
      "id": "v1",
      "actie": "indelen",
      "itemId": "<id uit het inbox-bestand>",
      "type": "restaurant",
      "titel": "Pamir",
      "velden": { "city": "Leiden", "cuisine": "Afghaans", "status": "proberen" },
      "tekst": "Aanrader van Sanne",
      "tags": [],
      "reden": "Plaats + naam herkend; 'Afghaans' is een keuken."
    },
    { "id": "v2", "actie": "nieuw", "itemId": "<bron-aantekening>", "type": "book", "titel": "Klara and the Sun", "velden": { "status": "wil" } },
    { "id": "v3", "actie": "laten", "itemId": "<id>", "reden": "Is 'Sedap' een restaurant of een plant?" }
  ]
}
```

- `actie`: `indelen` (het Inbox-item krijgt een soort en velden), `nieuw` (nieuw item, eventueel uit een
  aantekening), `aanvullen` (bestaand item, gevonden via `zoek: { titel, city }`) of `laten` (blijft in de
  Inbox; `reden` is de vraag).
- `verwijderen`: alleen met `itemId`, naar de prullenbak (terug te zetten). Gebruik het alleen voor een dubbel item of iets
  wat aantoonbaar verkeerd is ingedeeld, altijd met `reden`.
- Dubbel voorkomen: `nieuw`/`indelen` voor iets dat er al staat (zelfde soort, naam en plaats) wordt niet toegepast.
  Gebruik dan `aanvullen`.
- `links`: optioneel `[{ url, titel }]`; elke link wordt één keer als bron bewaard en aan het item gekoppeld.
- `weghalen`: alleen bij `aanvullen`, bijv. `{ "traits": ["terras"] }`: haalt precies die waarden uit een lijstveld (hoofdletters
  maken niet uit). Wordt vóór `velden` toegepast, dus weghalen + opnieuw toevoegen herschikt de volgorde. De app toont het in rood bij
  het voorstel; ongedaan maken zet alles terug.
- **Aanvullen** ververst alleen *opgezochte* velden; `null` maakt een opgezocht veld leeg (bijv. een opgeloste onzekerheid), nooit een eigen veld (cijfers, prijsniveau, Michelin, status zaak, opgezocht op,
  bron, onzeker). Eigen velden (plaats, keuken, adres…) vult het alleen in als ze leeg zijn, of als Claude ze eerder invulde en je
  nog niet op *Gecontroleerd* tikte (dan mag Claude ze verbeteren); kenmerken worden
  aangevuld. Jouw eigen sterren en notities blijven altijd van jou.
- `type` en `velden` moeten voorkomen in het inbox-bestand (`soorten`). Keuzevelden gebruiken de
  waarden uit `opties`. Een onbekend veld of een ongeldige waarde maakt dat ene voorstel ongeldig.
- `titel`, `tekst`, `tags` en `checklist` zijn optioneel. `tekst` vervangt "Mijn notities" (de oude
  versie blijft in de geschiedenis). Tags en checklist worden aangevuld en niet vervangen.
- De app controleert alles en markeert per voorstel: **ok**, **let op** (item is na het delen gewijzigd
  of al ingedeeld; standaard uitgevinkt), **kan niet** (met reden) of **blijft in Inbox**.
- Toegepaste items tonen "Ingevuld door Claude" met de ingevulde velden, tot je op *Gecontroleerd* tikt.
