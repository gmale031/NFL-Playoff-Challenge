# NFL Playoff Challenge – Firebase-versio

Tämä versio korvaa aiemman Express-, MariaDB-, Prisma- ja Docker-ratkaisun Firebase Authenticationilla ja Cloud Firestorella. React, TypeScript, Vite, Material UI, GitHub Pages ja Excelin pistelaskenta säilyvät.

**Erillistä verkkopalvelinta tai omaa tietokantapalvelinta ei tarvita.** Kaikki kirjautuneet kilpailun jäsenet käyttävät samaa pilvitietokantaa. Firestoren reaaliaikaiset kuuntelijat päivittävät joukkueet, tilastot ja pistetilanteen eri laitteille.

## 1. Paikallinen demo

Edellytys: Node.js 24 LTS (npm mukana). Avaa projektikansio VS Codessa.

```bash
npm ci
npm run dev
```

Avaa terminaalin ilmoittama osoite. Jos Firebase-asetuksia ei määritetä, sovellus käynnistyy demotilaan. Demo käyttää aiempaa anonymisoitua 2026 Excel-aineistoa ja tallentaa muutokset vain selaimeen. Demotietoja ei siirretä tuotantotietokantaan. Kaikki kierrokset ovat demossa muokattavissa, ja hallinta näkyy demokäyttäjälle.

## 2. Luo tai valitse Firebase-projekti

