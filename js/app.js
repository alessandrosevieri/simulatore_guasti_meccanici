/* ========================= COMPONENTI ESPLORABILI ========================= */
const componentInfo = {
  head: {name:'Testata', text:'Contiene le valvole di aspirazione e scarico, i bilancieri/punterie e le camere di combustione.'},
  crankshaft: {name:'Albero motore', text:'Trasforma il moto alternativo dei pistoni in moto rotatorio tramite le bielle.'},
  oilpan: {name:'Coppa olio', text:'Serbatoio dell\'olio motore, da cui la pompa preleva il lubrificante.'},
  oilpump: {name:'Pompa olio', text:'Mette in pressione l\'olio motore per lubrificare bronzine, camme e catena di distribuzione.'},
  timing: {name:'Distribuzione (cinghia/camme)', text:'Sincronizza l\'apertura delle valvole con la posizione dei pistoni.'},
  cooling: {name:'Radiatore', text:'Scambia calore con l\'aria per raffreddare il liquido del circuito motore.'},
  thermostat: {name:'Termostato', text:'Regola il passaggio del liquido verso il radiatore in base alla temperatura.'},
  waterpump: {name:'Pompa acqua', text:'Fa circolare il liquido di raffreddamento nel circuito motore.'}
};
for(let n=1;n<=4;n++){
  componentInfo[`cyl-${n}`] = {name:`Cilindro ${n} - gruppo pistone`, text:`Pistone, fasce elastiche (segmenti) e biella del cilindro ${n}.`};
  componentInfo[`valve-${n}`] = {name:`Valvole cilindro ${n}`, text:'Punto di verifica del gioco valvole tramite spessimetro.'};
  componentInfo[`sparkplug-${n}`] = {name:`Sede candela cilindro ${n}`, text:'Punto di inserimento del compressimetro per la prova di compressione.'};
}
componentInfo['head-flatness'] = {name:'Punto verifica planarit\u00e0 testata', text:'Punto in cui appoggiare il comparatore per verificare la planarit\u00e0 del piano testata.'};
componentInfo['crank-axial'] = {name:'Gioco assiale albero motore', text:'Punto in cui il comparatore rileva lo spostamento assiale dell\'albero motore.'};

const cylCenters = [230,380,530,680];
const cylGroup = document.getElementById('cylinders');
const ns = "http://www.w3.org/2000/svg";
cylCenters.forEach((cx,i)=>{
  const n = i+1;
  const g = document.createElementNS(ns,'g');
  g.setAttribute('class','component'); g.setAttribute('data-info', `cyl-${n}`);
  g.innerHTML = `
    <rect class="part-fill" x="${cx-35}" y="205" width="70" height="140" rx="4"></rect>
    <rect x="${cx-30}" y="240" width="60" height="38" fill="#1a2733" stroke="var(--line)" stroke-width="1.2"></rect>
    <line x1="${cx-30}" y1="250" x2="${cx+30}" y2="250" stroke="#7fb8e0" stroke-width="1"></line>
    <line x1="${cx-30}" y1="258" x2="${cx+30}" y2="258" stroke="#7fb8e0" stroke-width="1"></line>
    <line x1="${cx-30}" y1="266" x2="${cx+30}" y2="266" stroke="#7fb8e0" stroke-width="1"></line>
    <line class="part-line" x1="${cx}" y1="278" x2="${cx}" y2="354"></line>
    <text class="label-txt" x="${cx-16}" y="350">CIL. ${n}</text>`;
  cylGroup.appendChild(g);

  const gv = document.createElementNS(ns,'g');
  gv.setAttribute('class','component'); gv.setAttribute('data-info', `valve-${n}`);
  gv.innerHTML = `<rect class="part-fill-2" x="${cx-18}" y="158" width="12" height="30" rx="2"></rect><rect class="part-fill-2" x="${cx+6}" y="158" width="12" height="30" rx="2"></rect>`;
  cylGroup.appendChild(gv);

  const mp = document.createElementNS(ns,'g');
  mp.setAttribute('class','measure-point'); mp.setAttribute('data-point', `valve-${n}`); mp.setAttribute('data-tool','spessimetro');
  mp.setAttribute('transform', `translate(${cx},196)`);
  mp.innerHTML = `<circle class="ring" r="11"></circle><circle class="dot" r="4.5"></circle>`;
  cylGroup.appendChild(mp);

  const sp = document.createElementNS(ns,'g');
  sp.setAttribute('class','component'); sp.setAttribute('data-info', `sparkplug-${n}`);
  sp.innerHTML = `<circle class="part-fill" cx="${cx}" cy="148" r="7"></circle>`;
  cylGroup.appendChild(sp);

  const mps = document.createElementNS(ns,'g');
  mps.setAttribute('class','measure-point'); mps.setAttribute('data-point', `sparkplug-${n}`); mps.setAttribute('data-tool','compressimetro');
  mps.setAttribute('transform', `translate(${cx},148)`);
  mps.innerHTML = `<circle class="ring" r="11"></circle><circle class="dot" r="4.5"></circle>`;
  cylGroup.appendChild(mps);
});

