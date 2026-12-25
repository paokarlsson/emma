# Pluggkort omvårdnad

Konceptapp för den som läser till sjuksköterska: 102 pluggkort om omvårdnad,
med källa till varje svar. Det är en installerbar webbapp utan konton eller
server, och den fungerar offline när den har öppnats en gång.

Appen ligger på <https://paokarlsson.github.io/emma/>.

> **Koncept.** Korten är skrivna med hjälp av AI utifrån öppna källor och är
> inte granskade av någon med vårdkunskap. Ungefär hälften bygger på utdrag ur
> källan. På jobbet gäller alltid arbetsplatsens rutiner.

## Korten

| Korttyp | Vad man gör | Kort |
| --- | --- | --- |
| Ordlista | Ser ett ord eller en förkortning och väljer rätt betydelse | 32 |
| Definition | Läser en beskrivning och väljer rätt begrepp | 28 |
| Sant eller falskt | Avgör om ett påstående stämmer | 42 |

Korten är delade i sju ämnen. Man väljer själv vilka korttyper och ämnen som är
med. Efter varje svar visas rätt svar, en kort förklaring och källan med länk.

Under **Slå upp** finns alla ord och begrepp i en sökbar ordlista. Under
**Källor** står alla källor, hur många kort som bygger på dem och hur mycket av
källan som är läst.

## Kunskapsbanken

Allt underlag ligger i [docs/kunskapsbank.md](docs/kunskapsbank.md): 225 fakta,
57 missuppfattningar, ordlistan, källorna och upplägget för filmserien
*Gun, 82*. Korten är ett urval därifrån. Filen är fristående, så ändringar i den
följer inte med till appen.

## När korten kommer igen

Schemat är detsamma som i pluggkorten i
[Kluriga kartan](https://github.com/paokarlsson/kluriga-kartan). Varje kort
ligger i en låda, 0–6:

| Svar | Vad som händer |
| --- | --- |
| Fel | Låda 0, kortet kommer igen efter 3 andra kort |
| Rätt i låda 0 | Låda 1, kortet kommer en gång till efter 4 andra kort |
| Rätt i låda 1 eller mer | En låda upp, tillbaka om 1, 3, 7, 16 och sedan 35 dagar |

Nya kort kommer i ordning efter nivå, med de enkla och viktiga först. Högst fem
kort är under inlärning samtidigt. Två kort om samma sak hålls isär, för annars
ger det ena bort svaret på det andra. Efter 20 kort blir det en paus.

Framstegen sparas bara i webbläsaren på den egna enheten (localStorage).

## Ändra eller lägga till kort

Allt innehåll ligger i `data/kort.json`, ett kort per rad:

| Fält | Betydelse |
| --- | --- |
| `id` | Fast id. Ändra det inte, då tappar den som pluggar sina framsteg på kortet |
| `typ` | `ord`, `def` eller `sf` |
| `sak` | Vad kortet handlar om. Kort med samma `sak` hålls isär |
| `term`, `text` | Ordet och betydelsen, eller påståendet i `text` |
| `sant` | Om påståendet stämmer (bara `sf`) |
| `mer` | Förklaringen efter svaret |
| `kat`, `niva` | Ämne, och nivå 1–3 där 1 kommer först |
| `kalla`, `plats` | Id på källan, och sida, paragraf eller rubrik i den |
| `grupp` | Felsvaren tas från samma grupp (`ord` och `def`) |
| `ej` | Begrepp som ligger så nära att de inte får vara felsvar |

Kör sedan `npm run build` och `npm test`. Testerna kontrollerar att varje kort
har en källa och exakt ett rätt svar.

## Utveckling

Inga beroenden behövs, bara Node 22 och Python för den lokala servern.

```sh
npm start        # http://localhost:8000
npm test         # tester av korten och schemat
npm run build    # efter ändringar i data/, js/, css/, icons/ eller index.html
```

`npm run build` genererar `precache.js` (listan med filer som sparas för
offline-läge) och skriver versionen i `sw.js`. Båda ska checkas in.

- `js/main.js`: skärmarna och knapparna
- `js/schema.js`: schemat och svarsalternativen, utan DOM
- `js/lagring.js`: sparar framstegen i webbläsaren
- `data/kort.json`: korten och källorna
- `sw.js`: service worker för offline-läge

Workflowen `.github/workflows/pages.yml` testar och publicerar till GitHub Pages
vid push till `main`. Det kräver att **Settings → Pages → Source** står på
**GitHub Actions**.

## Källor och licenser

- Korten är omskrivna i egna ord. Källorna ägs av sina utgivare och är länkade
  från varje kort.
- Typsnitt: [Lilita One](https://fonts.google.com/specimen/Lilita+One) och
  [Nunito](https://fonts.google.com/specimen/Nunito), SIL Open Font License
  (`fonts/OFL-*.txt`).
