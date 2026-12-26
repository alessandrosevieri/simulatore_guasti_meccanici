# Banco diagnosi officina

Simulatore didattico 3D di officina: si apre il cofano, si esplora il vano motore, si smontano pezzo per pezzo motore, cambio, freni, sospensioni, scarico, abitacolo, circuiti di acqua, olio e freni, frizione, iniezione, sovralimentazione, avviamento e ricarica, EGR e AdBlue, differenziale e trazione integrale, luci, airbag, rete tra le centraline, radar e telecamera, accensione, assetto delle ruote, tagliando programmato, veicoli ibridi ed elettrici e si cercano 214 guasti con strumenti di misura e scanner diagnostico. Funziona nel browser, su qualsiasi sistema operativo.

Motori: 3 in linea, 4 in linea, V6; benzina o diesel.
Cambi: manuale 5 marce, doppia frizione (DSG), automatico 6 marce, CVT.
Freni: a disco e a tamburo. Sospensioni: McPherson, quadrilateri e posteriore a ponte torcente. Scarico: benzina (catalizzatore) e diesel (filtro antiparticolato). Abitacolo: climatizzazione, porta e alzacristalli, sterzo. Circuiti con il percorso del liquido visibile: raffreddamento, lubrificazione, freni con ABS ed ESP, frizione idraulica. Iniezione: indiretta, diretta benzina, common rail. Sovralimentazione: turbo a geometria fissa e variabile, compressore volumetrico. Avviamento e ricarica con il percorso della corrente. EGR e AdBlue con catalizzatore SCR. Differenziale aperto e autobloccante, trazione integrale con giunto a controllo elettronico. Luci con parete di prova, airbag e cinture con la prova d'urto al rallentatore, rete CAN con messaggi e oscilloscopio, radar, telecamera e sensori di parcheggio. Accensione con candela ingrandita e alta tensione, banco assetto con prova su strada, piano dei tagliandi. Elettrico e ibrido, con procedura di messa in sicurezza dell'alta tensione.

## Tastiera

W acceleratore, C frizione (cambio manuale), S freno, 1-5 marce, N folle, A avvia o spegni. I tasti si possono tenere premuti insieme.

## Docente e studenti

Chi apre il sito vede la pagina dello studente: allenamento guidato o intervento completo con guasti a sorpresa e ingresso con un codice.

Il docente apre il sito aggiungendo `?docente` all'indirizzo:

    https://NOME.github.io/simulatore_guasti_meccanici/?docente

Solo così si apre la vista docente: scelta del caso, costo orario, stanza (anche la ripresa di una stanza interrotta) e il pulsante che copia il link di una prova già impostata. Chi apre quel link non può cambiare le scelte.

Regola da mantenere in ogni modifica:

- la scritta "Area docente" non esiste più in nessuna pagina; con `?docente` si apre direttamente la vista docente e, in fondo, "Vedi come uno studente" mostra l'anteprima;
- senza `?docente` nessun pulsante porta alla vista docente e si apre sempre la vista studente, anche se il browser ricorda la vista docente;
- i link delle prove (`?prova=`), delle stanze (`?sfida=`) e delle lezioni (`?lezione=`) non contengono mai `?docente` e, se qualcuno lo aggiunge a mano, aprono comunque la vista studente;
- nel portale della classe va messo l'indirizzo senza `?docente`.

L'area docente non è protetta da password: un sito statico non può farlo in modo sicuro. `?docente` la nasconde agli studenti, ma chi conosce l'indirizzo può aprirla: non va condiviso.

## Modalità

- **Guidata**: mostra l'esito di ogni misura, dà suggerimenti e alla fine il preventivo già svolto.
- **Intervento completo**: il lavoro intero su uno qualsiasi dei guasti: accoglienza del cliente, diagnosi, protezioni e ordine dei passaggi, riparazione, collaudo con le misure ripetute, rifiuti, conto e spiegazione al cliente. Scheda finale su 100 con riferimento alle unità formative del corso per autoriparatori. Disponibile anche per gli studenti e con il link di una prova.
- **Lezioni**: 110 esperienze guidate su 16 argomenti e tre livelli. Lo studente prepara l'auto, prova, risponde, cambia una cosa sola e conclude. Aggiungendo `?lezione=54` all'indirizzo si apre subito quella lezione, sempre nella vista studente. Le risposte restano nel browser solo finché la scheda è aperta: si stampano o si copiano.
- **Verifica**: una sola consegna. Punteggio su 100: diagnosi 50, metodo 25, tempo 15, preventivo 10. La scheda finale si copia con un pulsante.
- **Verifica in stanza**: il docente apre la stanza dall'area docente, gli studenti entrano con un codice comune o personale. Ognuno procede al suo ritmo; un preventivo chiude la prova. Correzione e punteggi avvengono sul computer del docente.
- **Sfida a punti**: stesso guasto per tutti nello stesso momento, più punti a chi lo trova prima.

