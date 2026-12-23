'use strict';
const KEY='tradelab_v1';
const $=s=>document.querySelector(s);
const r2=x=>Math.round((x+Number.EPSILON)*100)/100;
const L=(it,en)=>S.lang==='en'?en:it;

// [id, nome IT, name EN, tipo, prezzo, rendimento, volatilità, dividendo, P/E, settore, desc IT, desc EN]
const A=[
['NVX','Novatech','Novatech','s',180,.12,.38,.004,35,'tech','Software e chip','Software and chips'],
['VLT','Voltauto','Voltauto','s',95,.10,.50,0,60,'ev','Auto elettriche','Electric cars'],
['MKT','MercatoPiù','MarketPlus','s',55,.07,.22,.022,18,'retail','Grande distribuzione','Retail chain'],
['ENR','Energia Nord','North Energy','s',42,.07,.28,.045,10,'energy','Petrolio, gas e rinnovabili','Oil, gas and renewables'],
['SP5','ETF S&P 500','S&P 500 ETF','e',520,.08,.16,.013,24,'eq','500 grandi aziende USA','500 large US companies'],
['WLD','ETF MSCI World','MSCI World ETF','e',100,.075,.15,.015,21,'eq','Aziende dei Paesi sviluppati','Developed-market companies'],
['NDQ','ETF Nasdaq 100','Nasdaq 100 ETF','e',440,.10,.23,.006,31,'tech','100 aziende, molta tecnologia','100 companies, tech heavy'],
['AGG','ETF Obblig. Globale','Global Bond ETF','e',48,.03,.06,.028,0,'bond','Migliaia di obbligazioni','Thousands of bonds'],
['GOV','Titolo di Stato 5 anni','5-year Government Bond','b',100,0,.025,.035,0,'bond','Cedola fissa 3,5% annuo, prezzo quasi stabile','Fixed 3.5% yearly coupon, fairly stable price'],
['LIQ','Fondo monetario','Money market fund','b',100,.025,0,0,0,'cash','Liquidità a rendimento fisso: 2,5% annuo','Fixed-return cash: 2.5% per year']
].map(a=>({id:a[0],it:a[1],en:a[2],t:a[3],p:a[4],mu:a[5],vol:a[6],dy:a[7],pe:a[8],sec:a[9],dit:a[10],den:a[11]}));
const AS=Object.fromEntries(A.map(a=>[a.id,a]));
const name=a=>L(a.it,a.en);

const C={IT:['Italia','Italy','EUR',.26],US:['USA','USA','USD',.15],DE:['Germania','Germany','EUR',.26375],GB:['Regno Unito','United Kingdom','GBP',.20],ES:['Spagna','Spain','EUR',0],FR:['Francia','France','EUR',.30]};
// Scenari: extra rendimento annuo per settore e moltiplicatore di volatilità
const SC={
normal:['Mercato normale','Normal market',{},1,'I prezzi seguono la loro volatilità abituale.','Prices follow their usual volatility.'],
boom:['Boom tecnologico','Tech boom',{tech:.35,ev:.25,eq:.06},1.2,'Entusiasmo per la tecnologia: i titoli tech corrono, ma oscillano di più.','Tech excitement: tech assets rally but swing more.'],
crash:['Crollo stile 2008','2008-style crash',{tech:-.55,ev:-.65,retail:-.3,energy:-.45,eq:-.4,bond:.03},2,'Panico e vendite diffuse. Le obbligazioni di qualità e la liquidità tendono a reggere meglio.','Widespread panic selling. Quality bonds and cash tend to hold up better.'],
infl:['Inflazione alta','High inflation',{tech:-.15,ev:-.18,retail:-.07,energy:.18,eq:-.06,bond:-.09},1.3,'I prezzi al consumo salgono e i tassi pure: le obbligazioni soffrono, l’energia spesso tiene.','Consumer prices and rates rise: bonds suffer, energy often holds up.']};