/* ========================= STRUMENTI MANUALI ========================= */
const tools = [
  {id:'spessimetro', name:'Spessimetro', hint:'Gioco tra bilanciere e valvola.', targets:['valve-1','valve-2','valve-3','valve-4']},
  {id:'compressimetro', name:'Compressimetro', hint:'Compressione in camera, dalla sede candela.', targets:['sparkplug-1','sparkplug-2','sparkplug-3','sparkplug-4']},
  {id:'manometro', name:'Manometro pressione olio', hint:'Pressione olio in mandata, a motore al minimo.', targets:['oil-pressure']},
  {id:'comparatore', name:'Comparatore', hint:'Planarit\u00e0 testata e gioco assiale albero.', targets:['head-flatness','crank-axial']}
];
const toolboxEl = document.getElementById('toolbox');
tools.forEach(t=>{
  const b = document.createElement('button');
  b.className='tool-btn'; b.dataset.tool=t.id;
  b.innerHTML = `<b>${t.name}</b><small>${t.hint}</small>`;
  b.addEventListener('click', ()=> selectTool(t.id));
  toolboxEl.appendChild(b);
});

/* ========================= VALORI BASELINE (motore sano) ========================= */
const it = (v,d)=>v.toFixed(d).replace('.',',');
function baselineReadings(fuel){
  const r = {};
  for(let n=1;n<=4;n++){
    r[`valve-${n}`] = {value:it(0.16+Math.random()*0.03,2)+' mm', ok:true};
    r[`sparkplug-${n}`] = {value:it((fuel==='diesel'?27:11.8)+Math.random()*0.6,1)+' bar', ok:true};
  }
  r['oil-pressure'] = {value:it(1.8+Math.random()*0.3,1)+' bar', ok:true};
  r['head-flatness'] = {value:it(0.02+Math.random()*0.02,2)+' mm', ok:true};
  r['crank-axial'] = {value:it(0.15+Math.random()*0.08,2)+' mm', ok:true};
  return r;
}