In stanza il docente sceglie che cosa succede a chi lascia la pagina: avviso, punti o tempo in meno, esclusione dopo un certo numero di uscite. Può sempre annullare un'uscita o riammettere. Una caduta di rete viene segnalata ma non penalizzata. Se il docente chiude la pagina per errore, può riprendere la stanza.

Limiti: il controllo non vede telefoni o altri computer, e i file del sito restano leggibili da chi sa cercarli.

La stanza collega i browser tra loro (WebRTC). Per l'incontro usa il server pubblico gratuito di PeerJS, senza garanzie di funzionamento: si può usare un server proprio aggiungendo `?broker=nome:porta/percorso` all'indirizzo. Elenco, codici e risultati restano solo nel browser del docente, che può cancellarli.

## Percorso delle lezioni

Ogni lezione segue cinque fasi sempre visibili: Capisci, Prepara, Osserva, Cambia, Concludi. Comincia con una spiegazione (che cosa si ha davanti, che cosa si vuole capire, che cosa fare, a che cosa serve) e finisce con che cosa è successo, che cosa si è fatto e perché, i pericoli reali e l'errore da evitare. In ogni momento lampeggia un solo comando; "Fallo per me" lo esegue. Le misure vengono preparate passo per passo e raccontate, senza tasti da tenere premuti. Le prove si possono fermare e rifare e, nelle lezioni con una prova o una lettura, alla fine c'è la prova libera.

La scheda dello studente si compila da sola: previsioni, prove, valori, prove rifatte, aiuti, risposte e diario delle scelte. Resta nel browser finché la scheda è aperta; si stampa, si copia o si salva come file. In vista docente, in fondo all'elenco delle lezioni, "Confronta le schede" legge i file salvati e li mette a confronto, senza inviarli da nessuna parte.

File: `js/lezioni.js` testi e prove; `js/lezioni-guida.js` spiegazioni, pericoli ed errori da evitare (una riga per lezione); `js/lezioni-prove.js` grandezze e prove automatiche; `js/lezioni-comandi.js` collegamento con il simulatore; `js/lezioni-ui.js` e `js/lezioni-scheda.js` percorso e scheda, identici nei due simulatori: una modifica va copiata nell'altro.

## Segnalazioni

Il pulsante "Segnala un problema" è sempre visibile, anche durante un compito. Ogni segnalazione aggiunge da sola il punto del programma, le misure fatte e i comandi, mai la soluzione. Ci sono due cartelle separate:

- **Fuori dal compito**: allenamento, intervento completo, lezioni, area docente;
- **Durante il compito**: verifica, prova aperta con un link, stanza.

In una stanza la segnalazione arriva subito al computer del docente, con il nome scelto dallo studente e il guasto vero. Negli altri casi parte da sola verso un modulo Google del docente, se il suo link è scritto in `js/raccolta.js`; altrimenti lo studente la copia e la consegna. Il docente incolla la colonna del foglio, o i messaggi, in "Segnala un problema" -> "Apri le cartelle". Il nome dello studente non viene mai inviato al modulo: durante un compito riceve un numero da consegnare al docente. Il punteggio non cambia mai in automatico.

Come si prepara il modulo Google (una volta sola):

1. Creare un modulo con due domande: "Cartella" (risposta breve) e "Segnalazione" (paragrafo).
2. Nelle impostazioni: non raccogliere gli indirizzi email e non richiedere l'accesso.
3. Menu con i tre puntini -> "Ottieni link precompilato": scrivere `cartella` nella prima risposta e `segnalazione` nella seconda, poi copiare il link.
4. Incollarlo in `js/raccolta.js`, tra gli apici di `MODULO`. Il link del modulo è pubblico, il foglio con le risposte no.