const taxRate=()=>C[S.cc][3];
function tax(g){
 if(!S.real||g<=0)return 0;
 if(S.cc!=='ES')return r2(g*taxRate());
 let t=0,low=0;
 for(const [top,k] of [[6000,.19],[50000,.21],[200000,.23],[300000,.27],[Infinity,.28]]){if(g>low)t+=(Math.min(g,top)-low)*k;low=top}
 return r2(t);
}
const money=x=>new Intl.NumberFormat(S.lang==='en'?'en-GB':'it-IT',{style:'currency',currency:C[S.cc][2]}).format(x);
const pct=x=>(x>=0?'+':'')+x.toFixed(2)+'%';
const cls=x=>x>=0?'up':'dn';
const date=d=>new Date(Date.UTC(2027,0,1)+d*864e5).toLocaleDateString(S.lang==='en'?'en-GB':'it-IT',{timeZone:'UTC'});
const rnd=()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*Math.PI*Math.random());

function fresh(o={}){
 const s={v:1,setup:false,tut:false,lang:'it',cc:'IT',cap:10000,real:true,guided:true,sc:'normal',day:0,cash:10000,px:{},hist:{},pos:{},ord:[],log:[],ph:[],acc:{},...o};
 for(const a of A){
  let p=a.p;const h=[p];
  for(let i=0;i<59;i++){p/=Math.exp((a.mu-a.vol*a.vol/2)*7/365+a.vol*Math.sqrt(7/365)*rnd());h.unshift(r2(p))}
  s.px[a.id]=a.p;s.hist[a.id]=h;
 }
 s.ph=[[0,s.cash]];return s;
}
// Ricostruisce uno stato valido da un salvataggio (locale o importato)
function clean(d){
 if(!d||d.v!==1||!d.px)throw Error('bad save');
 const n=(x,def=0)=>Number.isFinite(x)&&x>=0?x:def;
 const s=fresh({setup:!!d.setup,tut:!!d.tut,lang:d.lang==='en'?'en':'it',cc:C[d.cc]?d.cc:'IT',cap:n(d.cap,10000)||10000,real:!!d.real,guided:!!d.guided,sc:SC[d.sc]?d.sc:'normal',day:Math.floor(n(d.day)),cash:r2(n(d.cash))});
 for(const a of A){
  s.px[a.id]=n(d.px[a.id],a.p)||a.p;
  const h=d.hist?.[a.id];if(Array.isArray(h)&&h.length)s.hist[a.id]=h.slice(-150).map(x=>n(x,a.p));
  const p=d.pos?.[a.id];if(p&&n(p.q)>0)s.pos[a.id]={q:p.q,c:n(p.c)};
 }
 for(const k of [...A.map(a=>a.id),'cash'])s.acc[k]=n(d.acc?.[k]);
 s.ord=(d.ord||[]).filter(o=>AS[o.id]&&n(o.amt)>0&&n(o.lim)>0).map(o=>({id:o.id,side:o.side==='sell'?'sell':'buy',amt:o.amt,lim:o.lim}));
 s.log=(d.log||[]).filter(l=>AS[l.id]).map(l=>({d:n(l.d),id:l.id,side:l.side==='sell'?'sell':'buy',q:n(l.q),p:n(l.p),fee:n(l.fee),tax:n(l.tax),pl:Number.isFinite(l.pl)?l.pl:0,drop:Number.isFinite(l.drop)?l.drop:0}));
 if(Array.isArray(d.ph)&&d.ph.length)s.ph=d.ph.slice(-300).map(x=>[n(x?.[0]),n(x?.[1])]);
 return s;
}
let S,tab='port',sel='WLD',side='buy',type='mkt',amt='',lim='',msg='',chart,step=0;
try{S=clean(JSON.parse(localStorage.getItem(KEY)))}catch{S=fresh()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch{msg=L('Salvataggio non disponibile in questo browser.','Saving is unavailable in this browser.')}}

const held=id=>S.pos[id]?r2(S.pos[id].q*S.px[id]):0;
const invested=()=>r2(A.reduce((t,a)=>t+held(a.id),0));
const total=()=>r2(S.cash+invested());

