(function(){
if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
var SEL='.tile,.trust,.hd2,.rail,.pc,.how .hc,.ac:not(.sk),.jp,.warn,#v-joki>p,.ckf,.cks,.ckst li,.box,footer .fgrid>div';
var io=new IntersectionObserver(function(es){es.forEach(function(e){var t=e.target;
 if(e.isIntersecting)t.classList.remove('gl');
 else if(e.boundingClientRect.top>innerHeight*.5)t.classList.add('gl')})});
function scan(){document.querySelectorAll(SEL).forEach(function(el){if(el.__gs||el.closest('.rail .ac'))return;el.__gs=1;
 if(el.getBoundingClientRect().top>innerHeight)el.classList.add('gl');
 el.classList.add('gs');io.observe(el)})}
var q=0;function later(){if(q)return;q=requestAnimationFrame(function(){q=0;scan()})}
addEventListener('DOMContentLoaded',function(){scan();new MutationObserver(later).observe(document.body,{childList:true,subtree:true})});
addEventListener('hashchange',later);
})();
