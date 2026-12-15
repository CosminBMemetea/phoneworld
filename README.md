# MFI SmartZone

Site static pentru magazinul MFI SmartZone din Oradea. `index.html` stă în rădăcina proiectului, împreună cu `css`, `js`, `fonts` și `assets`. Nu există pas de build.

## Ce conține pagina

- **Hero 3D** (`js/hero3d.js`): un telefon randat cu Three.js, sub reflector. Ecranul arată ora exactă din Oradea și dacă magazinul e deschis acum. La derulare, telefonul se întoarce cu ecranul spre tine.
- **Vitrina** (`js/wheel.js`): telefoanele stau pe o roată ca un cadran de ceas, cu fișa tehnică alături. Pe desktop roata se rotește când derulezi. Se poate și trage de ea, iar săgețile și tastatura merg și ele. Pe telefon se glisează. Butonul „Surprinde-mă” învârte roata și alege un telefon la întâmplare. Cursorul „Buget” arată ce se încadrează în suma aleasă.
- Restul paginii (`js/main.js`, `css/styles.css`): servicii, recenzii, întrebări, contact, programul live.

## Cum schimbi stocul

Fiecare telefon este un `<li class="wi">` în `index.html`, în secțiunea `#produse`. Fișa din dreapta se construiește din atributele `data-*`:

| Atribut | Exemplu | Obligatoriu |
| --- | --- | --- |
| `data-brand` | `Apple`, `Samsung` | da |
| `data-model` | `iPhone 17 Pro` | da |
| `data-color` | `Deep Blue` | da |
| `data-cond` | `new` sau `used` | da |
| `data-badge` | `Second-hand`, `Nou · sigilat`, `Oferta săptămânii` | da |
| `data-price` | `4850` (lei, fără punct) | da |
| `data-storage` | `256GB` | da |
| `data-ram` | `12GB` | nu |
| `data-battery` | `95` (procente) | nu, lipsește la telefoanele noi |
| `data-cycles` | `294` | nu |
| `data-sim` | `fizic` | nu |
| `data-warranty` | `12` (luni) | da |
| `data-glow` | `#4466b3`, culoarea luminii din jurul roții | nu |
| `data-code` | `MFI-S25U-256-BLK` | nu |
| `data-wa` | linkul WhatsApp cu mesajul precompletat | da |

În interiorul `<li>` actualizează și poza (`<picture>`) și textul din `.wi-info`. Textul acela se vede când JavaScript e oprit și îl citesc motoarele de căutare. Roata se adaptează singură la numărul de telefoane.

Oferta din hero (`.hero-offer`) și notificarea de pe ecranul telefonului 3D (`drawScreen` în `js/hero3d.js`) sunt scrise de mână. Schimbă-le odată cu oferta săptămânii.

## Vercel

Importă repo-ul. Framework: **Other**. Lasă build command gol și output directory gol (rădăcina). Vercel servește fișierele așa cum sunt.

## Hostinger

Arhiva `mfi-smartzone-site.zip` se urcă în `public_html`. `index.html` este la rădăcina arhivei.

Fotografiile, fonturile și bibliotecile (GSAP, ScrollTrigger, Lenis, Three.js) sunt locale. Harta este un iframe OpenStreetMap. WhatsApp, telefonul și Google Maps sunt linkuri externe.