function trade(id,sd,value){
 const p=S.px[id],fee=S.real?1:0,pos=S.pos[id]||{q:0,c:0};
 if(!(value>0))return L('Inserisci un importo valido.','Enter a valid amount.');
 let q,t=0,pl=0,drop=0;
 if(sd==='buy'){
  value=r2(value);
  if(r2(value+fee)>S.cash)return L('Liquidità insufficiente (considera la commissione).','Not enough cash (remember the fee).');
  q=value/p;S.cash=r2(S.cash-value-fee);S.pos[id]={q:pos.q+q,c:r2(pos.c+value+fee)};
 }else{
  if(!pos.q)return L('Non possiedi questo strumento.','You do not own this asset.');
  q=value>=held(id)*.999?pos.q:Math.min(pos.q,value/p);
  const gross=r2(q*p),cost=r2(pos.c*q/pos.q);
  if(r2(S.cash+gross-fee)<0)return L('L’importo non copre la commissione.','The amount does not cover the fee.');
  pl=r2(gross-fee-cost);t=tax(pl);S.cash=r2(S.cash+gross-fee-t);
  const h=S.hist[id],old=h[Math.max(0,h.length-6)];drop=r2((p/old-1)*100);
  if(q===pos.q)delete S.pos[id];else S.pos[id]={q:pos.q-q,c:r2(pos.c-cost)};
 }
 S.log.push({d:S.day,id,side:sd,q,p,fee,tax:t,pl,drop});
 S.ph.push([S.day,total()]);
 return '';
}
function credit(k){
 const gross=Math.floor((S.acc[k]||0)*100)/100;if(gross<=0)return 0;
 S.acc[k]-=gross;const net=r2(gross-(S.real?tax(gross):0));S.cash=r2(S.cash+net);return net;
}
function advance(days){
 const before={...S.px},v0=total(),n0=S.log.length,sc=SC[S.sc];let int=0,div=0;
 const every=days>31?30:days>1?5:1;
 for(let i=1;i<=days;i++){
  S.day++;
  S.acc.cash=(S.acc.cash||0)+S.cash*.02/365;
  int=r2(int+credit('cash'));
  for(const a of A){
   const vol=a.vol*sc[3],mu=a.mu+(sc[2][a.sec]||0);
   S.px[a.id]=Math.max(.01,S.px[a.id]*Math.exp((mu-vol*vol/2)/365+vol*Math.sqrt(1/365)*rnd()));
   if(S.pos[a.id])S.acc[a.id]=(S.acc[a.id]||0)+S.pos[a.id].q*S.px[a.id]*a.dy/365;
   if(S.day%90===0)div=r2(div+credit(a.id));
   if(i%every===0||i===days){const h=S.hist[a.id];h.push(r2(S.px[a.id]));if(h.length>150)h.shift()}
  }
  S.ord=S.ord.filter(o=>{
   const hit=o.side==='buy'?S.px[o.id]<=o.lim:S.px[o.id]>=o.lim;
   if(!hit)return true;
   trade(o.id,o.side,o.amt);return false;
  });
  if(i%every===0||i===days){S.ph.push([S.day,total()]);if(S.ph.length>300)S.ph.shift()}
 }
 save();render();
 if(S.guided||S.log.length<3)explain(days,before,v0,int,div,S.log.length-n0);
}
function explain(days,before,v0,int,div,done){
 let list=A.filter(a=>S.pos[a.id]);if(!list.length)list=['NVX','WLD','LIQ'].map(i=>AS[i]);
 const lines=list.map(a=>{const c=(S.px[a.id]/before[a.id]-1)*100;return `<p>${name(a)}: <b class="${cls(c)}">${pct(c)}</b></p>`}).join('');
 const sc=SC[S.sc],d=r2(total()-v0);
 open(`<h2>${L('Cosa è cambiato?','What changed?')}</h2>
 <p>${L('Il tuo patrimonio è variato di','Your total wealth changed by')} <b class="${cls(d)}">${money(d)}</b> (${days} ${L('giorni','days')}).</p>${lines}
 <p>${L('Interessi sulla liquidità','Interest on cash')}: ${money(int)}. ${L('Dividendi e cedole','Dividends and coupons')}: ${money(div)}.${done?' '+L('Ordini limite eseguiti: ','Limit orders filled: ')+done:''}</p>
 <h3>${L('Perché è cambiato?','Why did it change?')}</h3>
 <p>${L(sc[4],sc[5])} ${L('Ogni prezzo ha anche una parte casuale: più alta è la volatilità, più grandi sono i salti. Dividendi e cedole arrivano ogni 90 giorni; gli interessi reinvestiti generano altri interessi (interesse composto).','Each price also has a random part: higher volatility means bigger jumps. Dividends and coupons arrive every 90 days; reinvested interest earns more interest (compounding).')}</p>
 <h3>${L('Come capire l’andatura di un titolo?','How do I read an asset’s direction?')}</h3>
 <p>${L('Guarda tutto il grafico, da sinistra a destra. I piccoli zig-zag sono rumore; conta la direzione su molti mesi. Nemmeno un trend passato garantisce il futuro.','Look at the whole chart, left to right. Small zig-zags are noise; what matters is the direction over many months. A past trend does not guarantee the future.')}</p>
 <button class="main" data-a="close">${L('Ho capito','Got it')}</button>`);
}
function open(html){const m=$('#m');m.innerHTML=html;if(!m.open)m.showModal()}
const close=()=>$('#m').close();

