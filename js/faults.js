// Schede guasto: tutto il CONTENUTO didattico sta qui, separato dal programma.
// Per cambiare un testo o la gravità di un guasto basta modificare questo file.
//
// overrides: letture anomale agli strumenti manuali (gli altri punti danno valori sani)
// dtc:       codici che lo scanner trova in memoria
// sim:       parametri fisici del guasto, usati da sim.js
//   phaseOffsetDeg  sfasamento camme/albero motore (gradi di manovella)
//   misfireCyl/Amp  cilindro che non rende e calo di regime (giri/min)
//   oilPumpEff      0..1 pressione olio rispetto a un motore sano; oilDrop = cali momentanei
//   thermostat      'closed' | 'open' (bloccato);  radEff 0..1 efficienza radiatore
//   vibLevel        vibrazione al minimo (mm/s, sano = 1)
//   railDeficitBar, injectorBadCyl, injectorTrimPct   alimentazione diesel
// extra: suono, fumo allo scarico e suggerimento dato dopo una diagnosi errata
export const faults = [
// --- DISTRIBUZIONE ---
{id:'valve-clearance', label:'Gioco valvole eccessivo', subsystem:'Distribuzione', fuel:'benzina',
 caseText:'Rumore metallico regolare tipo "ticchettio", più evidente a motore freddo e al minimo.',
 overrides:{'valve-3':{value:'0,48 mm', ok:false}},
 dtc:[], sim:{},
 explanation:'Il gioco valvole del cilindro 3 (0,48 mm) è molto superiore al nominale (0,15-0,20 mm): bilanciere e valvola sbattono prima di trasmettere il moto, da qui il ticchettio. È un guasto puramente meccanico: lo scanner non mostra alcun codice.',
 intervention:'Registrare il gioco valvole del cilindro 3 secondo la procedura prescritta.'},

{id:'timing-phase', label:'Cinghia/catena distribuzione sfasata', subsystem:'Distribuzione', fuel:'benzina',
 caseText:'Perdita di potenza, avviamento difficoltoso, rumore anomalo in avviamento, spia motore accesa.',
 overrides:{'sparkplug-1':{value:'9,8 bar', ok:false},'sparkplug-2':{value:'9,6 bar', ok:false},'sparkplug-3':{value:'9,9 bar', ok:false},'sparkplug-4':{value:'9,7 bar', ok:false}},
 dtc:[{code:'P0016', desc:'Correlazione posizione albero a camme / albero motore - Banco 1'}],
 sim:{phaseOffsetDeg:14},
 explanation:'La compressione è uniformemente più bassa su tutti i cilindri (non su uno solo come nei segmenti usurati): segno di fasatura errata, confermata dal codice P0016 e dallo sfasamento reale misurato tra i segnali camme/manovellismo.',
 intervention:'Verificare e ripristinare la fasatura, sostituire cinghia/tenditori secondo intervallo.'},

{id:'tensioner-wear', label:'Tenditore/rullo distribuzione usurato', subsystem:'Distribuzione', fuel:'benzina',
 caseText:'Rumore di fruscio/ronzio dal lato distribuzione, variabile con i giri, a volte intermittente a caldo.',
 overrides:{},
 dtc:[{code:'P0016', desc:'Correlazione camme/manovellismo (lieve, intermittente)'}],
 sim:{phaseOffsetDeg:4, vibLevel:1.6},
 explanation:'Tutte le misure dirette rientrano quasi nella norma: la diagnosi è per lieve sfasamento intermittente e vibrazione leggermente elevata dal lato distribuzione, segno di un tenditore che sta cedendo prima di causare un vero salto di fase.',
 intervention:'Sostituire il kit distribuzione completo (cinghia/catena, tenditore, rulli) prima che lo sfasamento peggiori.'},

{id:'lifters-noisy', label:'Punterie idrauliche rumorose', subsystem:'Distribuzione', fuel:'benzina',
 caseText:'Ticchettio diffuso su più cilindri che si attenua dopo qualche minuto di funzionamento.',
 overrides:{'oil-pressure':{value:'1,6 bar', ok:true}},
 dtc:[], sim:{oilPumpEff:0.88},
 explanation:'Tutte le misure sono nella norma o quasi: il gioco valvole è corretto e il rumore si attenua col tempo (a differenza del gioco valvole meccanico, che non si attenua mai). Indizio tipico di punterie idrauliche che faticano a riempirsi d\'olio a freddo.',
 intervention:'Cambio olio e filtro; verificare pressione olio prima di sostituire le punterie.'},

// --- TENUTA / MECCANICA PISTONE-CILINDRO ---
{id:'ring-wear', label:'Segmenti (fasce elastiche) usurati', subsystem:'Tenuta cilindri', fuel:'benzina',
 caseText:'Consumo di olio superiore al normale e leggero fumo bluastro allo scarico in accelerazione.',
 overrides:{'sparkplug-2':{value:'8,4 bar', ok:false, wet:{value:'11,9 bar', ok:true}}},
 dtc:[{code:'P0302', desc:'Misfire rilevato - Cilindro 2'}],
 sim:{misfireCyl:2, misfireAmp:22},
 explanation:'Il cilindro 2 ha compressione bassa (8,4 bar) che risale a 11,9 bar con la prova a umido: l\'olio versato compensa temporaneamente la tenuta persa dai segmenti. Il misfire P0302 conferma un cilindro che produce meno coppia, visibile anche come micro-oscillazione del regime nel grafico RPM.',
 intervention:'Revisione del gruppo pistone-cilindro 2 (fasce elastiche).'},

{id:'head-gasket', label:'Guarnizione testata compromessa', subsystem:'Tenuta cilindri', fuel:'benzina',
 caseText:'Perdita di liquido di raffreddamento senza perdite esterne visibili, possibile fumo bianco, surriscaldamento.',
 overrides:{'sparkplug-3':{value:'8,1 bar', ok:false, wet:{value:'8,3 bar', ok:false}},'head-flatness':{value:'0,18 mm', ok:false}},
 dtc:[{code:'P0217', desc:'Condizione di surriscaldamento motore'}],
 sim:{extraHeat:1.5, radEff:0.35},
 explanation:'La compressione resta bassa anche a umido (8,3 bar): la prova differenziale esclude i segmenti e indica una perdita di tenuta verso il circuito di raffreddamento. Il comparatore conferma una planarità testata fuori tolleranza (0,18 mm) e la temperatura sale più rapidamente del normale.',
 intervention:'Sostituire la guarnizione testata; rettificare il piano testata se la planarità non rientra in tolleranza.'},

{id:'piston-seize', label:'Cilindro rigato / pistone grippato', subsystem:'Tenuta cilindri', fuel:'benzina',
 caseText:'Rumore meccanico marcato e perdita di potenza severa; il motore fatica a girare regolarmente.',
 overrides:{'sparkplug-4':{value:'2,2 bar', ok:false, wet:{value:'2,4 bar', ok:false}}},
 dtc:[{code:'P0304', desc:'Misfire rilevato - Cilindro 4'},{code:'P0300', desc:'Misfire random/multiplo rilevato'}],
 sim:{misfireCyl:4, misfireAmp:55, vibLevel:3.2},
 explanation:'Compressione quasi nulla sul cilindro 4, non recuperabile con la prova a umido: indica un danno severo (rigatura/grippaggio), non un semplice problema di tenuta dei segmenti. La vibrazione strutturale è elevata.',
 intervention:'Sostituzione gruppo pistone-cilindro; verificare la causa scatenante (lubrificazione mancata o surriscaldamento).'},

// --- LUBRIFICAZIONE ---
{id:'oil-pump', label:'Pompa olio usurata / bassa pressione', subsystem:'Lubrificazione', fuel:'benzina',
 caseText:'Spia pressione olio lampeggiante al minimo a motore caldo; rumore di battito metallico sordo che aumenta con i giri.',
 overrides:{'oil-pressure':{value:'0,6 bar', ok:false}},
 dtc:[{code:'P0524', desc:'Pressione olio motore bassa (se equipaggiato con sensore, non solo pressostato)'}],
 sim:{oilPumpEff:0.33},
 explanation:'Pressione olio al minimo a motore caldo (0,6 bar) ben sotto il valore di sicurezza (1,5 bar). Gioco valvole e compressione regolari: il quadro indica una mandata insufficiente della pompa olio. La curva pressione/giri è più piatta del normale.',
 intervention:'Verificare livello/qualità olio, filtro e valvola di sovrapressione; se la pressione resta bassa, sostituire la pompa olio.'},

{id:'oil-filter', label:'Filtro olio intasato', subsystem:'Lubrificazione', fuel:'benzina',
 caseText:'Spia pressione olio intermittente, soprattutto a freddo o in curva.',
 overrides:{},
 dtc:[{code:'P0521', desc:'Sensore/pressostato pressione olio - campo o prestazioni anomale'}],
 sim:{oilPumpEff:0.95, oilDrop:0.6},
 explanation:'La misura puntuale del manometro può risultare quasi normale, ma il grafico live nel tempo mostra cali improvvisi e momentanei: segno di un filtro che ostacola il flusso in alcune condizioni, non di una pompa realmente usurata.',
 intervention:'Sostituire filtro e olio motore.'},

{id:'main-bearings', label:'Bronzine di banco/biella consumate', subsystem:'Lubrificazione', fuel:'benzina',
 caseText:'Rumore sordo e ritmico ("battito di biella"), più evidente in accelerazione, che aumenta con il carico motore.',
 overrides:{'oil-pressure':{value:'1,0 bar', ok:false},'crank-axial':{value:'0,22 mm', ok:true}},
 dtc:[], sim:{oilPumpEff:0.55, vibLevel:2.8},
 explanation:'Il gioco eccessivo delle bronzine fa trafilare più olio, riducendo la pressione a valle (1,0 bar) pur con pompa sana: da qui il collegamento con il caso "pompa olio", che però qui ha causa diversa. Vibrazione strutturale elevata.',
 intervention:'Sostituire le bronzine; controllare rettifica degli alberi se necessario.'},

{id:'oil-level-wrong', label:'Livello/viscosità olio errati', subsystem:'Lubrificazione', fuel:'benzina',
 caseText:'Rumori generali lievi, spia pressione olio intermittente solo in condizioni gravose.',
 overrides:{}, dtc:[], sim:{},
 explanation:'Tutte le misure rientrano quasi nella norma: non c\'è un guasto meccanico reale, solo una manutenzione di base da ripristinare. È un falso allarme: non va sostituito nessun componente.',
 intervention:'Ripristinare livello e tipo di olio corretto secondo capitolato.'},

// --- RAFFREDDAMENTO ---
{id:'thermostat-closed', label:'Termostato bloccato chiuso', subsystem:'Raffreddamento', fuel:'benzina',
 caseText:'Surriscaldamento rapido; ventola e radiatore freddi al tatto nonostante il motore sia caldo.',
 overrides:{}, dtc:[], sim:{thermostat:'closed'},
 explanation:'La temperatura motore sale rapidamente e senza limite perché il circuito di raffreddamento non viene mai aperto verso il radiatore. La diagnosi si fa quasi solo dai parametri: temperatura alta e radiatore freddo.',
 intervention:'Sostituire il termostato.'},

{id:'thermostat-open', label:'Termostato bloccato aperto', subsystem:'Raffreddamento', fuel:'benzina',
 caseText:'Il motore fatica a raggiungere temperatura di esercizio; consumi elevati, riscaldamento abitacolo scarso.',
 overrides:{}, dtc:[{code:'P0128', desc:'Temperatura refrigerante inferiore alla soglia termostato'}], sim:{thermostat:'open'},
 explanation:'La temperatura di esercizio viene raggiunta molto lentamente o mai: il termostato bloccato aperto fa circolare sempre il liquido verso il radiatore anche a motore freddo.',
 intervention:'Sostituire il termostato.'},

{id:'water-pump', label:'Pompa acqua con tenuta/cuscinetto usurati', subsystem:'Raffreddamento', fuel:'benzina',
 caseText:'Rumore di sfregamento/fischio dalla zona pompa acqua, possibile lieve perdita di liquido dal foro spia.',
 overrides:{}, dtc:[], sim:{vibLevel:2.0},
 explanation:'Nessun codice diretto: la diagnosi è acustica e visiva (rumore localizzato, perdita dal foro spia) più una lieve vibrazione anomala in quella zona, con parametri di temperatura ancora nella norma.',
 intervention:'Sostituire la pompa acqua (spesso in abbinata alla cinghia/catena distribuzione se condivide l\'azionamento).'},

{id:'radiator-clogged', label:'Radiatore otturato internamente', subsystem:'Raffreddamento', fuel:'benzina',
 caseText:'Surriscaldamento solo sotto sforzo prolungato (autostrada, salita); rientra nella norma a basso carico.',
 overrides:{}, dtc:[], sim:{radEff:0.3},
 explanation:'A riposo e a basso carico tutto appare normale: il guasto si manifesta solo in condizioni di carico prolungato, quando il radiatore otturato non riesce più a smaltire il calore. Non bisogna fermarsi alla prima lettura normale: tieni il motore ad alto regime e guarda la temperatura.',
 intervention:'Lavaggio o sostituzione del radiatore.'},

// --- DIESEL ---
{id:'injector-worn', label:'Iniettori usurati/gocciolanti', subsystem:'Alimentazione diesel', fuel:'diesel',
 caseText:'Fumo nero/grigio, minor resa, rumore "diesel" accentuato, consumo carburante aumentato.',
 overrides:{}, dtc:[{code:'P0269', desc:'Contributo/bilanciamento cilindro 3'}],
 sim:{injectorBadCyl:3, injectorTrimPct:18},
 explanation:'La correzione di portata (trim) dell\'iniettore del cilindro 3 è molto fuori range rispetto agli altri: segno di un iniettore usurato o gocciolante che la centralina sta già compensando elettronicamente.',
 intervention:'Revisionare o sostituire l\'iniettore del cilindro 3.'},

{id:'injection-pump', label:'Pompa alta pressione in usura', subsystem:'Alimentazione diesel', fuel:'diesel',
 caseText:'Perdita di potenza generale, difficoltà di avviamento a freddo, fumo nero in accelerazione.',
 overrides:{}, dtc:[{code:'P0087', desc:'Pressione rail carburante troppo bassa'}],
 sim:{railDeficitBar:380},
 explanation:'La pressione rail non raggiunge il valore richiesto, specialmente ad alto carico: il grafico live mostra un deficit costante rispetto al target, coerente con una pompa alta pressione che non riesce più a fornire la portata necessaria.',
 intervention:'Sostituire la pompa alta pressione; controllare il filtro gasolio a monte.'},

// --- ALBERO MOTORE / EQUILIBRATURA ---
{id:'crank-endplay', label:'Gioco assiale albero motore eccessivo', subsystem:'Albero motore', fuel:'benzina',
 caseText:'Rumore metallico secco quando si preme/rilascia la frizione, vibrazione assiale.',
 overrides:{'crank-axial':{value:'0,55 mm', ok:false}},
 dtc:[], sim:{vibLevel:2.4},
 explanation:'Il comparatore misura un gioco assiale di 0,55 mm, ben oltre il range tipico (0,07-0,30 mm): segno dei semicuscinetti di spinta consumati.',
 intervention:'Sostituire i semicuscinetti di spinta dell\'albero motore.'},

{id:'flywheel', label:'Volano/massa bilanciatrice con gioco o rottura', subsystem:'Albero motore', fuel:'benzina',
 caseText:'Vibrazione anomala che cresce con i giri motore, rumore metallico intermittente.',
 overrides:{}, dtc:[{code:'P0300', desc:'Misfire random/multiplo rilevato (effetto indiretto dello squilibrio)'}],
 sim:{vibLevel:3.6},
 explanation:'La vibrazione strutturale cresce con il regime motore in modo anomalo rispetto al normale: segno di uno squilibrio meccanico rotante (volano o massa bilanciatrice), che la centralina può anche interpretare come un falso misfire da irregolarità di rotazione.',
 intervention:'Sostituire il volano ed eseguire una bilanciatura motore.'}
];