Da ogni cartella si scarica un file `segnalazioni-generali.json` o `segnalazioni-compito.json`, senza nomi se non si toglie la spunta.

## Alta tensione: solo simulazione

La procedura di messa in sicurezza è generica e didattica. Non sostituisce la formazione PES, PAV o PEI, le norme CEI né le istruzioni del costruttore, che possono prescrivere passaggi e tempi diversi.

## Airbag: solo simulazione

La linea dell'airbag si controlla con un simulatore al posto del componente, mai con un multimetro sull'airbag. Per i veicoli veri valgono le istruzioni del costruttore e la formazione prevista per chi maneggia airbag e pretensionatori. I codici con gli asterischi (C1***) sono del costruttore e cambiano da marca a marca.

## Tempi e prezzi

Sono in `js/quotes.js`: minuti per trovare il guasto, ore di riparazione e ricambi. Sono esempi didattici, non dati delle case automobilistiche. Il costo orario si cambia in Diagnosi -> Impostazioni del docente.

## File

- `js/faults.js`: testi, sintomi, codici e gravità dei guasti. È il file da modificare per correggere i contenuti
- `js/sim.js`: formule fisiche (regime, temperatura, pressione olio, vibrazione, rail)
- `js/gearfaults.js`, `js/gearsim.js`, `js/gearbox3d.js`: guasti, fisica e grafica dei cambi
- `js/chassisfaults.js`, `js/chassissim.js`, `js/chassis3d.js`: guasti, fisica e grafica di freni, sospensioni e scarico
- `js/cabinfaults.js`, `js/cabinsim.js`, `js/cabin3d.js`: guasti, fisica e grafica dell'abitacolo
- `js/fluidfaults.js`, `js/fluidsim.js`, `js/fluids3d.js`: guasti, fisica e grafica dei circuiti di acqua e olio
- `js/hydrafaults.js`, `js/hydrasim.js`, `js/hydra3d.js`: circuito freni con ABS ed ESP, frizione
- `js/feedfaults.js`, `js/feedsim.js`, `js/feed3d.js`: iniezione e sovralimentazione
- `js/elecfaults.js`, `js/elecsim.js`, `js/elec3d.js`: avviamento e ricarica
- `js/hvfaults.js`, `js/hvsim.js`, `js/hv3d.js`: ibrido ed elettrico, messa in sicurezza
- `js/emisfaults.js`, `js/emissim.js`, `js/emis3d.js`: EGR e AdBlue
- `js/transfaults.js`, `js/transsim.js`, `js/trans3d.js`: differenziale e trazione integrale
- `js/netfaults.js`, `js/netsim.js`, `js/net3d.js`: luci, airbag, rete CAN, radar e telecamera
- `js/carefaults.js`, `js/caresim.js`, `js/care3d.js`: accensione, assetto e tagliando
- `js/cluster.js`: quadro strumenti analogico
- `js/quotes.js`: tempi, ricambi e preventivo
- `js/service.js`, `js/servicedata.js`: intervento completo; nel secondo file ci sono risposte del cliente, interventi, operazioni finali, protezioni e rifiuti
- `js/power3d.js`: quello che si vede sull'auto elettrica e ibrida nel vano e sotto (il banco è in `js/hv3d.js`). L'elettrica non ha motore termico, scarico, serbatoio né contagiri
- `js/segnalazioni.js`: pulsante e cartelle delle segnalazioni
- `js/challenge.js`: stanza del docente, verifica e sfida
- `js/cases.js`: adatta il guasto al motore scelto
- `js/engine3d.js`, `js/car3d.js`, `js/scene3d.js`, `js/materials.js`: grafica 3D
- `js/engine-worklet.js`, `js/sound.js`: suono sintetizzato
- `js/app.js`: interfaccia
- `js/vendor/`: librerie Three.js e PeerJS (licenza MIT), incluse per funzionare senza internet

## Pubblicazione su GitHub Pages

Settings -> Pages -> Deploy from a branch -> `main` -> `/ (root)` -> Save.
Con un account GitHub gratuito il repository deve essere pubblico.

## Prova in locale

Non basta il doppio clic su `index.html`. Dalla cartella del progetto:

    python3 -m http.server 8000

poi apri http://localhost:8000