const INFO={
pe:['P/E','P/E','Prezzo diviso utile per azione: quanti euro paghi per 1 euro di utile annuo. Sul broker lo trovi nella scheda del titolo; confrontalo tra aziende dello stesso settore.','Price divided by earnings per share: what you pay for 1 unit of yearly profit. Brokers show it on the asset page; compare companies in the same sector.'],
vol:['Volatilità','Volatility','Quanto il prezzo oscilla. Con il 40% annuo sono normali forti salite e discese. Investi in titoli volatili solo soldi che non ti servono presto.','How much the price swings. At 40% per year, big rises and falls are normal. Only put money you will not need soon into volatile assets.'],
div:['Dividendo','Dividend','Parte degli utili pagata ai soci. Su un broker arriva in contanti, spesso già tassata; non è garantito.','A share of profits paid to owners. A broker pays it in cash, often after tax; it is not guaranteed.'],
etf:['ETF','ETF','Un fondo quotato che contiene molti titoli: con un acquisto diversifichi. Ha un costo annuo (TER), qui non simulato.','A listed fund holding many securities: one purchase diversifies you. It has a yearly cost (TER), not simulated here.'],
ord:['Ordine Market/Limit','Market/Limit order','Market: compri o vendi subito al prezzo disponibile. Limit: solo al tuo prezzo o migliore; può non essere mai eseguito.','Market: buy or sell now at the available price. Limit: only at your price or better; it may never fill.'],
gain:['Plusvalenza','Capital gain','Guadagno quando vendi a più di quanto hai pagato. Si tassa alla vendita; sul broker la gestione dipende dal Paese e dal tipo di conto.','Profit when you sell for more than you paid. It is taxed on sale; how the broker handles it depends on country and account type.']};
const i=k=>`<button class="i" data-a="info" data-v="${k}" aria-label="info">i</button>`;

