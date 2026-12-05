# DESIGN — Bijdehand

Status: **[Gebouwd]** tenzij anders vermeld. De tokens staan bovenaan `src/styles.css`.

## Principes

1. **Mobiel eerst, één hand.** Ontwerp en test op 360–412 px. Grotere schermen voegen ruimte toe,
   maar geen ander gedrag.
2. **Opslaan in één tik.** Een ronde toevoegknop rechtsonder, op elk scherm. Een soort kiezen is optioneel;
   zonder soort gaat het naar de Inbox en deelt Claude het op dinsdag in.
3. **Rustig.** Warme, neutrale kleuren, veel witruimte en geen statistieken of decoratie die de inhoud
   verdringt.
4. **Eerlijk.** Wat nog niet werkt, staat er niet. Beperkingen worden kort benoemd: bij herinneringen,
   bronnen, zoeken en onder "Wat nog niet kan" in Instellingen.
5. **Vergevingsgezind.** Ongedaan maken via een melding in plaats van bevestigingsvragen. Een
   bevestiging is er alleen bij onomkeerbare acties (definitief verwijderen, alles vervangen).

## Visuele stijl

- **Stijl B · strak en modern (D35):** lichte basis `--bg #f1f2ee`, witte vlakken zonder rand, donkere tekst `#151a17`.
  Gekozen uit twee richtingen (ontwerp *Bijdehand – twee stijlrichtingen*). Donkergroen `--brand #2f4a3e` en mosterd `#f0c95a`
  blijven het merk (Inbox-blok, plusknop).
- **Lettertype:** *Plus Jakarta Sans* (variabel), meegeleverd in de app (`@fontsource-variable/plus-jakarta-sans`), dus offline en
  zonder Google. Titels 28–34 px extra vet met iets krappe letterafstand; groepskoppen 13 px hoofdletters, gedempt.
- **Kleur per soort:** elke soort heeft een eigen kleur (`typeColor` in `src/components/ui.tsx`): restaurants terracotta, recepten
  oker, uitjes groen, dates roze, boeken paars, albums blauw, congressen leisteen, kleding petrol, paklijst olijf. Het icoon staat wit
  op een vierkant in die kleur; je cijfer bij plekken staat in een blokje in die kleur, het hartje ook.
- **Kop van hoofdschermen:** geen gekleurd vlak meer. Eén rij met terug en ronde witte knoppen, daaronder het icoon van de soort,
  de titel en een gedempte ondertitel. Het blok met de bediening (filters, zoeken) plakt bovenaan tijdens scrollen. Detailschermen,
  Instellingen, Zoeken en Prullenbak houden een lichte kopbalk.
- **Lijsten:** één witte kaart per groep (bijv. per plaats) met dunne scheidingslijnen, in plaats van losse kaarten met rand en schaduw.
- **Statusbalk:** in de achtergrondkleur `#f1f2ee` (`meta theme-color` en `theme_color` in het manifest; een geïnstalleerde app
  neemt de manifestkleur pas over na opnieuw installeren). Alleen een licht thema: geen donkere modus.
- **Vormen:** afgeronde hoeken 18 px (kaarten) en 12 px (velden), keuzeschakelaar als grijze baan met wit actief vak,
  chips pilvormig (actief zwart). Plusknop rond, 56 px, zwart met mosterd plus.
- **Contrast:** gericht op WCAG AA; status wordt nooit alleen met kleur aangeduid (er staat altijd tekst bij).

## Aanraakvlakken en invoer

- Alle knoppen, links en velden zijn minstens **44 × 44 CSS-pixels**. De e2e-test controleert dit
  op elk hoofdscherm. De enige uitzondering is een tekstlink binnen een zin.
- Passende mobiele toetsenborden: `inputMode="url"` voor links, `decimal` voor bedragen, `numeric` voor
  aantallen, `type="date"` voor datums, plus `enterKeyHint`.
- Formulieren tonen standaard alleen de belangrijkste velden; de rest zit achter "Meer velden (n)".
- Selecties met weinig opties zijn chips, beoordeling met 5 grote sterren, ja/nee met een schakelaar.
- Er zijn geen tabellen en er is nergens horizontaal scrollen; de e2e-test controleert dit.

## Navigatie — **[Gebouwd]** (D15)

Er is **geen navigatiebalk**. Op verzoek van de eigenaar zijn er drie onderdelen: **Verzamelingen** (het enige
hoofdscherm, ook startpagina en `start_url`), **Instellingen** (tandwiel rechtsboven op het hoofdscherm) en
**Toevoegen** (D29: alleen tekst, geen keuze link/checklist; een link via het deelmenu krijgt nog wel linkvelden; alles gaat naar de Inbox; de gekozen soort is een wens voor Claude, plus een optioneel veld *Tip voor Claude*; je tekst blijft heel) (ronde knop rechtsonder, 56 px; niet op de restaurantschermen — restaurants komen via de Inbox en Claude).