1. Avaa [Firebase Console](https://console.firebase.google.com/) ja luo projekti (esim. `nfl-playoff-challenge`). Voit halutessasi käyttää olemassa olevaa projektia, mutta **tälle kilpailulle kannattaa luoda oma projekti**, ettei muiden sovellusten tietokantasääntöihin tule vaikutuksia.
2. Build / Authentication → Get started → Sign-in method: ota Email/Password käyttöön.
3. Build / Firestore Database → Create database: valitse Cloud Firestore Standard edition, Native mode ja sijainti Euroopasta. Älä käytä julkista testitilaa. Valitse tietokantasijainti harkiten.
4. Project settings → General → Your apps → Add app → Web (`</>`). Firebase Hostingia ei tässä tarvita, koska käyttöliittymä julkaistaan GitHub Pagesissa.
5. Kopioi Firebase Web -asetukset: apiKey, authDomain, projectId, appId.

Kopioi projektin `.env.example` tiedostoksi `.env.local` ja täytä arvot:

```dotenv
VITE_FIREBASE_API_KEY=oma-apiKey
VITE_FIREBASE_AUTH_DOMAIN=oma-projekti.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=oma-projekti
VITE_FIREBASE_APP_ID=oma-appId
```

Nämä ovat Firebase Web -sovelluksen julkisia tunnisteita, eivät palvelutilin salaisuuksia. Tietojen suojaus perustuu Authenticationiin ja Security Rules -sääntöihin. **Älä koskaan lisää service account -avaimia, ylläpitäjäsalasanoja tai kutsukoodia Vite-muuttujiin tai GitHubiin.**

Tietokannan käyttöön riittää Firestoren maksuton käyttökiintiö niin kauan kuin käyttö pysyy sen sisällä; seuraa Usage-näkymää. Maksullista palvelinta ei tarvita. Tarkista käyttörajoitukset ja kustannukset [Firebase-hinnastosta](https://firebase.google.com/pricing).

## 3. Julkaise Firestore-säännöt ennen oikeiden tietojen tallennusta

Projektissa on valmis `firestore.rules`, joka on testattu Firebase Emulator Suitella. Sääntöjen asentaminen on pakollista.

CLI:ssä:

```bash
npx firebase login
npx firebase deploy --only firestore:rules --project OMA_FIREBASE_PROJECT_ID
```

Varmista projektin tunniste ennen julkaisua. Tämä korvaa valitun tietokannan nykyiset säännöt, joten älä aja komentoa aiemman muun sovelluksen projektia vasten. Vaihtoehtoisesti avaa Firestore Database → Rules, kopioi `firestore.rules` ja paina Publish.

Säännöt sulkevat tietokannan kirjautumattomilta:
- Kutsukoodi vaaditaan kilpailujäsenyyteen. Pelkkä Firebase Authentication -tunnus ei anna oikeutta lukea tai muuttaa kilpailudataa.
- Käyttäjä saa muuttaa vain omaa kokoonpanoaan valinta-aikana.
- Pelaajan on kuuluttava kierroksen valintalistaan ja oikealle pelipaikalle. Sama pelaaja ei voi olla joukkueessa kahdesti.
- Toisten joukkueiden valinnat näkyvät vasta kierroksen lukkiuduttua. Lukitus tarkistetaan Firestoren palvelimen kellosta. Lukittua tai päättynyttä kierrosta ei avata vahingossa uudelleen.
- Tilastoja, pelaajia ja kierroksia saa kirjoittaa vain ylläpitäjä.
- Pistekenttiä ei tallenneta käyttäjien muokattaviksi. Käyttöliittymä laskee ne samoista julkaistuista tilastoista, kokoonpanoista ja Excelin säännöistä.
- Julkisessa kilpailijaprofiilissa on vain näyttönimi. Sähköposti on Firebase Authenticationissa, ei kilpailun profiilikokoelmassa.

## 4. Kutsukoodi ja ylläpitäjä

### Kutsukoodin luominen

Luo Firebase Console → Firestore Database → Data:
- Collection ID: `invites`.
- Document ID: satunnainen 16–128 merkin merkkijono (kirjaimet, numerot, _ ja -). Esimerkiksi generoi se omalla koneellasi:
  ```bash
  node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
  ```
- Field: `enabled`, type: boolean, value: true.

Jaa koodi vain kilpailun osallistujille. Sen voi ottaa pois käytöstä muuttamalla enabled falseksi. Tämä estää uudet liittymiset kyseisellä koodilla, mutta ei poista nykyisiä osallistujia. Älä käytä yllä olevaa esimerkkiä varsinaisena kutsukoodina.

### Ylläpitäjä

1. Käynnistä sivusto Firebase-asetuksilla: `npm run dev`. Kehitysympäristöön voi tarvittaessa lisätä Authenticationin Authorized domains -kohtaan localhostin tai 127.0.0.1:n; käytä mieluiten erillistä kehitysprojektia.
2. Luo oma käyttäjätunnus sähköpostilla ja salasanalla.
3. Syötä näyttönimesi ja juuri luotu kutsukoodi.
4. Firebase Console → Authentication → Users → kopioi oman käyttäjäsi **UID**.
5. Firestore Database → Data: luo Collection ID `admins`, Document ID täsmälleen oma UID ja field `enabled` (boolean) = true.
6. Päivitä sivu tarvittaessa. Vasemmalle ilmestyy Hallinta.
7. Luo ja avaa kierrokset hallintasivulta. Tyhjään tietokantaan ei tarvitse luoda kierrosdokumentteja käsin: sovellus näyttää neljä valmistelussa olevaa kierrosta ja ylläpitäjä voi tallentaa ne.

Ylläpitäjäoikeus annetaan vain Firebase Consolesta, ei julkisesta verkkosivustosta. Uudet osallistujat luovat oman sähköpostitunnuksensa ja liittyvät samalla kutsukoodilla. Käyttäjä voi palauttaa salasanan Authenticationin sähköpostitoiminnolla.

## 5. Ylläpitäjän työnkulku

1. Hallinta → Lisää pelaaja: nimi, NFL-joukkue, positio. Lisää sama henkilö vain kerran; tunniste säilyy kertoimen laskennassa. 
2. Valitse kierros. Valitse pelaaja olemassa olevasta luettelosta ja tallenna kierroslistalle tilassa Odottaa. Jos halutaan sallia bye-pelaaja, merkitse hänet Ei ottelua.
3. Aseta kierroksen avautumis- ja sulkeutumisaika ja tilaksi Avoinna. Avaa kierrokset järjestyksessä ja lukitse ennen otteluiden alkua. Lukituksen jälkeen muiden valinnat näkyvät automaattisesti ja osallistujien muokkaus estetään palvelimen säännöissä.
4. Kirjaa toteutuneet tilastot kierroksen pelipaikkojen kenttiin (myös nollat). Pisteet päivittyvät automaattisesti kaikille kirjautuneille. Kun tulokset on syötetty, aseta kierros Päättynyt.
5. Sovellus on tarkoitettu yhdelle kilpailulle ja neljälle kierrokselle. Uusi kausi kannattaa aloittaa uudessa Firebase-projektissa tai suunnitella monikausituki ennen vanhojen tietojen poistamista.

Automaattinen NFL-tilastorajapinta ei sisälly vielä tähän versioon. Tilastot syötetään hallinnan kautta. Myöhemmin voidaan käyttää esimerkiksi ajastettua Cloud Functionia tai ulkoisen tiedontarjoajan turvallista palvelinintegraatiota. API-avaimen ei pidä päätyä selaimeen; palveluita varten voi tarvita maksullisen Firebase-paketin.

Pistelaskenta on `shared/domain.ts`:ssä. 1 QB, 2 RB, 3 WR, 1 TE, 1 K, 1 DEF. Pistekerroin nousee peräkkäisillä kierroksilla 1×–4×, ja katkeaa kun pelaaja jää pois yhdeltä kierrokselta. Bye-pelaajan pisteet ovat nolla; valinta voi säilyttää kerroinputken. Negatiiviset/desimaalipisteet sallitaan. Puuttuva tulos ei ole nolla. Historiallisessa demossa Wild Cardin Josh Allenin kaksi juoksu-TD:tä on laskettu kaikille sääntöjen mukaan, toisin kuin Excelissä kahdella osallistujalla; +12 kummallekin.

## 6. GitHub Pages

Luo repository (esim. `nfl-playoff-challenge`) ja kopioi projektin sisältö sinne. Pidä .env.local, kutsukoodi ja palvelutilin avaimet poissa GitHubista.

```bash
git init
git add .
git commit -m "NFL Playoff Challenge Firebase"
git branch -M main
git remote add origin https://github.com/OMA-TUNNUS/nfl-playoff-challenge.git
git push -u origin main
```

1. GitHub repository → Settings → Pages → Source: GitHub Actions.
2. Settings → Secrets and variables → Actions → Variables: lisää neljä muuttujaa, joiden nimet ovat VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID, VITE_FIREBASE_APP_ID. Arvot samat kuin .env.local.
3. Firebase Console → Authentication → Settings → Authorized domains → Add domain: `OMA-TUNNUS.github.io` (pelkkä verkkotunnus, ei repositoryn polkua).
4. Firestore-sääntöjen julkaisun jälkeen käynnistä GitHub Actions -työnkulku Deploy Vite to GitHub Pages (push tai Run workflow).
5. Avaa GitHub Pagesin antama osoite. Jos yhtään Firebase-muuttujaa ei ole annettu, näytetään demo; jos osa asetuksista puuttuu, sivusto kertoo puuttuvasta määrityksestä.

Testaa ennen oikeaa kilpailua kahdella erillisellä käyttäjällä ja selaimella. Varmista, että molemmat näkevät samat tilastot, ennen lukitusta toisen valinnat pysyvät piilossa ja määräajan jälkeen ne tulevat näkyviin. Käytä testiympäristöä, jotta testitietoja ei tarvitse poistaa tuotannosta.

## 7. Firestore-tietorakenne

| Polku | Sisältö |
|---|---|
| invites/{code} | Kutsukoodi, enabled |
| memberships/{uid} | Jäsenyys, yksityinen |
| profiles/{uid} | Näyttönimi, näkyy kilpailun jäsenille |
| admins/{uid} | Ylläpitäjäoikeus, enabled |
| players/{id} | Nimi, joukkue, positio |
| rounds/{round} | Tila ja avaus-/lukitusaika |
| rounds/{round}/catalog/positions | Kierroksen pelaajatunnisteet ja positiot |
| rounds/{round}/entries/{playerId} | Tilastot ja tila (pending/played/bye) |
| rounds/{round}/lineups/{uid} | Yhdeksän pelaajatunnistetta, tallennusaika |

Katalogi ja pelaajan kierroskohtainen tilastodokumentti kirjoitetaan samassa atomisessa batch-operaatiossa. Firestore Rules tarkistaa yhdeksän paikkaa katalogista ja jäsenyyden. Tuloksia ei lasketa talteen muokattaviksi pistekentiksi. Reaaliaikaiset kuuntelut lukevat kokoonpanot vain sallitussa laajuudessa: ennen lukkoa oman dokumentin, sen jälkeen koko kierroksen julkaistut kokoonpanot.

## 8. Testaus

```bash
npm test          # Excelin pisteytys ja joukkuevalidointi
npm run lint
npm run build
npm run test:rules # Firebase Emulator Suite, vaatii JDK 21 tai uudemman (Java 25 suositeltu pitkällä aikavälillä)
```

Emulaattorin testi käyttää demo-nfl-playoff-projektitunnusta, eikä se koske oikeaan Firebase-projektiin. Testit kattavat jäsenyyden, käyttöoikeudet, väärän kutsukoodin, valintojen validoinnin, ennen/jälkeen lukituksen näkymisen, määräajan sekä ylläpidon tilastosyötön. Käyttöönottovaiheessa testaa lisäksi Auth-kirjautuminen, kutsukoodilla liittyminen, salasanan palautus sekä data kahdessa erillisessä selaimessa oikean Firebase-projektin asetuksilla. Projekti ei ole vielä liitetty käyttäjän Firebase-tiliin eikä GitHub Pagesiin.

Dokumentaatio: [Firebase Authentication](https://firebase.google.com/docs/auth/web/password-auth), [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/rules-conditions), [Firestore reaaliaikaiset kuuntelut](https://firebase.google.com/docs/firestore/query-data/listen).