/* ========================= 19 GUASTI ========================= */
const faults = [
// --- DISTRIBUZIONE ---
{id:'valve-clearance', label:'Gioco valvole eccessivo', subsystem:'Distribuzione', fuel:'benzina',
 caseText:'Rumore metallico regolare tipo "ticchettio", pi\u00f9 evidente a motore freddo e al minimo.',
 overrides:{'valve-3':{value:'0,48 mm', ok:false}},
 dtc:[], sim:{},
 explanation:'Il gioco valvole del cilindro 3 (0,48 mm) \u00e8 molto superiore al nominale (0,15-0,20 mm): bilanciere e valvola sbattono prima di trasmettere il moto, da qui il ticchettio. \u00c8 un guasto puramente meccanico: lo scanner non mostra alcun codice.',
 intervention:'Registrare il gioco valvole del cilindro 3 secondo la procedura prescritta.'},

{id:'timing-phase', label:'Cinghia/catena distribuzione sfasata', subsystem:'Distribuzione', fuel:'benzina',
 caseText:'Perdita di potenza, avviamento difficoltoso, rumore anomalo in avviamento, spia motore accesa.',
 overrides:{'sparkplug-1':{value:'9,8 bar', ok:false},'sparkplug-2':{value:'9,6 bar', ok:false},'sparkplug-3':{value:'9,9 bar', ok:false},'sparkplug-4':{value:'9,7 bar', ok:false}},
 dtc:[{code:'P0016', desc:'Correlazione posizione albero a camme / albero motore - Banco 1'}],
 sim:{phaseOffsetDeg:14},
 explanation:'La compressione \u00e8 uniformemente pi\u00f9 bassa su tutti i cilindri (non su uno solo come nei segmenti usurati): segno di fasatura errata, confermata dal codice P0016 e dallo sfasamento reale misurato tra i segnali camme/manovellismo.',
 intervention:'Verificare e ripristinare la fasatura, sostituire cinghia/tenditori secondo intervallo.'},

{id:'tensioner-wear', label:'Tenditore/rullo distribuzione usurato', subsystem:'Distribuzione', fuel:'benzina',
 caseText:'Rumore di fruscio/ronzio dal lato distribuzione, variabile con i giri, a volte intermittente a caldo.',
 overrides:{},
 dtc:[{code:'P0016', desc:'Correlazione camme/manovellismo (lieve, intermittente)'}],
 sim:{phaseOffsetDeg:4, vibLevel:1.6},
 explanation:'Tutte le misure dirette rientrano quasi nella norma: la diagnosi \u00e8 per lieve sfasamento intermittente e vibrazione leggermente elevata dal lato distribuzione, segno di un tenditore che sta cedendo prima di causare un vero salto di fase.',
 intervention:'Sostituire il kit distribuzione completo (cinghia/catena, tenditore, rulli) prima che lo sfasamento peggiori.'},

{id:'lifters-noisy', label:'Punterie idrauliche rumorose', subsystem:'Distribuzione', fuel:'benzina',
 caseText:'Ticchettio diffuso su pi\u00f9 cilindri che si attenua dopo qualche minuto di funzionamento.',
 overrides:{'oil-pressure':{value:'1,6 bar', ok:true}},
 dtc:[], sim:{oilPumpEff:0.88},
 explanation:'Tutte le misure sono nella norma o quasi: il gioco valvole \u00e8 corretto e il rumore si attenua col tempo (a differenza del gioco valvole meccanico, che non si attenua mai). Indizio tipico di punterie idrauliche che faticano a riempirsi d\'olio a freddo.',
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
 sim:{coolantMode:'overheat', coolantRiseRate:1.3},
 explanation:'La compressione resta bassa anche a umido (8,3 bar): la prova differenziale esclude i segmenti e indica una perdita di tenuta verso il circuito di raffreddamento. Il comparatore conferma una planarit\u00e0 testata fuori tolleranza (0,18 mm) e la temperatura sale pi\u00f9 rapidamente del normale.',
 intervention:'Sostituire la guarnizione testata; rettificare il piano testata se la planarit\u00e0 non rientra in tolleranza.'},

{id:'piston-seize', label:'Cilindro rigato / pistone grippato', subsystem:'Tenuta cilindri', fuel:'benzina',
 caseText:'Rumore meccanico marcato e perdita di potenza severa; il motore fatica a girare regolarmente.',
 overrides:{'sparkplug-4':{value:'2,2 bar', ok:false, wet:{value:'2,4 bar', ok:false}}},
 dtc:[{code:'P0304', desc:'Misfire rilevato - Cilindro 4'},{code:'P0300', desc:'Misfire random/multiplo rilevato'}],
 sim:{misfireCyl:4, misfireAmp:55, vibLevel:3.2},
 explanation:'Compressione quasi nulla sul cilindro 4, non recuperabile con la prova a umido: indica un danno severo (rigatura/grippaggio), non un semplice problema di tenuta dei segmenti. La vibrazione strutturale \u00e8 elevata.',
 intervention:'Sostituzione gruppo pistone-cilindro; verificare la causa scatenante (lubrificazione mancata o surriscaldamento).'},

// --- LUBRIFICAZIONE ---
{id:'oil-pump', label:'Pompa olio usurata / bassa pressione', subsystem:'Lubrificazione', fuel:'benzina',
 caseText:'Spia pressione olio lampeggiante al minimo a motore caldo; rumore di battito metallico sordo che aumenta con i giri.',
 overrides:{'oil-pressure':{value:'0,6 bar', ok:false}},
 dtc:[{code:'P0524', desc:'Pressione olio motore bassa (se equipaggiato con sensore, non solo pressostato)'}],
 sim:{oilPumpEff:0.33},
 explanation:'Pressione olio al minimo a motore caldo (0,6 bar) ben sotto il valore di sicurezza (1,5 bar). Gioco valvole e compressione regolari: il quadro indica una mandata insufficiente della pompa olio. La curva pressione/giri \u00e8 pi\u00f9 piatta del normale.',
 intervention:'Verificare livello/qualit\u00e0 olio, filtro e valvola di sovrapressione; se la pressione resta bassa, sostituire la pompa olio.'},

{id:'oil-filter', label:'Filtro olio intasato', subsystem:'Lubrificazione', fuel:'benzina',
 caseText:'Spia pressione olio intermittente, soprattutto a freddo o in curva.',
 overrides:{},
 dtc:[{code:'P0521', desc:'Sensore/pressostato pressione olio - campo o prestazioni anomale'}],
 sim:{oilPumpEff:0.95, oilDrop:0.6},
 explanation:'La misura puntuale del manometro pu\u00f2 risultare quasi normale, ma il grafico live nel tempo mostra cali improvvisi e momentanei: segno di un filtro che ostacola il flusso in alcune condizioni, non di una pompa realmente usurata.',
 intervention:'Sostituire filtro e olio motore.'},

{id:'main-bearings', label:'Bronzine di banco/biella consumate', subsystem:'Lubrificazione', fuel:'benzina',
 caseText:'Rumore sordo e ritmico ("battito di biella"), pi\u00f9 evidente in accelerazione, che aumenta con il carico motore.',
 overrides:{'oil-pressure':{value:'1,0 bar', ok:false},'crank-axial':{value:'0,22 mm', ok:true}},
 dtc:[], sim:{oilPumpEff:0.55, vibLevel:2.8},
 explanation:'Il gioco eccessivo delle bronzine fa trafilare pi\u00f9 olio, riducendo la pressione a valle (1,0 bar) pur con pompa sana: da qui il collegamento con il caso "pompa olio", che per\u00f2 qui ha causa diversa. Vibrazione strutturale elevata.',
 intervention:'Sostituire le bronzine; controllare rettifica degli alberi se necessario.'},

{id:'oil-level-wrong', label:'Livello/viscosit\u00e0 olio errati', subsystem:'Lubrificazione', fuel:'benzina',
 caseText:'Rumori generali lievi, spia pressione olio intermittente solo in condizioni gravose.',
 overrides:{}, dtc:[], sim:{},
 explanation:'Tutte le misure rientrano quasi nella norma: non c\'\u00e8 un guasto meccanico reale, solo una manutenzione di base da ripristinare. Un buon "falso allarme" per non sostituire componenti inutilmente.',
 intervention:'Ripristinare livello e tipo di olio corretto secondo capitolato.'},

// --- RAFFREDDAMENTO ---
{id:'thermostat-closed', label:'Termostato bloccato chiuso', subsystem:'Raffreddamento', fuel:'benzina',
 caseText:'Surriscaldamento rapido; ventola e radiatore freddi al tatto nonostante il motore sia caldo.',
 overrides:{}, dtc:[], sim:{coolantMode:'overheat', coolantRiseRate:2.2},
 explanation:'La temperatura motore sale rapidamente e senza limite perch\u00e9 il circuito di raffreddamento non viene mai aperto verso il radiatore. Buon caso di diagnosi "solo da parametri", senza bisogno di strumenti manuali.',
 intervention:'Sostituire il termostato.'},

{id:'thermostat-open', label:'Termostato bloccato aperto', subsystem:'Raffreddamento', fuel:'benzina',
 caseText:'Il motore fatica a raggiungere temperatura di esercizio; consumi elevati, riscaldamento abitacolo scarso.',
 overrides:{}, dtc:[{code:'P0128', desc:'Temperatura refrigerante inferiore alla soglia termostato'}], sim:{coolantMode:'undertemp'},
 explanation:'La temperatura di esercizio viene raggiunta molto lentamente o mai: il termostato bloccato aperto fa circolare sempre il liquido verso il radiatore anche a motore freddo.',
 intervention:'Sostituire il termostato.'},

{id:'water-pump', label:'Pompa acqua con tenuta/cuscinetto usurati', subsystem:'Raffreddamento', fuel:'benzina',
 caseText:'Rumore di sfregamento/fischio dalla zona pompa acqua, possibile lieve perdita di liquido dal foro spia.',
 overrides:{}, dtc:[], sim:{vibLevel:2.0, coolantMode:'normal'},
 explanation:'Nessun codice diretto: la diagnosi \u00e8 acustica e visiva (rumore localizzato, perdita dal foro spia) pi\u00f9 una lieve vibrazione anomala in quella zona, con parametri di temperatura ancora nella norma.',
 intervention:'Sostituire la pompa acqua (spesso in abbinata alla cinghia/catena distribuzione se condivide l\'azionamento).'},

{id:'radiator-clogged', label:'Radiatore otturato internamente', subsystem:'Raffreddamento', fuel:'benzina',
 caseText:'Surriscaldamento solo sotto sforzo prolungato (autostrada, salita); rientra nella norma a basso carico.',
 overrides:{}, dtc:[], sim:{coolantMode:'conditional', coolantRiseRate:1.8},
 explanation:'A riposo e a basso carico tutto appare normale: il guasto si manifesta solo in condizioni di carico prolungato, quando il radiatore otturato non riesce pi\u00f9 a smaltire il calore. Un buon caso per insegnare a non fermarsi alla prima lettura normale.',
 intervention:'Lavaggio o sostituzione del radiatore.'},

// --- DIESEL ---
{id:'injector-worn', label:'Iniettori usurati/gocciolanti', subsystem:'Alimentazione diesel', fuel:'diesel',
 caseText:'Fumo nero/grigio, minor resa, rumore "diesel" accentuato, consumo carburante aumentato.',
 overrides:{}, dtc:[{code:'P0269', desc:'Contributo/bilanciamento cilindro 3'}],
 sim:{injectorBadCyl:3, injectorTrimPct:18},
 explanation:'La correzione di portata (trim) dell\'iniettore del cilindro 3 \u00e8 molto fuori range rispetto agli altri: segno di un iniettore usurato o gocciolante che la centralina sta gi\u00e0 compensando elettronicamente.',
 intervention:'Revisionare o sostituire l\'iniettore del cilindro 3.'},

{id:'injection-pump', label:'Pompa alta pressione in usura', subsystem:'Alimentazione diesel', fuel:'diesel',
 caseText:'Perdita di potenza generale, difficolt\u00e0 di avviamento a freddo, fumo nero in accelerazione.',
 overrides:{}, dtc:[{code:'P0087', desc:'Pressione rail carburante troppo bassa'}],
 sim:{railDeficitBar:380},
 explanation:'La pressione rail non raggiunge il valore richiesto, specialmente ad alto carico: il grafico live mostra un deficit costante rispetto al target, coerente con una pompa alta pressione che non riesce pi\u00f9 a fornire la portata necessaria.',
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
 explanation:'La vibrazione strutturale cresce con il regime motore in modo anomalo rispetto al normale: segno di uno squilibrio meccanico rotante (volano o massa bilanciatrice), che la centralina pu\u00f2 anche interpretare come un falso misfire da irregolarit\u00e0 di rotazione.',
 intervention:'Sostituire il volano ed eseguire una bilanciatura motore.'}
];