const extra = {
  'valve-clearance': {snd:{tick:1}, hint:'Il ticchettio nasce nella parte alta del motore. Quale strumento misura un gioco tra due pezzi?'},
  'timing-phase':    {snd:{rough:.4}, hint:'Confronta la compressione dei quattro cilindri: è bassa in uno solo o in tutti?'},
  'tensioner-wear':  {snd:{whir:.8}, hint:'Guarda allo scanner i segnali di albero motore e albero a camme: sono allineati?'},
  'lifters-noisy':   {snd:{lifters:1}, hint:'Ascolta il motore per un po\': il rumore resta uguale o si attenua?'},
  'ring-wear':       {snd:{rough:.6}, smoke:'blue', hint:'Guarda il colore del fumo allo scarico e prova la compressione anche a umido.'},
  'head-gasket':     {snd:{rough:.4}, smoke:'white', hint:'La prova a umido fa risalire la compressione? E la testata è piana?'},
  'piston-seize':    {snd:{rough:1, knock:.8}, smoke:'blue', hint:'Un cilindro si comporta in modo molto diverso dagli altri: quanto comprime?'},
  'oil-pump':        {snd:{knock:.6}, hint:'Accelera e osserva la pressione dell\'olio: resta sempre bassa?'},
  'oil-filter':      {snd:{}, hint:'Una sola misura non basta: osserva il grafico della pressione olio per almeno 20 secondi.'},
  'main-bearings':   {snd:{knock:1}, hint:'La pressione olio è bassa, ma il battito aumenta con il carico: dove trafila l\'olio?'},
  'oil-level-wrong': {snd:{}, hint:'Se tutte le misure sono regolari, il guasto potrebbe non essere un componente rotto.'},
  'thermostat-closed':{snd:{}, steam:true, hint:'Lascia girare il motore e segui la temperatura: si stabilizza? Il radiatore si scalda?'},
  'thermostat-open': {snd:{}, hint:'Lascia girare il motore al minimo: arriva mai alla temperatura di esercizio?'},
  'water-pump':      {snd:{squeal:.8}, hint:'Ascolta il fischio: viene dal lato della cinghia servizi. Quali organi trascina?'},
  'radiator-clogged':{snd:{}, steam:true, hint:'Al minimo è tutto normale. Prova a tenere il motore ad alto regime.'},
  'injector-worn':   {snd:{clatter:1}, smoke:'black', hint:'Controlla allo scanner la correzione degli iniettori, cilindro per cilindro.'},
  'injection-pump':  {snd:{clatter:.5}, smoke:'black', hint:'Confronta la pressione rail richiesta con quella misurata, soprattutto accelerando.'},
  'crank-endplay':   {snd:{knock:.4}, hint:'Il rumore cambia premendo la frizione, che spinge l\'albero motore in senso assiale.'},
  'flywheel':        {snd:{rattle:1}, hint:'Accelera e osserva la vibrazione: cresce in modo normale con i giri?'}
};
faults.forEach(f => Object.assign(f, extra[f.id]));

