/* Vista de PC de DOMino Ganancias y DOMino Ganancias por Servicio.
   Arma la cuenta del costado y muestra un paso por vez. En pantallas de menos
   de 1100 px no cambia nada: pc.css solo actúa desde ese ancho. */
(function(){
"use strict";
var pc=window.matchMedia('screen and (min-width:1100px)'),vistas=[],nav,pie,actual=0;
function nombre(v){return v.dataset.nombre}
function ir(i,mover){
  actual=Math.max(0,Math.min(i,vistas.length-1));
  vistas.forEach(function(v,n){v.classList.toggle('on',n===actual)});
  [].forEach.call(nav.children,function(b,n){if(n===actual)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')});
  document.documentElement.dataset.paso=actual;
  if(!mover)return;
  try{history.replaceState(null,'','#'+vistas[actual].id)}catch(e){}
  window.scrollTo(0,0);
  var h=vistas[actual].querySelector('h2');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
}
function armar(){
  vistas=[].slice.call(document.querySelectorAll('.vista'));nav=document.getElementById('cuenta');pie=document.getElementById('cierre');
  vistas.forEach(function(v,i){
    var b=document.createElement('button');b.type='button';
    b.innerHTML='<span class="cn"></span><i aria-hidden="true"></i><b></b>';
    b.firstChild.textContent=nombre(v);
    b.addEventListener('click',function(){ir(i,true)});nav.appendChild(b);
    var p=document.createElement('div');p.className='pasos';
    [[i-1,'Volver a ',''],[i+1,'Seguir con ',' pri']].forEach(function(x){
      if(!vistas[x[0]])return;
      var s=document.createElement('button');s.type='button';s.className='btn'+(x[0]<vistas.length-1?x[2]:' sig');s.textContent=x[1]+nombre(vistas[x[0]]).toLowerCase();
      s.addEventListener('click',function(){ir(x[0],true)});p.appendChild(s)});
    v.appendChild(p);
  });
  var i=vistas.map(function(v){return '#'+v.id}).indexOf(location.hash);
  ir(i<0?0:i,false);
  document.documentElement.classList.add('conpc');
  /* al agrandar o achicar la ventana se conserva el paso, pero no la altura */
  if(pc.addEventListener)pc.addEventListener('change',function(e){if(e.matches)window.scrollTo(0,0)});
}
/* datos: un valor por paso. cierre: [etiqueta, valor, clase] */
window.cuenta=function(datos,cierre){
  if(!nav)return;
  datos.forEach(function(d,i){var b=nav.children[i];if(b)b.lastChild.textContent=d||''});
  pie.innerHTML='';
  cierre.forEach(function(c){
    var d=document.createElement('div'),s=document.createElement('span'),b=document.createElement('b');
    s.textContent=c[0];b.textContent=c[1];if(c[2])b.className=c[2];
    d.appendChild(s);d.appendChild(b);pie.appendChild(d)});
};
armar();
})();
