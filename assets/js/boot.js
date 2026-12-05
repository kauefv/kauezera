/* Roda no <head>, antes da página aparecer: liga o modo com JavaScript, a intro só na
   primeira visita da sessão e a cortina azul ao chegar de outra página do site.
   Fica em arquivo próprio (e não embutido no HTML) para a política de segurança (CSP)
   poder bloquear qualquer script embutido. */
(function (d) {
  d.classList.add('js');
  try {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var s = sessionStorage;
    if (s.getItem('kzNav')) { d.classList.add('arrive'); s.removeItem('kzNav'); }
    else if (!s.getItem('kzIntro')) { d.classList.add('intro'); s.setItem('kzIntro', '1'); }
  } catch (e) {}
})(document.documentElement);