export const decoys = [
  {id:'intake-gasket', label:'Guarnizione collettore di aspirazione'},
  {id:'accessory-belt', label:'Cinghia servizi rotta'}
];

export const partInfo = {
  cover:['Copritestata','Chiude la testata e protegge gli alberi a camme. Va smontato per misurare il gioco valvole.'],
  head:['Testata','Contiene valvole, alberi a camme e camere di combustione.'],
  block:['Basamento','Contiene i cilindri e sostiene l\'albero motore.'],
  piston:['Pistone con segmenti','Trasmette la spinta dei gas alla biella. I segmenti garantiscono la tenuta.'],
  rod:['Biella','Collega il pistone all\'albero motore.'],
  crank:['Albero motore','Trasforma il moto alternativo dei pistoni in moto rotatorio.'],
  cam:['Albero a camme','Apre le valvole. Gira a metà della velocità dell\'albero motore.'],
  valve:['Valvola','Apre e chiude il passaggio dei gas nel cilindro.'],
  plug:['Candela o iniettore','Nei motori a benzina accende la miscela; nel diesel qui si trova l\'iniettore. È il punto della prova di compressione.'],
  coil:['Bobina o connettore iniettore','Va scollegata prima della prova di compressione.'],
  timing:['Cinghia di distribuzione','Tiene in fase albero motore e alberi a camme.'],
  tensioner:['Tenditore della distribuzione','Mantiene la giusta tensione della cinghia.'],
  timingcover:['Carter della distribuzione','Protegge la cinghia di distribuzione.'],
  oilpan:['Coppa olio','Serbatoio dell\'olio motore.'],
  oilfilter:['Filtro olio','Trattiene le impurità dell\'olio.'],
  oilpump:['Pompa olio','Manda l\'olio in pressione a bronzine e alberi a camme.'],
  dipstick:['Asta livello olio','Per controllare il livello, a motore spento e in piano.'],
  flywheel:['Volano','Regolarizza la rotazione e porta la frizione.'],
  gearbox:['Cambio','Adatta coppia e velocità alle ruote. Modulo in arrivo.'],
  exhaust:['Collettore di scarico','Raccoglie i gas combusti. Scotta: attendere che si raffreddi.'],
  intake:['Collettore di aspirazione','Distribuisce l\'aria ai cilindri.'],
  airbox:['Scatola filtro aria','Filtra l\'aria aspirata.'],
  battery:['Batteria 12 V','Alimenta l\'impianto elettrico e l\'avviamento.'],
  fuse:['Scatola fusibili e relè','Protegge i circuiti elettrici.'],
  ecu:['Centralina motore','Gestisce accensione e iniezione. Lo scanner dialoga con lei.'],
  radiator:['Radiatore','Cede all\'aria il calore del liquido di raffreddamento.'],
  fan:['Elettroventola','Si attiva quando il liquido supera circa 97 °C.'],
  thermostat:['Termostato','Apre il passaggio verso il radiatore a circa 87 °C.'],
  waterpump:['Pompa acqua','Fa circolare il liquido di raffreddamento.'],
  alternator:['Alternatore','Ricarica la batteria a motore acceso.'],
  accbelt:['Cinghia servizi','Trascina alternatore e pompa acqua.'],
  hose:['Manicotto del radiatore','Porta il liquido tra motore e radiatore.'],
  tank:['Vaso di espansione','Il livello va controllato a freddo, tra MIN e MAX. Mai aprirlo a caldo.'],
  washer:['Serbatoio lavavetri','Contiene il liquido per il parabrezza.'],
  brake:['Serbatoio liquido freni','Alimenta la pompa freni.'],
  strut:['Attacco ammortizzatore','Fissa la sospensione alla scocca. Modulo in arrivo.'],
  hood:['Cofano','Dà accesso al vano motore.'],
  toolcart:['Carrello attrezzi','Gli strumenti si scelgono dal pannello a destra.']
};
