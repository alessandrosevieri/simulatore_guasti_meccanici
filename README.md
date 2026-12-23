# Banco diagnosi motore

Simulatore didattico 3D di officina: si apre il cofano, si esplora il vano motore, si seziona il motore e si cercano 19 guasti meccanici con strumenti di misura e scanner diagnostico. Funziona nel browser, su qualsiasi sistema operativo.

Motori: 3 in linea, 4 in linea, V6; benzina o diesel.

## Per il docente: numeri dei casi

Nel menu "Caso" i guasti hanno solo un numero, così gli studenti non leggono la soluzione. I casi 16 e 17 compaiono solo con il diesel.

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

Modalità **Guidata**: mostra l'esito di ogni misura e dà suggerimenti. Modalità **Verifica**: lo studente deve giudicare da solo i valori.

## File

- `js/faults.js`: testi, sintomi, codici e gravità dei guasti. È il file da modificare per correggere i contenuti
- `js/sim.js`: formule fisiche (regime, temperatura, pressione olio, vibrazione, rail)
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