| Breedte | Indeling |
|---|---|
| < 900 px | Inhoud over de volle breedte; ronde knop rechtsonder boven de veilige zone |
| ≥ 900 px | Inhoud max. 720 px breed in het midden, knop rechtsonder naast de inhoud; sheets als gecentreerde dialoog |

- **Terugknop (Android):** sluit eerst een open sheet, gaat daarna terug; op het hoofdscherm sluit hij de app.
- Toevoegen vanuit een verzameling kiest die soort alvast en opent na opslaan het detail.
- **Zoeken** zit alleen nog als vergrootglas bovenaan een verzameling (zoekt binnen die soort).
- Vandaag en de lijst Bronnen bestaan niet meer. Een link zonder soort wordt een item in de Inbox met die link erbij;
  dezelfde link opnieuw bewaren maakt geen dubbel item maar verwijst naar het bestaande.
- De Prullenbak is bereikbaar via Instellingen (en onderaan het hoofdscherm als er iets in ligt).

## Hoofdscherm

- **Kop** (D35): datum in donkergroen, daaronder **Bijdehand** groot, rechts het tandwiel.
- **Inbox** als donkergroen blok met het aantal groot in mosterd, alleen als er iets in staat.
- **Soorten** als lijst per groep (*Inspiratie*, *Praktisch*): gekleurd icoon, naam, aantal; alleen soorten waar iets in zit, grootste eerst.
- Lege soorten staan er niet. Bij *Soort kiezen* (Toevoegen) staan eerst de soorten die je gebruikt; de rest ingeklapt
  onder **Andere soorten**.
- **Statusregel** synchronisatie: "Laatst ingelezen <tijd> · Claude deelt elke dinsdag in" (wanneer de app voor het laatst voorstellen van Claude verwerkte; nog nooit: "Nog niets ingelezen"; het laatste synchroniseren staat in Instellingen); rood bij een fout; zonder
  koppeling "Alleen op dit toestel bewaard · GitHub koppelen".

## Schermhiërarchie

```text
Verzamelingen (start) ── Inbox ── item
              ├─ Instellingen ── Prullenbak
              └─ Soort (filters, groepering per soort; zoeken binnen de soort) ── item (detail = bewerken)
                                                                                 └─ bron (via de links van een item)
Toevoegen = bottom sheet boven het huidige scherm (ronde knop rechtsonder)
```

**[Gebouwd]** Restaurants, uitjes en dates hebben een **eigen, sober detail** (`compactDetail`, `src/screens/PlaceDetail.tsx`; D26), belangrijkste eerst:

1. **Kop:** naam (groot, bewerkbaar), **hartje** (favoriet, aan/uit) en rechts **Mijn cijfer** als groot vak (1–10, één decimaal, komma of punt; "–" = nog niet geweest; ongeldige invoer krijgt een melding en wordt niet bewaard).
2. **Plaats · keuken** in één regel, daaronder de **labels** als kleine, niet-klikbare chips.
3. **Website** en **Route** naast elkaar (Route = Google Maps-zoeklink op naam + adres of plaats; gewone link, geen sleutel).
4. **Samenvatting** ingekort tot 3 regels met "Meer lezen", en "Door Claude geschreven · datum".
5. **Mijn notities.**
6. **Gegevens bewerken** (ingeklapt): plaats, keuken, labels, adres (en favoriete gerechten als die er zijn).
7. **Restaurant verwijderen** (rode tekstknop): naar de prullenbak, met *Ongedaan maken*.

Geen soortkeuze bovenaan (wel in menu ⋮), geen Claude-melding, opgezochte cijfers, checklist, links, tags, eerdere versies of metadata.
Bij andere soorten is de melding "Ingevuld door Claude" één regel; "Wat?" toont welke velden.

Het detailscherm (andere soorten) toont van boven naar beneden: soortkeuze, titel, soortspecifieke actie (bijv.
"Vandaag verzorgd"), velden, checklist, mijn notities, links en
verbanden, tags, eerdere versies en metadata.

## Weergave per soort

