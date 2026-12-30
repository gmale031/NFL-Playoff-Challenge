# NFL Playoff Challenge – ylläpidon pelaajatilat

Päivitys aiempaan Firebase + Steelers -versioon. Vain src/App.tsx muuttuu.
Ei uusia riippuvuuksia, Firestore-muutoksia tai tietokantamigraatioita.

## Asennus

1. Varmuuskopioi nykyinen src/App.tsx tai tee Git-commit.
2. Pura paketti ja korvaa projektin src/App.tsx paketin samannimisellä tiedostolla.
   Älä korvaa koko src-kansiota. README-update.md ja player-status.patch ovat valinnaisia ohjetiedostoja.
3. Tarkista muutos projektin juurihakemistossa:
   npm run build
   npm test
   npm run lint
4. Julkaise tavalliseen tapaan:
   git add src/App.tsx
   git commit -m "Add round-specific admin player status"
   git push origin main
   Jos oletushaara ei ole main, käytä oman repositoriosi haaraa.
   Tarkista GitHub Actions -> Deploy Vite to GitHub Pages; tarvittaessa Run workflow.

Jos olet muuttanut App.tsx:tä aiemman Steelers-paketin jälkeen, älä korvaa
tiedostoa suoraan. Vaihtoehtoisesti kopioi player-status.patch projektin
juureen ja suorita git apply --check player-status.patch ja, jos tarkistus
onnistuu, git apply player-status.patch. Älä käytä sekä korvausta että patchia.
Jos patch ei sovi, yhdistä muutokset käsin tai pyydä sovitus nykyiseen tiedostoon.

## Käyttö

Hallinta -> valitse kierros -> Kierroksen pelaajat ja tilastot.
- Valkoinen: kierrokselle ei ole tallennettu pelaajamerkintää.
- Vaalea kulta, yksi tarkistusmerkki: pending – lisätty, odottaa tilastoja.
- Vaalea vihreä, kaksi tarkistusmerkkiä: played – tilastot syötetty.
- Vaalea vihreä, kaksi tarkistusmerkkiä ja teksti Ei ottelua: bye – käsitelty,
  mutta tilastoja ei ole syötetty. Laskureissa erotellaan played ja bye.
Laskurit perustuvat valittuun kierrokseen ja pelipaikkasuodatukseen.
Koko kierroksen lisättyjen yhteismäärä näkyy myös suodatettaessa.
Pelaajat ovat nimensä mukaan aakkosjärjestyksessä ja kaikki ovat valittavissa
valitsemalla Kaikki pelipaikat. Hakukenttä hakee myös joukkueen nimellä.
Väri muuttuu olemassa olevan tallennusmekanismin päivityttyä, ei
pelkän lomakkeen muokkauksen perusteella. Pisteet eivät määrittele väriä.

## Tarkistukset

TypeScript/Vite-koonti, 8 pistelaskutestiä ja Oxlint läpäisty.
Paikallisessa selainkokeessa käytettiin vain keinotekoista demoaineistoa:
puuttuva, pending, played (nolla- ja miinuspisteet), bye, laskurit,
aakkosjärjestys, suodatus, kierroskohtaisuus, tallennus ja mobiilinäkymä.
Tuotanto-Firebaseen ei tehty yhteyttä eikä muutoksia. Päivitystä ei ole
julkaistu GitHubiin. Viten aiempi suuren JS-bundlen varoitus säilyy.
