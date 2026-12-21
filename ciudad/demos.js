// Demos de la web anterior (Hub, agenda, Claudio y simulador), traídas tal cual del index.html publicado.
(function(){
var $=function(s,r){return (r||document).querySelector(s)};
function esc(t){return String(t).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

var AR=new Intl.NumberFormat('es-AR',{maximumFractionDigits:0});
function money(n){return '$ '+AR.format(Math.round(n))}

/* HUB */
var ETAPAS=['Nueva','Contactada','Visita / reunión','Cerrada'];
var BASE=[
 {n:'Lucía M.',t:'Consulta por WhatsApp',e:0},{n:'Martín R.',t:'Pidió cotización',e:0},
 {n:'Carolina S.',t:'Formulario de la web',e:1},{n:'Julián P.',t:'Recomendado por un cliente',e:1},
 {n:'Andrea V.',t:'Agendó visita',e:2},{n:'Gustavo L.',t:'Venta confirmada',e:3}];
var NUEVOS=['Paula G.','Diego F.','Sofía B.','Ramiro T.','Natalia C.','Hernán D.'],NT=['Consulta por WhatsApp','Formulario de la web','Llamada entrante','Consulta por Instagram'];
var leads=[],nx=0,id=0;
function hubReset(){leads=BASE.map(function(l){return {id:++id,n:l.n,t:l.t,e:l.e}});nx=0;hub()}
function hub(){
  var k=$('#kan');k.innerHTML='';
  ETAPAS.forEach(function(nm,i){
    var ls=leads.filter(function(l){return l.e===i});
    var c=document.createElement('div');c.className='col';
    c.innerHTML='<h4><span>'+nm+'</span><span>'+ls.length+'</span></h4>'+ls.map(function(l){
      return '<div class="lead-c"><b>'+esc(l.n)+'</b><span>'+esc(l.t)+'</span>'+(i<3?'<div class="row"><button class="btn btn-sm" data-id="'+l.id+'">Avanzar</button></div>':'')+'</div>'}).join('');
    k.appendChild(c)});
  var tot=leads.length,ci=leads.filter(function(l){return l.e===3}).length;
  $('#k-tot').textContent=tot;$('#k-cie').textContent=ci;$('#k-pct').textContent=(tot?Math.round(ci*100/tot):0)+'%';
}
$('#kan').addEventListener('click',function(e){var b=e.target.closest('button[data-id]');if(!b)return;var l=leads.filter(function(x){return x.id==b.dataset.id})[0];if(l&&l.e<3){l.e++;hub()}});
$('#hub-add').addEventListener('click',function(){if(leads.length>=14)return;leads.unshift({id:++id,n:NUEVOS[nx%NUEVOS.length],t:NT[nx%NT.length],e:0});nx++;hub()});
$('#hub-rst').addEventListener('click',hubReset);
hubReset();

/* CALENDARIO */
var hoy=new Date();hoy.setHours(0,0,0,0);
var cur=new Date(hoy.getFullYear(),hoy.getMonth(),1),sel=new Date(hoy),vista='m';
var EVS=[[0,'09:00','Reunión de equipo comercial'],[0,'16:00','Visita agendada · Andrea V.'],[1,'11:30','Llamada a consulta pendiente'],[2,'10:00','Entrega de unidad'],[3,'15:00','Cotización a enviar'],[5,'09:30','Seguimiento de clientes'],[6,'12:00','Almuerzo con proveedor'],[8,'10:30','Capacitación de vendedores'],[9,'17:00','Visita de cierre'],[12,'09:00','Reunión de equipo comercial'],[13,'14:00','Revisión de métricas'],[15,'11:00','Llamada de seguimiento'],[19,'16:30','Presentación de propuesta'],[22,'10:00','Entrega de unidad'],[26,'09:00','Reunión de equipo comercial']];
function evs(d){var seed=(d.getDate()*7+d.getMonth()*3)%EVS.length;var c=(d.getDate()%3);var r=[];for(var i=0;i<c;i++){r.push(EVS[(seed+i*5)%EVS.length])}
  if(d.getDay()===0||d.getDay()===6)return r.slice(0,1);return r.sort(function(a,b){return a[1]<b[1]?-1:1})}
var DW=['lun','mar','mié','jue','vie','sáb','dom'];
function same(a,b){return a.getTime()===b.getTime()}
function cal(){
  var g=$('#cal');g.innerHTML='';DW.forEach(function(d){var s=document.createElement('div');s.className='dw';s.textContent=d;g.appendChild(s)});
  var days=[];
  if(vista==='m'){
    $('#c-tit').textContent=cur.toLocaleDateString('es-AR',{month:'long',year:'numeric'});
    var first=new Date(cur.getFullYear(),cur.getMonth(),1),off=(first.getDay()+6)%7;
    for(var i=0;i<42;i++)days.push(new Date(first.getFullYear(),first.getMonth(),1-off+i));
  }else{
    var l=new Date(sel);l.setDate(sel.getDate()-((sel.getDay()+6)%7));
    $('#c-tit').textContent='Semana del '+l.toLocaleDateString('es-AR',{day:'numeric',month:'long'});
    for(var j=0;j<7;j++)days.push(new Date(l.getFullYear(),l.getMonth(),l.getDate()+j));
  }
  days.forEach(function(d){var b=document.createElement('button');var e=evs(d);
    b.className=(vista==='m'&&d.getMonth()!==cur.getMonth()?'out ':'')+(same(d,hoy)?'hoy ':'')+(same(d,sel)?'sel':'');
    b.innerHTML=d.getDate()+(e.length?'<i>'+e.map(function(){return '<s></s>'}).join('')+'</i>':'');
    b.setAttribute('aria-label',d.toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:'long'})+(e.length?', '+e.length+' compromisos':''));
    b.addEventListener('click',function(){sel=new Date(d);if(vista==='m'&&d.getMonth()!==cur.getMonth())cur=new Date(d.getFullYear(),d.getMonth(),1);cal()});
    g.appendChild(b)});
  var e=evs(sel);
  $('#agenda').innerHTML='<div class="dia">'+esc(sel.toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:'long'}))+'</div>'+(e.length?e.map(function(x){return '<div class="ev"><time>'+x[1]+'</time><span>'+esc(x[2])+'</span></div>'}).join(''):'<div class="ev" style="border-left-color:var(--hairline);color:var(--muted)">Día libre</div>');
}
$('#c-prev').addEventListener('click',function(){if(vista==='m'){cur=new Date(cur.getFullYear(),cur.getMonth()-1,1)}else{sel.setDate(sel.getDate()-7)}cal()});
$('#c-next').addEventListener('click',function(){if(vista==='m'){cur=new Date(cur.getFullYear(),cur.getMonth()+1,1)}else{sel.setDate(sel.getDate()+7)}cal()});
$('#c-vm').addEventListener('click',function(){vista='m';cur=new Date(sel.getFullYear(),sel.getMonth(),1);$('#c-vm').setAttribute('aria-pressed',true);$('#c-vs').setAttribute('aria-pressed',false);cal()});
$('#c-vs').addEventListener('click',function(){vista='s';$('#c-vm').setAttribute('aria-pressed',false);$('#c-vs').setAttribute('aria-pressed',true);cal()});
cal();