| Soort | Lijstweergave |
|---|---|
| Paklijst | Er is **één** paklijst (D23): de regel op het hoofdscherm opent hem meteen, zonder tussenscherm; is er nog geen, dan een knop *Paklijst maken*. Geen ronde +; Toevoegen met soort Paklijst vult de bestaande lijst aan (dubbele punten overgeslagen). Detail: kop met de naam; daaronder plakt *N van M ingepakt* met voortgangsbalk en **Alles uitvinken** (met *Ongedaan maken*); de checklist als één kaart; daaronder notities. Een geplakte lijst met meerdere regels wordt per regel een punt, ook bij Toevoegen (D22) |
| Restaurants, Uitjes, Dates | Eigen scherm per soort, één bestand voor alle drie (`src/screens/Places.tsx`, D26). Eén filterrij **Alle · Nog niet · Geweest** (afgeleid van je cijfer); labelfilter via de filterknop in de kopbalk (sheet met labels; actief filter als chip met ✕, stip op de knop). Kop met *N plekken · N geweest* en de knoppen zoeken en kaart; het filterblok plakt bovenaan: *Alle 30 · Nog niet 15 · Geweest 15* met rechts de labelfilterknop. Per plaats een kop in kleine hoofdletters (*UTRECHT · 26*), grootste plaats eerst, daaronder één kaart met per plek een regel: de **naam**, daaronder de eerste drie labels (*Fine dining, frans, michelinster*; zie `INDELEN.md`); rechts **hartje** en **je cijfer** in een blokje in de kleur van de soort, of niets als je er nog niet was. Filter (kopbalk): labels, ook "fine dining". Volgorde: favorieten, dan cijfer hoog → laag, dan nog niet geweest (op naam). **Kaart** via het kaarticoon (D16): start ingezoomd op de plaats met de meeste restaurants; alle punten rond, gevuld met cijfer = geweest, open = nog niet, met uitleg onder de kaart; tik → popup met *Openen*; knop *Waar ben ik*; daaronder "N zonder locatie" |
| Albums | Kop (*8 albums · 2 geluisterd*), plakkend filter **Alle · Nog niet · Geluisterd** met aantallen, één kaart met regels (titel vet, *artiest · status*) |
| Recepten (D34) | Kop (*N recepten*, + rechtsboven), plakkend blok met alleen zoeken (op naam, ingrediënt of label; labels zelf staan niet in de lijst); altijd A–Z, geen sorteerkeuze; één kaart met regels: emoji, naam, sterren · tijd. Detail: kopbalk *Recept* met potlood; daaronder een vlak in de kleur van de soort met de grote titel en één rij: kleine sterren (tik = venster *Waardering* met grote sterren), bereidingstijd en een rond bronknopje (opent de bron). Geen labels en geen *gemaakt* (de velden blijven bewaard). Daaronder twee tabbladen **Ingrediënten · Bereiding** (wisselen met tikken of horizontaal vegen over de inhoud; korte schuifanimatie, uit bij *minder beweging*): Ingrediënten = porties −/+, kopieerknop en afvinken als checklist-kaart; Bereiding = genummerde stappen als checklist-kaart met timer onder de stap, daaronder *Mijn notities* (alleen op dit tabblad). Loopt er een timer, dan staat de resterende tijd in het tabblad *Bereiding*. Afvinken en timers blijven bij wisselen staan. Verwijderen staat alleen in het bewerkvenster (potlood) |
| Inbox | Kop (*N nog in te delen*), één kaart met regels |

Filterchips voor een status zonder items worden verborgen.

Te laat staat in rood en vandaag in accentkleur, steeds met tekst ("2 dagen te laat").

## Feedback

- Melding (toast) onderaan bij bewaren, indelen, verwijderen en afronden, meestal met
  "Ongedaan maken" of "Openen". Is er een sheet open, dan verschijnt de melding bovenaan.
- Opslagstatus in de kopbalk van detailschermen.
- Afvinken geeft direct visuele bevestiging (groen vinkje, doorgestreept, teller "x van y").

## Herbruikbare componenten (`src/components`)

| Component | Doel |
|---|---|
| `TopBar` | Titel, terugknop, acties; sticky |
| `Sheet` | Bottom sheet / dialoog, sluit met terugknop, Escape of tik buiten |
| `ConfirmDialog` | Alleen voor onomkeerbare acties |
| `ItemCard`, `SourceCard` | Compacte kaart met samenvatting per soort en snelle actie |
| `TypeIcon`, `TypePicker` | Soorticoon (kleur per soort) en keuzescherm per groep |
| `FieldsEditor` / `FieldEditor` | Typespecifieke velden met autosave; lijstveld (kenmerken) als chips met max. 6 suggesties |
| `ProposalsSheet` | Voorstellen van Claude: per voorstel aan/uit, status (ok / let op / kan niet / blijft in Inbox), reden van Claude |
| `PasteSheet` | Lijst plakken met live voorbeeld, duplicaten grijs en overgeslagen |
| `ChecklistEditor` | Afvinken, toevoegen, tekst wijzigen, verwijderen, alles weer open |
| `LinksSection`, `LinkPicker` | Bronnen en items koppelen/ontkoppelen |
| `TagEditor`, `HistorySection`, `SaveStatus` | Tags, eerdere versies, opslagstatus |
| `Segmented`, `ChipGroup`, `AutoText`, `Empty`, `Section`, `Stars` | Basisbouwstenen |

## Later — **[Gewenst]**

Lijst en detail naast elkaar op desktop, toetsenbordsneltoetsen (nu alleen Ctrl/Cmd+Enter om te
bewaren), spraak- en afbeeldingsinvoer.