const diagOptions = faults.map(f=>({id:f.id, text:f.label}));
diagOptions.push({id:'intake-gasket', text:'Guarnizione collettore di aspirazione'});
diagOptions.push({id:'accessory-belt', text:'Cinghia servizi/accessori rotta'});
const diagSelect = document.getElementById('diagSelect');
diagOptions.forEach(o=>{ const opt=document.createElement('option'); opt.value=o.id; opt.textContent=o.text; diagSelect.appendChild(opt); });

/* ========================= STATO ========================= */
let baselineCache = {};
function loadSolved(){ try{ return JSON.parse(localStorage.getItem('engineSim_solved_v2') || '[]'); }catch(e){ return []; } }
let state = {
  currentFault: null, selectedTool: null, measured:{}, startTime:null,
  solved: loadSolved().filter(id=>faults.some(f=>f.id===id)),
  scanConnected:false
};

function pickFault(excludeId){
  const pool = faults.filter(f=>f.id!==excludeId);
  const list = pool.length? pool : faults;
  return list[Math.floor(Math.random()*list.length)];
}

function startCase(fault){
  state.currentFault = fault;
  baselineCache = baselineReadings(fault.fuel);
  state.selectedTool = null;
  state.measured = {};
  state.startTime = Date.now();
  state.scanConnected = false;
  state.simStart = Date.now();
  document.getElementById('caseText').textContent = fault.caseText;
  document.getElementById('caseFuelBadge').textContent = fault.fuel==='diesel' ? 'MOTORE DIESEL' : 'MOTORE BENZINA';
  document.getElementById('feedbackBox').className = 'feedback';
  document.getElementById('feedbackBox').innerHTML='';
  diagSelect.value='';
  stopScan();
  renderTools(); renderReadings(); renderMeasurePoints(); renderProgress();
}

