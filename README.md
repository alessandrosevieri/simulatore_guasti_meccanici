# Banco diagnosi officina

Simulatore didattico 3D di officina: si apre il cofano, si esplora il vano motore, si smontano pezzo per pezzo motore, cambio, freni, sospensioni e scarico e si cercano 61 guasti con strumenti di misura e scanner diagnostico. Funziona nel browser, su qualsiasi sistema operativo.

Motori: 3 in linea, 4 in linea, V6; benzina o diesel.
Cambi: manuale 5 marce, doppia frizione (DSG), automatico 6 marce, CVT.
Freni: a disco e a tamburo. Sospensioni: McPherson e quadrilateri. Scarico: benzina (catalizzatore) e diesel (filtro antiparticolato).

## Tastiera

W acceleratore, C frizione (cambio manuale), S freno, 1-5 marce, N folle, A avvia o spegni. I tasti si possono tenere premuti insieme.

## Per il docente: numeri dei casi

Nel menu "Caso" i guasti hanno solo un numero, così gli studenti non leggono la soluzione. I casi 16 e 17 compaiono solo con il diesel.

### Motore

1. Gioco valvole eccessivo
2. Cinghia/catena distribuzione sfasata
3. Tenditore/rullo distribuzione usurato
4. Punterie idrauliche rumorose
5. Segmenti (fasce elastiche) usurati
6. Guarnizione testata compromessa
7. Cilindro rigato / pistone grippato
8. Pompa olio usurata / bassa pressione
9. Filtro olio intasato
10. Bronzine di banco/biella consumate
11. Livello/viscosità olio errati
12. Termostato bloccato chiuso
13. Termostato bloccato aperto
14. Pompa acqua con tenuta/cuscinetto usurati
15. Radiatore otturato internamente
16. Iniettori usurati/gocciolanti
17. Pompa alta pressione in usura
18. Gioco assiale albero motore eccessivo
19. Volano/massa bilanciatrice con gioco o rottura

### Cambio

- C1. Disco frizione usurato (manuale)
- C2. Frizione che non stacca (manuale)
- C3. Sincronizzatore usurato (manuale)
- C4. Cuscinetto dell'albero primario usurato (manuale)
- C5. Forcella usurata: la marcia salta (manuale)
- C6. Dente dell'ingranaggio scheggiato (manuale)
- C7. Livello olio insufficiente (manuale)
- C8. Frizione K1 usurata (marce dispari) (doppia frizione)
- C9. Pressione meccatronica insufficiente (doppia frizione)
- C10. Pacco C usurato (seconda e sesta) (automatico)
- C11. Frizione di blocco del convertitore usurata (automatico)
- C12. Pressione di linea bassa (automatico)
- C13. Cinghia e pulegge usurate (CVT)
- C14. Regolazione del rapporto bloccata (CVT)

### Freni

- F1. Pastiglie consumate fino al metallo (disco)
- F2. Disco deformato (disco)
- F3. Pinza bloccata sulle guide (disco)
- F4. Aria nell'impianto idraulico (disco, tamburo)
- F5. Liquido freni vecchio e umido (disco)
- F6. Servofreno senza depressione (disco, tamburo)
- F7. Sensore ABS danneggiato (disco)
- F8. Cilindretto che perde (tamburo)
- F9. Ganasce consumate (tamburo)
- F10. Cavo del freno a mano allentato (tamburo)
- F11. Tamburo ovalizzato (tamburo)

### Sospensioni

- S1. Ammortizzatore scarico (McPherson, quadrilateri)
- S2. Molla rotta (McPherson, quadrilateri)
- S3. Testina del braccio usurata (McPherson, quadrilateri)
- S4. Boccole del braccio lacerate (McPherson, quadrilateri)
- S5. Cuscinetto ruota usurato (McPherson, quadrilateri)
- S6. Bieletta della barra usurata (McPherson, quadrilateri)
- S7. Convergenza fuori registro (McPherson, quadrilateri)
- S8. Cuffia del semiasse rotta (McPherson, quadrilateri)

### Scarico

- X1. Catalizzatore inefficiente (benzina)
- X2. Catalizzatore ostruito (benzina)
- X3. Sonda lambda pigra (benzina)
- X4. Filtro antiparticolato intasato (diesel)
- X5. Sensore di pressione del filtro guasto (diesel)
- X6. Tubo flessibile rotto (benzina, diesel)
- X7. Silenziatore forato (benzina, diesel)
- X8. Supporto in gomma rotto (benzina, diesel)
- X9. Paracalore allentato (benzina, diesel)

Modalità **Guidata**: mostra l'esito di ogni misura e dà suggerimenti. Modalità **Verifica**: lo studente deve giudicare da solo i valori.

## File

- `js/faults.js`: testi, sintomi, codici e gravità dei guasti. È il file da modificare per correggere i contenuti
- `js/sim.js`: formule fisiche (regime, temperatura, pressione olio, vibrazione, rail)
- `js/gearfaults.js`, `js/gearsim.js`, `js/gearbox3d.js`: guasti, fisica e grafica dei cambi
- `js/chassisfaults.js`, `js/chassissim.js`, `js/chassis3d.js`: guasti, fisica e grafica di freni, sospensioni e scarico
- `js/cases.js`: adatta il guasto al motore scelto
- `js/engine3d.js`, `js/car3d.js`, `js/scene3d.js`, `js/materials.js`: grafica 3D
- `js/engine-worklet.js`, `js/sound.js`: suono sintetizzato
- `js/app.js`: interfaccia
- `js/vendor/`: libreria Three.js (licenza MIT), inclusa per funzionare senza internet

## Pubblicazione su GitHub Pages

Settings -> Pages -> Deploy from a branch -> `main` -> `/ (root)` -> Save.
Con un account GitHub gratuito il repository deve essere pubblico.

## Prova in locale

Non basta il doppio clic su `index.html`. Dalla cartella del progetto:

    python3 -m http.server 8000

poi apri http://localhost:8000