/* CLAUDIO */
var QA=[
 ['¿Qué tengo hoy?','Señor, hoy tiene tres compromisos. A las 9:00, reunión de equipo comercial. A las 11:30, una llamada a una consulta pendiente. Y a las 16:00, una visita agendada. ¿Desea que le recuerde la visita media hora antes?'],
 ['Recordame la visita de las 16','Hecho, señor. Le avisaré a las 15:30: visita agendada, cliente Andrea V. ¿Quiere que deje preparada la ficha de la propiedad?'],
 ['¿Cuántas consultas nuevas hay?','Hay dos consultas nuevas sin responder: una llegó por WhatsApp hace 12 minutos y otra por el formulario de la web. La más antigua lleva menos de una hora. ¿Se las leo?'],
 ['Resumí la reunión de ayer','Con gusto. Hubo tres participantes. Se acordó priorizar el seguimiento de las consultas de la semana, revisar los precios de la lista y cerrar la agenda de visitas del viernes. Quedaron dos tareas asignadas, con fecha.']];
function chips(){var c=$('#chips');c.innerHTML='';QA.forEach(function(q,i){var b=document.createElement('button');b.className='chip';b.textContent=q[0];b.addEventListener('click',function(){ask(i)});c.appendChild(b)})}
function msg(t,c){var d=document.createElement('div');d.className='msg '+c;d.textContent=t;$('#chat').appendChild(d);$('#chat').scrollTop=1e5;return d}
var busy=false;
function ask(i){if(busy)return;busy=true;document.querySelectorAll('.chip').forEach(function(b){b.disabled=true});
  msg(QA[i][0],'u');var m=msg('…','c'),txt=QA[i][1],k=0;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(function(){m.textContent='';
    function tick(){k+=reduce?txt.length:3;m.textContent=txt.slice(0,k);$('#chat').scrollTop=1e5;if(k<txt.length){setTimeout(tick,22)}else{busy=false;document.querySelectorAll('.chip').forEach(function(b){b.disabled=false})}}tick()},600)}