function selectTool(toolId){
  state.selectedTool = (state.selectedTool===toolId)? null : toolId;
  renderTools(); renderMeasurePoints();
  const t = tools.find(t=>t.id===state.selectedTool);
  document.getElementById('toolHint').textContent = t
    ? `${t.name} selezionato: clicca sul punto corrispondente nello schema del motore.`
    : 'Seleziona uno strumento, poi clicca sul punto del motore da misurare.';
}
function renderTools(){ document.querySelectorAll('.tool-btn').forEach(b=>b.classList.toggle('selected', b.dataset.tool===state.selectedTool)); }
function renderMeasurePoints(){
  document.querySelectorAll('.measure-point').forEach(el=>{
    const point = el.dataset.point, toolReq = el.dataset.tool;
    el.classList.toggle('done', !!state.measured[point]);
    el.classList.toggle('active-tool', state.selectedTool===toolReq && !state.measured[point]);
  });
}

function getReading(point){
  const base = baselineCache[point];
  const ov = state.currentFault.overrides[point];
  return ov ? ov : base;
}


function renderReadings(){
  const body = document.getElementById('readingsBody');
  body.innerHTML='';
  const entries = Object.entries(state.measured);
  document.getElementById('emptyNote').style.display = entries.length? 'none':'block';
  entries.forEach(([point, data])=>{
    const tr = document.createElement('tr');
    const wetBtn = (data.canWet && !data.wetDone) ? `<button class="wet-btn" data-wet="${point}">Prova a umido</button>` : '';
    tr.innerHTML = `<td>${data.toolName}</td><td>${pointLabel(point)}</td><td>${data.value}${wetBtn}</td><td><span class="pill ${data.ok?'ok':'bad'}">${data.ok?'nella norma':'fuori norma'}</span></td>`;
    body.appendChild(tr);
    if(data.wetDone){
      const tr2 = document.createElement('tr'); tr2.className='wet-row';
      tr2.innerHTML = `<td>(a umido)</td><td>${pointLabel(point)}</td><td>${data.wetValue}</td><td><span class="pill ${data.wetOk?'ok':'bad'}">${data.wetOk?'nella norma':'fuori norma'}</span></td>`;
      body.appendChild(tr2);
    }
  });
  body.querySelectorAll('[data-wet]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const point = btn.dataset.wet;
      const ov = state.currentFault.overrides[point];
      const wet = (ov && ov.wet) ? ov.wet : {value: state.measured[point].value, ok:state.measured[point].ok};
      state.measured[point].wetDone = true;
      state.measured[point].wetValue = wet.value;
      state.measured[point].wetOk = wet.ok;
      renderReadings();
    });
  });
}
function pointLabel(point){
  if(point==='oil-pressure') return 'Mandata olio';
  if(point==='head-flatness') return 'Planarit\u00e0 testata';
  if(point==='crank-axial') return 'Gioco assiale';
  const [type,n] = point.split('-');
  return type==='valve' ? `Valvole cil. ${n}` : `Candela cil. ${n}`;
}
function renderProgress(){
  const row = document.getElementById('progressRow'); row.innerHTML='';
  faults.forEach(f=>{
    const d = document.createElement('div');
    d.className = 'progress-dot' + (state.solved.includes(f.id) ? ' solved' : '');
    d.title = f.label; row.appendChild(d);
  });
}