function tutorial(){
 const rate=S.cc==='ES'?'19–28%':(taxRate()*100).toLocaleString(S.lang)+'%';
 const P=[
 [L('Come funziona la Borsa','How the stock market works'),L('È un mercato dove si comprano e vendono pezzi di aziende e prestiti. Il prezzo nasce dall’incontro tra chi compra e chi vende. Un’<b>azione</b> è una quota di una sola azienda. Un <b>ETF</b> è un paniere di tanti titoli. Un’<b>obbligazione</b> è un prestito che ti paga interessi. La <b>liquidità remunerata</b> sono soldi fermi che rendono poco ma con rischio molto basso.','It is a market for pieces of companies and loans. Price comes from buyers meeting sellers. A <b>stock</b> is a share of one company. An <b>ETF</b> is a basket of many securities. A <b>bond</b> is a loan that pays you interest. <b>Interest-bearing cash</b> earns little with very low risk.')],
 [L('Rischio, rendimento, volatilità','Risk, return, volatility'),L('Il <b>rendimento</b> è quanto guadagni. Il <b>rischio</b> è la possibilità di perdere o di non raggiungere l’obiettivo. La <b>volatilità</b> misura quanto il prezzo oscilla. Di solito un rendimento atteso più alto richiede di accettare più rischio, senza garanzie.','<b>Return</b> is what you earn. <b>Risk</b> is the chance of losing or missing your goal. <b>Volatility</b> measures price swings. Higher expected return usually means accepting more risk, with no guarantee.')],
 [L('Interesse composto','Compound interest'),L('Gli interessi generano altri interessi. Con 1.000 al 7% annuo hai circa 1.967 dopo 10 anni e 7.612 dopo 30. Indovinare il momento giusto (market timing) è molto difficile: restare investiti a lungo di solito conta di più.','Interest earns interest. 1,000 at 7% a year becomes about 1,967 after 10 years and 7,612 after 30. Timing the market is very hard: staying invested for long usually matters more.')],
 [L('P/E, dividendi, diversificazione','P/E, dividends, diversification'),L('Il <b>P/E</b> dice quanto paghi per 1 di utile annuo. I <b>dividendi</b> sono utili distribuiti ai soci. <b>Diversificare</b> vuol dire non mettere tutto su un titolo: se uno crolla, gli altri possono attutire il colpo.','<b>P/E</b> shows what you pay for 1 of yearly profit. <b>Dividends</b> are profits paid to owners. <b>Diversifying</b> means not putting everything in one asset: if one crashes, others can soften the blow.')],
 [L('Ordine di mercato e limite','Market and limit orders'),L('<b>Mercato</b>: esegui subito. <b>Limite</b>: scegli il prezzo massimo per comprare o minimo per vendere, e aspetti. Qui gli ordini limite si controllano quando avanzi il tempo.','<b>Market</b>: execute now. <b>Limit</b>: set the highest buy or lowest sell price and wait. Here limit orders are checked when you advance time.')],
 [L('Costi e tasse','Costs and taxes'),L(`Con la modalità reale paghi 1 di commissione per ordine. Sulle plusvalenze si applica un’aliquota di ${rate} (${C[S.cc][0]}), trattenuta anche su interessi e dividendi. È un <b>modello semplificato a scopo educativo</b>: niente compensazione delle perdite, franchigie o cambi valuta. Le regole reali sono diverse e cambiano.`,`In real mode each order costs a fee of 1. Capital gains are taxed at ${rate} (${C[S.cc][1]}), also withheld on interest and dividends. This is a <b>simplified educational model</b>: no loss offsetting, allowances or currency conversion. Real rules differ and change.`)]];
 const [h,t]=P[step];
 open(`<progress max="${P.length}" value="${step+1}"></progress><h2>${h}</h2><p>${t}</p><div class="row between"><button data-a="skip">${L('Salta Tutorial','Skip tutorial')}</button><span class="row">${step?`<button data-a="prev">${L('Indietro','Back')}</button>`:''}<button class="main" data-a="${step<P.length-1?'next':'skip'}">${step<P.length-1?L('Avanti','Next'):L('Inizia','Start')}</button></span></div>`);
}
function mentor(){
 const T=total(),out=[],val=t=>A.filter(a=>a.t===t).reduce((s,a)=>s+held(a.id),0);
 for(const a of A)if(a.t==='s'&&T&&held(a.id)/T>.7)out.push(L(`Attenzione: oltre il 70% del capitale è su ${a.it}. Valuta di diversificare.`,`Careful: over 70% of your money is in ${a.en}. Consider diversifying.`));
 if(!invested())out.push(L('Sei tutto in liquidità. Prova a investire una piccola parte e osserva cosa succede.','You are all in cash. Try investing a small part and watch what happens.'));
 else if(val('s')/T>.8)out.push(L('Le azioni singole pesano più dell’80%: aspettati forti oscillazioni.','Single stocks are over 80%: expect large swings.'));
 if(val('s')&&val('e'))out.push(L('Ottima mossa: hai sia azioni sia ETF.','Good move: you hold both stocks and ETFs.'));
 if(S.log.some(l=>l.side==='sell'&&l.pl<0&&l.drop<0&&l.drop>-10))out.push(L('Hai venduto in perdita dopo un piccolo calo. Chiediti se era cambiato qualcosa o era solo rumore.','You sold at a loss after a small dip. Ask whether anything had changed or it was just noise.'));
 if(S.real&&S.log.length>10)out.push(L('Molte operazioni: commissioni e tasse riducono il rendimento.','Many trades: fees and taxes reduce your return.'));
 return (out.length?out:[L('Situazione equilibrata. Ricorda il tuo orizzonte temporale.','Looks balanced. Keep your time horizon in mind.')]).map(x=>`<p>${x}</p>`).join('');
}
const opts=(o,v)=>Object.entries(o).map(([k,x])=>`<option value="${k}"${k===v?' selected':''}>${L(x[0],x[1])}</option>`).join('');
const countrySel=()=>`<label>${L('Lingua','Language')}<select data-c="lang">${opts({it:['Italiano','Italiano'],en:['English','English']},S.lang)}</select></label><label>${L('Paese / regime fiscale','Country / tax regime')}<select data-c="cc">${opts(C,S.cc)}</select></label>`;
const toggle=(k,t)=>`<label><input type="checkbox" data-c="${k}"${S[k]?' checked':''}> ${t}</label>`;
const row=a=>{const h=S.hist[a.id],c=(S.px[a.id]/h[Math.max(0,h.length-13)]-1)*100;return `<button class="asset${sel===a.id&&tab==='mkt'?' on':''}" data-a="sel" data-v="${a.id}"><span><b>${name(a)}</b><br><span class="mu">${a.id} ${S.pos[a.id]?money(held(a.id)):''}</span></span><span>${money(S.px[a.id])}<br><span class="${cls(c)}">${pct(c)}</span></span></button>`};

