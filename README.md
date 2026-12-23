# Banco diagnosi motore - prototipo didattico

Simulatore didattico di diagnosi guasti meccanici su un motore endotermico a 4 cilindri: 19 scenari di guasto, strumenti di misura manuali (spessimetro, compressimetro, manometro, comparatore) e un modulo di diagnosi strumentale stile scanner professionale (codici guasto + parametri in tempo reale).

## Struttura

- `index.html` — pagina principale
- `css/styles.css` — stili
- `js/app.js` — logica dell'applicazione (dati dei guasti, interazione, scanner diagnostico)

## Pubblicazione su GitHub Pages

Settings -> Pages -> Deploy from a branch -> `main` -> `/ (root)` -> Save.
Con un account GitHub gratuito il repository deve essere pubblico.

## Prova in locale

I moduli JavaScript non partono aprendo il file con doppio clic. Dalla cartella del progetto:

    python3 -m http.server 8000

poi apri http://localhost:8000