msg('Buenos días, señor. Soy Claudio. ¿En qué puedo ayudarle?','c');chips();


/* SIMULADOR */
function num(id){var r=String($('#'+id).value).trim(),v;if(r.indexOf(',')>-1)v=parseFloat(r.replace(/\./g,'').replace(',','.'));else if(/^\d{1,3}(\.\d{3})+$/.test(r))v=parseFloat(r.replace(/\./g,''));else v=parseFloat(r);return isFinite(v)?v:0}
function sim(){
  var V=num('s-val'),A0=num('s-ini'),C=num('s-cuo'),N=Math.max(1,Math.min(240,Math.round(num('s-mes')))),g=num('s-g')/100,c=num('s-c')/100;
  var vb=[],ap=[],a=A0;vb.push(V);ap.push(A0);
  for(var t=1;t<=N;t++){a+=C*Math.pow(1+c,t-1);vb.push(V*Math.pow(1+g,t));ap.push(a)}
  var VF=vb[N],AF=ap[N],gap=VF-AF;
  $('#r-vf').textContent=money(VF);$('#r-af').textContent=money(AF);
  var pct=VF>0?Math.min(100,AF*100/VF):0;$('#r-pct').textContent=Math.round(pct)+'%';
  $('#r-gap').textContent=gap>0?money(gap):'Sin brecha';
  $('#r-gk').className='k '+(gap>0?'gap':'ok');
  var W=560,H=260,L=56,R=12,T=14,B=30,mx=Math.max.apply(null,vb.concat(ap))*1.05||1;
  function X(t){return L+(W-L-R)*t/N}function Y(v){return T+(H-T-B)*(1-v/mx)}
  function path(s){return s.map(function(v,t){return (t?'L':'M')+X(t).toFixed(1)+' '+Y(v).toFixed(1)}).join(' ')}
  var g1='';for(var i=0;i<=4;i++){var yv=mx*i/4;g1+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(yv)+'" y2="'+Y(yv)+'" stroke="#d4af3722"/><text x="'+(L-6)+'" y="'+(Y(yv)+4)+'" text-anchor="end" font-size="13" fill="#a8a396">'+(yv>=1e6?(yv/1e6).toFixed(0)+' M':AR.format(yv/1e3)+' mil')+'</text>'}
  var xs='';[0,.25,.5,.75,1].forEach(function(f){var t=Math.round(N*f);xs+='<text x="'+X(t)+'" y="'+(H-10)+'" text-anchor="'+(f===1?'end':'middle')+'" font-size="13" fill="#a8a396">mes '+t+'</text>'});
  var cruce=-1;for(var q=0;q<=N;q++){if(ap[q]>=vb[q]){cruce=q;break}}
  $('#chart').innerHTML=g1+xs+'<path d="'+path(vb)+'" fill="none" stroke="#d4af37" stroke-width="2.5"/><path d="'+path(ap)+'" fill="none" stroke="#22d3ee" stroke-width="2.5"/>'
   +(gap>0?'<line x1="'+X(N)+'" x2="'+X(N)+'" y1="'+Y(VF)+'" y2="'+Y(AF)+'" stroke="#ff6b61" stroke-width="2" stroke-dasharray="4 3"/><text x="'+(X(N)-6)+'" y="'+((Y(VF)+Y(AF))/2)+'" text-anchor="end" font-size="13" fill="#ff6b61">brecha</text>':'')
   +(cruce>0?'<circle cx="'+X(cruce)+'" cy="'+Y(ap[cruce])+'" r="5" fill="#4cc38a"/>':'');
  var tna=num('s-tna')/100,M=Math.max(1,Math.round(num('s-cm')));
  var el=$('#r-cred');
  if(gap<=0){el.textContent='Con estos supuestos lo aportado alcanza el valor del bien'+(cruce>0?' en el mes '+cruce:'')+'. No necesitaría un crédito.'}
  else if(!tna){el.textContent='Brecha a cubrir: '+money(gap)+'. Ingrese la tasa mensual de su crédito para ver la cuota estimada.'}
  else{var cuota=gap*tna/(1-Math.pow(1+tna,-M));el.textContent='Para cubrir '+money(gap)+' con un crédito a '+M+' meses y '+(tna*100).toLocaleString('es-AR')+'% mensual, la cuota estimada sería de '+money(cuota)+' por mes.'}
}
['s-val','s-ini','s-cuo','s-mes','s-g','s-c','s-tna','s-cm'].forEach(function(i){$('#'+i).addEventListener('input',sim)});
sim();


/* Una consulta que entra por la planta baja aparece en el tablero del Hub */
window.sumarConsulta=function(){$('#hub-add').click()};
})();