/* ========================= INTERAZIONE SCENA ========================= */
const svg = document.getElementById('engine');
const tooltip = document.getElementById('tooltip');
svg.addEventListener('click', (e)=>{
  const mp = e.target.closest('.measure-point');
  if(mp){ handleMeasureClick(mp); return; }
  const comp = e.target.closest('.component');
  if(comp) showInfo(comp, e);
});
svg.addEventListener('mousemove', (e)=>{
  if(tooltip.style.display==='block'){ tooltip.style.left=(e.pageX+14)+'px'; tooltip.style.top=(e.pageY+10)+'px'; }
});
document.addEventListener('click', (e)=>{ if(!e.target.closest('#engine')) tooltip.style.display='none'; });
function showInfo(comp, evt){
  const info = componentInfo[comp.dataset.info]; if(!info) return;
  tooltip.innerHTML = `<b>${info.name}</b>${info.text}`;
  tooltip.style.display='block'; tooltip.style.left=(evt.pageX+14)+'px'; tooltip.style.top=(evt.pageY+10)+'px';
}
function handleMeasureClick(mp){
  const point = mp.dataset.point, toolReq = mp.dataset.tool;
  if(state.measured[point]) return;
  if(!state.selectedTool){ flashHint('Seleziona prima uno strumento dal banco a destra.'); return; }
  if(state.selectedTool !== toolReq){ flashHint(`${tools.find(t=>t.id===state.selectedTool).name} non \u00e8 lo strumento adatto per questo punto.`); return; }
  const reading = getReading(point);
  const toolName = tools.find(t=>t.id===toolReq).name;
  const canWet = toolReq==='compressimetro';
  state.measured[point] = {value:reading.value, ok:reading.ok, toolName, canWet:!!canWet, wetDone:false};
  renderReadings(); renderMeasurePoints();
}
function flashHint(msg){
  const el = document.getElementById('toolHint'); const old = el.textContent;
  el.style.color='var(--bad)'; el.textContent=msg;
  setTimeout(()=>{el.style.color='';el.textContent=old;},1800);
}

/* ========================= DIAGNOSI ========================= */
document.getElementById('confirmBtn').addEventListener('click', ()=>{
  const choice = diagSelect.value; const box = document.getElementById('feedbackBox');
  if(!choice){ flashHint('Seleziona una diagnosi prima di confermare.'); return; }
  const fault = state.currentFault; const correct = choice === fault.id;
  box.className = 'feedback show ' + (correct?'correct':'wrong');
  box.innerHTML = `<h3>${correct?'Diagnosi corretta':'Diagnosi non corretta'}</h3><div>${fault.explanation}</div><div class="interv"><b>Intervento consigliato:</b> ${fault.intervention}</div>`;
  if(correct && !state.solved.includes(fault.id)){
    state.solved.push(fault.id);
    try{ localStorage.setItem('engineSim_solved_v2', JSON.stringify(state.solved)); }catch(e){}
    renderProgress();
  }
});
document.getElementById('newCaseBtn').addEventListener('click', ()=>{ startCase(pickFault(state.currentFault && state.currentFault.id)); });

