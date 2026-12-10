/* 캐릭터 마우스 커서 (실험 설계 및 추론 도우미)
   - 멈춤: 정면 / 움직임: 상·하·좌·우 중 가장 크게 움직인 방향으로 걷기 / 클릭: 손 번쩍
   - 마우스가 있는 기기에서만 켜지고, 글자 입력칸 위에서는 원래 커서로 바뀝니다. */
(function(){
  if(!window.matchMedia||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
  var IMG={"front": "img/cursor/c0_front.webp", "back": "img/cursor/c0_back.webp", "side": "img/cursor/c0_side.webp", "right": "img/cursor/c0_right.webp", "wave": "img/cursor/c0_wave.webp"};
  var H=48, IDLE_MS=160, WAVE_MIN=380;
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var css=document.createElement('style');
  css.textContent=
   'html.petcur,html.petcur *{cursor:none!important}'+
   'html.petcur input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=submit]):not([type=button]),html.petcur textarea,html.petcur [contenteditable=""],html.petcur [contenteditable=true]{cursor:text!important}'+
   '#petcur{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;will-change:transform;opacity:0;transition:opacity .15s}'+
   '#petcur.on{opacity:1}#petcur.hide{opacity:0}'+
   '#petcur .b{display:block;transform-origin:50% 100%}'+
   '#petcur img{display:block;height:'+H+'px;width:auto;filter:drop-shadow(0 2px 2px rgba(0,0,0,.18));user-select:none;-webkit-user-drag:none}'+
   '#petcur.walk .b{animation:petwalk .26s ease-in-out infinite alternate}'+
   '#petcur.walk.dir-up .b,#petcur.walk.dir-down .b{animation-name:petwalkv}'+
   '#petcur.wave .b{animation:petjump .38s cubic-bezier(.3,1.6,.5,1)}'+
   '#petcur .f{position:relative;display:block}#petcur.flip .f{transform:scaleX(-1)}'+
   '@keyframes petwalk{from{transform:rotate(-8deg) translateY(0)}to{transform:rotate(8deg) translateY(-4px)}}'+
   '@keyframes petwalkv{from{transform:rotate(-6deg) translateY(0) scaleY(1)}to{transform:rotate(6deg) translateY(-3px) scaleY(.96)}}'+
   '@keyframes petjump{0%{transform:translateY(0) scale(1)}35%{transform:translateY(-9px) scale(1.06)}100%{transform:translateY(0) scale(1)}}'+
   (reduce?'#petcur .b{animation:none!important}':'');
  document.head.appendChild(css);
  Object.keys(IMG).forEach(function(k){var i=new Image();i.src=IMG[k]});
  var el=document.createElement('div');el.id='petcur';el.setAttribute('aria-hidden','true');
  el.innerHTML='<span class="b"><span class="f"><img alt="" src="'+IMG.front+'"></span></span>';
  var img=el.querySelector('img');
  /* 청결 단계별 그림: 0 깨끗함 / 1 청결 35~70 / 2 청결 35 미만 */
  var D=function(l){var o={};['front','back','side','right','wave'].forEach(function(k){o[k]='img/cursor/d'+l+'_'+k+'.webp'});return o};
  var SETS=[IMG,D(1),D(2)],lvl=0,lastP='front',lastF=false;
  [1,2].forEach(function(l){Object.keys(SETS[l]).forEach(function(k){var i=new Image();i.src=SETS[l][k]})});
  window.petCursorDirt=function(clean){
    var n=(clean==null||isNaN(clean))?0:(clean<35?2:(clean<=70?1:0));
    if(n!==lvl){lvl=n;setPose(lastP,lastF,true)}
  };
  try{var pd=localStorage.getItem('ytlab:petdirt');if(pd!==null)window.petCursorDirt(+pd)}catch(e){}
  function mount(){document.body.appendChild(el);document.documentElement.classList.add('petcur')}
  if(document.body)mount();else document.addEventListener('DOMContentLoaded',mount);

  var pose='front';var x=-100,y=-100,lastX=null,lastY=null,accX=0,accY=0,dir='down',idleT=0,waving=false,waveAt=0,pose='front',raf=0;
  function setPose(p,flip,force){lastP=p;lastF=!!flip;var S=SETS[lvl],k=p,f=!!flip;if(p==='side'&&f&&S.right){k='right';f=false}var src=S[k];if(force||img.getAttribute('src')!==src){img.src=src}pose=p;el.classList.toggle('flip',f)}
  function render(){raf=0;el.style.transform='translate3d('+(x-6)+'px,'+(y-4)+'px,0)'}
  function face(){
    if(waving){setPose('wave');return}
    if(!el.classList.contains('walk')){setPose('front');return}
    if(dir==='up')setPose('back');else if(dir==='down')setPose('front');
    else setPose('side',dir==='right');     /* 측면 그림은 왼쪽을 봄 → 오른쪽은 좌우 반전 */
  }
  function overText(t){return t&&t.closest&&t.closest('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=submit]):not([type=button]),textarea,[contenteditable=""],[contenteditable=true]')}
  document.addEventListener('pointermove',function(e){
    if(e.pointerType&&e.pointerType!=='mouse')return;
    x=e.clientX;y=e.clientY;el.classList.add('on');
    el.classList.toggle('hide',!!overText(e.target));
    if(lastX!==null){
      accX=accX*0.6+(x-lastX);accY=accY*0.6+(y-lastY);   /* 최근 움직임에 가중치 */
      if(Math.abs(accX)+Math.abs(accY)>3){
        dir=Math.abs(accX)>=Math.abs(accY)?(accX>0?'right':'left'):(accY>0?'down':'up');
        el.classList.add('walk');el.className=el.className.replace(/\bdir-\w+/g,'').trim()+' dir-'+dir;
        clearTimeout(idleT);idleT=setTimeout(function(){el.classList.remove('walk');accX=accY=0;face()},IDLE_MS);
      }
    }
    lastX=x;lastY=y;face();if(!raf)raf=requestAnimationFrame(render);
  },{passive:true});
  document.addEventListener('pointerdown',function(e){
    if(e.pointerType&&e.pointerType!=='mouse')return;
    waving=true;waveAt=Date.now();el.classList.remove('wave');void el.offsetWidth;el.classList.add('wave');face();
  });
  function endWave(){var left=WAVE_MIN-(Date.now()-waveAt);setTimeout(function(){waving=false;el.classList.remove('wave');face()},Math.max(0,left))}
  document.addEventListener('pointerup',endWave);
  document.addEventListener('pointercancel',endWave);
  document.addEventListener('mouseout',function(e){if(!e.relatedTarget)el.classList.remove('on')});
  window.addEventListener('blur',function(){el.classList.remove('on')});
})();