function panel(a){
 const pos=S.pos[a.id],g=pos?r2(held(a.id)-pos.c):0;
 return `<div class="card" id="panel"><h2>${name(a)} ${a.t==='e'?i('etf'):''}</h2><p class="mu">${L(a.dit,a.den)}</p>
 <p>${L('Rendimento atteso','Expected return')}: ${((a.id==='GOV'?a.dy:a.mu+a.dy)*100).toFixed(1)}%<br>${L('Volatilità','Volatility')} ${i('vol')}: ${(a.vol*100).toFixed(1)}%<br>${L('Dividendo/cedola','Dividend/coupon')} ${i('div')}: ${(a.dy*100).toFixed(1)}%${a.pe?`<br>P/E ${i('pe')}: ${a.pe}`:''}</p>
 ${pos?`<p>${L('Posizione','Position')}: ${money(held(a.id))} <span class="${cls(g)}">${money(g)}</span> ${i('gain')}</p>`:''}
 <div class="row"><button class="${side==='buy'?'on':''}" data-a="side" data-v="buy">${L('Compra','Buy')}</button><button class="${side==='sell'?'on':''}" data-a="side" data-v="sell">${L('Vendi','Sell')}</button></div>
 <label>${L('Tipo di ordine','Order type')} ${i('ord')}<select data-c="type">${opts({mkt:['Market','Market'],lim:['Limit','Limit']},type)}</select></label>
 <label>${L('Importo','Amount')} (${C[S.cc][2]})<input id="amt" type="number" min="0" step="0.01" inputmode="decimal" value="${amt}"></label>
 ${type==='lim'?`<label>${L('Prezzo limite','Limit price')}<input id="lim" type="number" min="0" step="0.01" inputmode="decimal" value="${lim}"></label>`:''}
 <p class="mu">${L('Disponibile','Available')}: ${money(side==='buy'?S.cash:held(a.id))}. ${S.real?L('Commissione','Fee')+': '+money(1):''}</p>
 <div class="row"><button data-a="max">Max</button><button class="main" data-a="go">${L('Conferma ordine','Confirm order')}</button></div><p role="status">${msg}</p></div>`;
}
function render(){
 document.documentElement.lang=S.lang;
 if(chart){chart.destroy();chart=null}
 $('#nav').innerHTML=S.setup?Object.entries({port:L('Portafoglio','Portfolio'),mkt:L('Mercati','Markets'),learn:L('Impara','Learn'),me:L('Profilo','Profile')}).map(([k,v])=>`<button class="${tab===k?'on':''}" data-a="tab" data-v="${k}">${v}</button>`).join(''):'';
 $('#top').innerHTML=S.setup?`<div class="row between"><b>TradeLab <span class="mu">${L('conto virtuale','virtual account')}</span></b><span class="mu">${date(S.day)}</span></div><div class="row"><button data-a="adv" data-v="1">+1 ${L('Giorno','Day')}</button><button data-a="adv" data-v="30">+1 ${L('Mese','Month')}</button><button data-a="adv" data-v="365">+1 ${L('Anno','Year')}</button><select data-c="sc" aria-label="${L('Scenario','Scenario')}">${opts(SC,S.sc)}</select></div>`:'';
 const V=$('#view');let data,labels;
 if(!S.setup){V.innerHTML=`<div class="card"><h1>TradeLab</h1><p>${L('Impara a investire con soldi finti.','Learn to invest with play money.')}</p>${countrySel()}<label>${L('Capitale iniziale','Starting capital')}<input id="cap" type="number" min="1" max="1000000000" step="0.01" inputmode="decimal" value="${S.cap||''}"></label><p role="status">${msg}</p>${toggle('real',L('Costi e tasse reali','Real costs and taxes'))}<button class="main" data-a="start">${L('Apri il conto virtuale','Open virtual account')}</button></div>`;return}
 const box=`<div class="chart"><canvas id="cv" role="img" aria-label="${L('Grafico','Chart')}"></canvas></div>`;
 if(tab==='port'){
  const g=r2(total()-S.cap);
  V.innerHTML=`<div class="cols"><div><div class="card"><p class="mu">${L('Saldo totale','Total balance')}</p><h1>${money(total())}</h1><p class="${cls(g)}">${money(g)} (${pct(g/S.cap*100)})</p><p>${L('Liquidità (2% annuo)','Cash (2% a year)')}: ${money(S.cash)}<br>${L('Valore investito','Invested value')}: ${money(invested())}</p>${box}</div><div class="card"><h2>${L('Posizioni','Positions')}</h2>${A.filter(a=>S.pos[a.id]).map(row).join('')||`<p class="mu">${L('Nessuna posizione. Vai su Mercati per comprare.','No positions. Go to Markets to buy.')}</p>`}</div></div>
  <div><div class="card"><h2>${L('Consigli del Mentor','Mentor tips')}</h2>${mentor()}</div><div class="card"><h2>${L('Diario','Journal')}</h2>${S.ord.map((o,n)=>`<p>${L('In attesa','Pending')}: ${o.side==='buy'?L('compra','buy'):L('vendi','sell')} ${o.id} @ ${money(o.lim)} <button data-a="cancel" data-v="${n}">${L('Annulla','Cancel')}</button></p>`).join('')}${S.log.slice(-15).reverse().map(l=>`<p class="mu">${date(l.d)}: ${l.side==='buy'?L('comprato','bought'):L('venduto','sold')} ${l.id}, ${money(r2(l.q*l.p))}${l.side==='sell'?`, ${L('risultato','result')} ${money(r2(l.pl-l.tax))}, ${L('tasse','tax')} ${money(l.tax)}`:''}</p>`).join('')}</div></div></div>`;
  data=S.ph.map(x=>x[1]);labels=S.ph.map(x=>date(x[0]));
 }else if(tab==='mkt'){
  V.innerHTML=`<div class="cols"><div><div class="card"><h2>${name(AS[sel])} ${money(S.px[sel])}</h2>${box}</div>${[['s',L('Azioni singole','Single stocks')],['e','ETF'],['b',L('Obbligazioni e liquidità','Bonds and cash')]].map(([t,h])=>`<div class="card"><h2>${h}</h2>${A.filter(a=>a.t===t).map(row).join('')}</div>`).join('')}</div><div>${panel(AS[sel])}</div></div>`;
  data=S.hist[sel];labels=data.map((_,n)=>String(n+1));
 }else if(tab==='learn'){
  V.innerHTML=`<div class="card"><h2>${L('Impara','Learn')}</h2><button class="main" data-a="tut">${L('Rivedi Tutorial','Replay tutorial')}</button>${toggle('guided',L('Modalità Guidata','Guided mode'))}</div>${Object.keys(INFO).map(k=>{const x=INFO[k];return `<div class="card"><h3>${L(x[0],x[1])}</h3><p>${L(x[2],x[3])}</p></div>`}).join('')}`;
 }else{
  V.innerHTML=`<div class="card"><h2>${L('Profilo','Profile')}</h2>${countrySel()}${toggle('real',L('Costi e tasse reali','Real costs and taxes'))}${toggle('guided',L('Modalità Guidata','Guided mode'))}<p class="mu">${L('Cambiare Paese cambia simbolo e aliquota, senza conversione valutaria.','Changing country changes symbol and tax rate, with no currency conversion.')}</p><div class="row"><button data-a="export">${L('Esporta Salvataggio (JSON)','Export save (JSON)')}</button><label class="file">${L('Importa Salvataggio (JSON)','Import save (JSON)')}<input type="file" accept=".json,application/json" data-c="file" hidden></label><button class="dn" data-a="wipe">${L('Elimina Salvataggi','Delete saves')}</button></div><p role="status">${msg}</p></div>`;
 }
 if(data&&window.Chart){
  const col=data[data.length-1]>=data[0]?'#00d26a':'#ff4d4f';
  chart=new Chart($('#cv'),{type:'line',data:{labels,datasets:[{data,borderColor:col,borderWidth:2,pointRadius:data.length<2?4:0,tension:.15}]},options:{maintainAspectRatio:false,animation:false,interaction:{intersect:false,mode:'index'},plugins:{legend:{display:false}},scales:{x:{display:false},y:{ticks:{color:'#9297a0'},grid:{color:'#1b1d20'}}}}});
 }
}
const ACT={
 tab:v=>{tab=v;msg='';render()},
 sel:v=>{sel=v;tab='mkt';amt=lim=msg='';render();if(innerWidth<900)$('#panel').scrollIntoView()},
 side:v=>{side=v;msg='';render()},
 max:()=>{amt=String(Math.max(0,side==='buy'?r2(S.cash-(S.real?1:0)):held(sel)));render()},
 go:()=>{
  const v=Number(amt),p=Number(lim);
  if(type==='mkt'){msg=trade(sel,side,v)||L('Ordine eseguito.','Order filled.')}
  else if(!(v>0&&p>0))msg=L('Inserisci importo e prezzo limite.','Enter amount and limit price.');
  else if(side==='sell'&&!S.pos[sel])msg=L('Non possiedi questo strumento.','You do not own this asset.');
  else{S.ord.push({id:sel,side,amt:r2(v),lim:r2(p)});msg=L('Ordine limite in attesa: avanza il tempo.','Limit order pending: advance time.')}
  save();render();
 },
 cancel:v=>{S.ord.splice(Number(v),1);save();render()},
 adv:v=>advance(Number(v)),
 start:()=>{const c=r2(S.cap);if(!(c>=1&&c<=1e9)){msg=L('Inserisci un importo tra 1 e 1.000.000.000.','Enter an amount between 1 and 1,000,000,000.');render();return}msg='';S=fresh({setup:true,lang:S.lang,cc:S.cc,cap:c,cash:c,real:S.real});save();render();step=0;tutorial()},
 info:v=>{const x=INFO[v];open(`<h2>${L(x[0],x[1])}</h2><p>${L(x[2],x[3])}</p><button class="main" data-a="close">${L('Chiudi','Close')}</button>`)},
 tut:()=>{step=0;tutorial()},
 next:()=>{step++;tutorial()},
 prev:()=>{step--;tutorial()},
 skip:()=>{S.tut=true;save();close()},
 close,
 export:()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='tradelab-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)},
 wipe:()=>open(`<h2>${L('Eliminare tutti i salvataggi?','Delete all saved data?')}</h2><p>${L('L’azione è definitiva.','This cannot be undone.')}</p><div class="row"><button data-a="close">${L('Annulla','Cancel')}</button><button class="dn" data-a="erase">${L('Elimina','Delete')}</button></div>`),
 erase:()=>{try{localStorage.removeItem(KEY)}catch{}S=fresh();tab='port';amt=lim=msg='';close();render()}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)ACT[b.dataset.a](b.dataset.v)});
document.addEventListener('input',e=>{if(e.target.id==='amt')amt=e.target.value;if(e.target.id==='lim')lim=e.target.value;if(e.target.id==='cap')S.cap=Number(e.target.value)});
document.addEventListener('change',async e=>{
 const k=e.target.dataset.c;if(!k)return;
 if(k==='file'){
  const f=e.target.files[0];if(!f)return;
  try{S=clean(JSON.parse(await f.text()));msg=L('Salvataggio importato.','Save imported.')}catch{msg=L('File non valido.','Invalid file.')}
 }else if(k==='type')type=e.target.value;
 else if(k==='real'||k==='guided')S[k]=e.target.checked;
 else S[k]=e.target.value;
 if(S.setup||k==='file')save();
 render();
});
// Chiudere il tutorial con Esc equivale a saltarlo
$('#m').addEventListener('cancel',()=>{if(S.setup&&!S.tut){S.tut=true;save()}});
render();
if(S.setup&&!S.tut)tutorial();