/* ========================= TIMER ========================= */
function tick(){
  if(!state.startTime) return;
  const s = Math.floor((Date.now()-state.startTime)/1000);
  const mm=String(Math.floor(s/60)).padStart(2,'0'), ss=String(s%60).padStart(2,'0');
  const box = document.getElementById('timerBox'); box.textContent = `${mm}:${ss}`;
  box.classList.toggle('amber', s>=720 && s<900); box.classList.toggle('red', s>=900);
}
setInterval(tick, 1000);

/* ========================= SCANNER DIAGNOSTICO (stile Texa) ========================= */
const scanBtn = document.getElementById('scanBtn');
const scanPanel = document.getElementById('scanPanel');
const scanDot = document.getElementById('scanDot');
const scanStatusText = document.getElementById('scanStatusText');
const dtcList = document.getElementById('dtcList');
const liveGrid = document.getElementById('liveGrid');
let liveAnimHandle = null;
const chanBuffers = {};

const CHANNELS = [
  {key:'rpm', label:'Regime motore', unit:'giri/min', fmt:v=>Math.round(v)},
  {key:'oilP', label:'Pressione olio', unit:'bar', fmt:v=>v.toFixed(2)},
  {key:'coolant', label:'Temp. liquido', unit:'\u00b0C', fmt:v=>v.toFixed(1)},
  {key:'vib', label:'Vibrazione strutturale', unit:'mm/s', fmt:v=>v.toFixed(2)}
];
const DIESEL_CHANNELS = [
  {key:'rail', label:'Pressione rail', unit:'bar', fmt:v=>Math.round(v)},
  {key:'trim', label:'Trim iniettore (cil. max scarto)', unit:'%', fmt:v=>v.toFixed(1)}
];

function sampleChannel(key, t, fault){
  const s = fault.sim || {};
  switch(key){
    case 'rpm': {
      let base = 820 + Math.sin(t*1.3)*4;
      if(s.misfireCyl){
        const freq = base/120; // Hz, un evento di combustione per cilindro ogni 2 giri
        const phase = (t*freq) % 1;
        const pulse = Math.pow(Math.max(0, Math.cos(phase*2*Math.PI)), 10);
        base -= pulse * (s.misfireAmp||0);
      }
      return base + (Math.random()-0.5)*2;
    }
    case 'oilP': {
      const eff = s.oilPumpEff!=null ? s.oilPumpEff : 1;
      const rpmNow = sampleChannel('rpm', t, fault);
      let p = eff*(0.6 + 1.5*rpmNow/1000);
      if(s.oilDrop && (t%9)>7) p *= (1 - s.oilDrop); // cali momentanei (filtro intasato)
      return Math.max(0, p + (Math.random()-0.5)*0.05);
    }
    case 'coolant': {
      const mode = s.coolantMode || 'normal';
      if(mode==='overheat'){ return Math.min(128, 88 + (s.coolantRiseRate||1.5)*t); }
      if(mode==='undertemp'){ return Math.min(68, 20 + 6*t); }
      if(mode==='conditional'){ const cyc = (t%40); return cyc<28 ? 88+Math.random()*1 : Math.min(118, 88+(s.coolantRiseRate||1.5)*(cyc-28)); }
      return Math.min(90, 20 + 8*t) + (Math.random()-0.5)*0.6;
    }
    case 'vib': {
      const lvl = s.vibLevel!=null ? s.vibLevel : 1.0;
      return Math.max(0, lvl + Math.sin(t*9)*lvl*0.15 + (Math.random()-0.5)*0.15);
    }
    case 'rail': {
      const target = 1650; const deficit = s.railDeficitBar||0;
      return target - deficit + (Math.random()-0.5)*15;
    }
    case 'trim': {
      if(!s.injectorBadCyl) return (Math.random()-0.5)*2;
      return (s.injectorTrimPct||0) + (Math.random()-0.5)*1.5;
    }
  }
  return 0;
}

function phaseOffsetNow(t, fault){
  const s = fault.sim || {};
  const target = s.phaseOffsetDeg || 0;
  return target + (Math.random()-0.5)*0.6;
}

scanBtn.addEventListener('click', startScan);
document.getElementById('disconnectBtn').addEventListener('click', stopScan);

