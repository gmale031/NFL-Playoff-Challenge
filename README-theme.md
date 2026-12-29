# NFL Playoff Challenge – Steelers-henkinen teemapäivitys

Teema muuttaa vain aiemmin toimitetun Firebase-version käyttöliittymän värejä ja typografiaa. Logot, ikonit, käyttöliittymän rakenne, tietokanta, kirjautuminen sekä Excelin pisteytys säilyvät.

- Kultainen #FFB612, hiilenmusta #161616 ja vaalea #F4F3EF.
- Barlow Condensed otsikoihin ja suurimpiin pistelukuihin; normaali käyttöliittymäfontti säilyy muualla.
- Fonttitiedostot ovat paikallisia, SIL Open Font License -lisenssillä (src/fonts/OFL-Barlow.txt).
- Virheiden ja onnistumisten tilavärit säilyvät.

## Päivitä olemassa oleva projekti turvallisesti

Suositeltu tapa: pura paketin sisältö väliaikaiseen kansioon, kopioi `steelers-theme.patch` nykyisen Git-repositoryn juureen ja avaa VS Codessa terminaali projektikansiossa. Tarkista ensin, että nykyiset muutoksesi ovat tallessa Gitissä.

```bash
git apply --check steelers-theme.patch
git apply steelers-theme.patch
```

Ensimmäinen komento ei muuta mitään. Jos se ilmoittaa konfliktista, älä pakota päivitystä äläkä korvaa omia muutoksia: patch on tehty keskustelussa aiemmin luotuun Firebase-versioon. Voit toimittaa nykyiset App.tsx-, main.tsx-, style.css- ja index.html-tiedostosi erillistä sovitusta varten.

Jos et ole muokannut projektia aiemmin, vaihtoehtoisesti voit kopioida tämän ZIP:n index.html- ja src-kansion tiedostot suoraan projektin vastaaviin sijainteihin. Muista fonttikansio kokonaisuudessaan.

## Tarkista ja julkaise

```bash
npm run dev
npm run build
git add index.html src/App.tsx src/main.tsx src/style.css src/fonts
git commit -m "Update Steelers inspired black and gold theme"
git push origin main
```

Poista tai jätä commitin ulkopuolelle pelkkä `steelers-theme.patch` ja tämä ohje. GitHub Actions julkaisee päivityksen main-haarasta automaattisesti. Firebase-määrityksiä tai Firestore-sääntöjä ei tarvitse julkaista uudelleen. Älä korvaa .env.local-tiedostoa.

Päivityksen sisältö: neljä käyttöliittymään liittyvää tiedostoa ja kaksi fonttia sekä niiden lisenssi. Ei muutoksia firebase.ts:ään, tietokannan sääntöihin, workflow'hun tai domain.ts:n pisteytykseen. TypeScript-tuotantobuild, Oxlint ja kaikki kahdeksan pistelaskutestiä onnistuivat; demon viisi näkymää avattiin Chromiumissa ja mobiilileveys tarkistettiin 390 px:llä. Julkaistuun GitHub-repositoryyn ei ole tehty muutoksia.