function startScan(){
  state.scanConnected = true;
  scanBtn.style.display='none'; scanPanel.style.display='block';
  scanDot.classList.add('on'); scanStatusText.textContent = 'Collegato \u2014 centralina motore';
  const fault = state.currentFault;
  dtcList.innerHTML = fault.dtc.length
    ? fault.dtc.map(d=>`<div class="dtc-item"><span class="code">${d.code}</span>${d.desc}</div>`).join('')
    : `<div class="dtc-none">Nessun codice guasto memorizzato \u2014 il sintomo potrebbe avere causa puramente meccanica.</div>`;

  const chans = CHANNELS.concat(fault.fuel==='diesel' ? DIESEL_CHANNELS : []);
  liveGrid.innerHTML = '';
  chans.forEach(c=>{
    chanBuffers[c.key] = new Array(60).fill(null);
    const div = document.createElement('div'); div.className='live-chan';
    div.innerHTML = `<div class="lbl"><span>${c.label}</span><span class="val" id="val-${c.key}">\u2014 ${c.unit}</span></div><canvas id="cv-${c.key}" width="300" height="56"></canvas>`;
    liveGrid.appendChild(div);
  });
  const phaseDiv = document.createElement('div'); phaseDiv.className='phase-wrap';
  phaseDiv.innerHTML = `<canvas id="cv-phase" width="90" height="90"></canvas><div class="phase-info">Correlazione camme / manovellismo<br><b id="val-phase">0,0\u00b0</b> di sfasamento</div>`;
  liveGrid.appendChild(phaseDiv);

  const start = performance.now();
  function frame(now){
    if(!state.scanConnected) return;
    const t = (now-start)/1000;
    chans.forEach(c=>{
      const v = sampleChannel(c.key, t, fault);
      const buf = chanBuffers[c.key]; buf.push(v); buf.shift();
      const valEl = document.getElementById('val-'+c.key); if(valEl) valEl.textContent = c.fmt(v)+' '+c.unit;
      drawSpark(document.getElementById('cv-'+c.key), buf);
    });
    const off = phaseOffsetNow(t, fault);
    document.getElementById('val-phase').textContent = off.toFixed(1)+'\u00b0';
    drawPhase(document.getElementById('cv-phase'), t, off);
    liveAnimHandle = requestAnimationFrame(frame);
  }
  liveAnimHandle = requestAnimationFrame(frame);
}
function stopScan(){
  state.scanConnected = false;
  if(liveAnimHandle) cancelAnimationFrame(liveAnimHandle);
  scanBtn.style.display='block'; scanPanel.style.display='none';
  scanDot.classList.remove('on'); scanStatusText.textContent='Non collegato alla centralina';
}
function drawSpark(canvas, buf){
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  const w=canvas.width, h=canvas.height;
  ctx.clearRect(0,0,w,h);
  const vals = buf.filter(v=>v!=null);
  if(vals.length<2) return;
  const min = Math.min(...vals), max = Math.max(...vals);
  const range = (max-min)||1;
  ctx.strokeStyle = '#7fd4c1'; ctx.lineWidth=1.6; ctx.beginPath();
  buf.forEach((v,i)=>{
    if(v==null) return;
    const x = (i/(buf.length-1))*w;
    const y = h - ((v-min)/range)*(h-8) - 4;
    i===0 || buf[i-1]==null ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
  });
  ctx.stroke();
}
function drawPhase(canvas, t, offsetDeg){
  if(!canvas) return;
  const ctx = canvas.getContext('2d'); const w=canvas.width, h=canvas.height;
  ctx.clearRect(0,0,w,h);
  const cx=w/2, cy=h/2, r=34;
  ctx.strokeStyle='#2c3b48'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.stroke();
  const baseAngle = t*1.2; // rotazione lenta per leggibilit\u00e0
  // manovellismo (riferimento)
  const a1 = baseAngle;
  ctx.fillStyle='#5fa8d6';
  ctx.beginPath(); ctx.arc(cx+Math.cos(a1)*r, cy+Math.sin(a1)*r, 4.5, 0, Math.PI*2); ctx.fill();
  // camme (con offset)
  const a2 = baseAngle + offsetDeg*Math.PI/180;
  ctx.fillStyle='#f2a541';
  ctx.beginPath(); ctx.arc(cx+Math.cos(a2)*r, cy+Math.sin(a2)*r, 4.5, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle='#93a6b5'; ctx.font='9px IBM Plex Mono'; ctx.textAlign='center';
  ctx.fillText('manov.', cx, cy+r+14);
}

/* ========================= AVVIO ========================= */
startCase(pickFault(null));
