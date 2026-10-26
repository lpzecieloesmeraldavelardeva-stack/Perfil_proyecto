// Contadores animados
document.querySelectorAll('[data-meta]').forEach(el => {
  const meta = parseInt(el.dataset.meta, 10);
  let actual = 0;
  const paso = Math.max(1, Math.ceil(meta / 40));
  const timer = setInterval(() => {
    actual += paso;
    if (actual >= meta) { actual = meta; clearInterval(timer); }
    el.textContent = actual;
  }, 40);
});

// Las secciones aparecen suavemente al hacer scroll
const observador = new IntersectionObserver(entradas => {
  entradas.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold: 0.15 });
document.querySelectorAll('.oculto').forEach(el => observador.observe(el));

// Registro: muestra los campos según el rol elegido
const radios = document.querySelectorAll('input[name="rol"]');
function mostrarCampos() {
  const elegido = document.querySelector('input[name="rol"]:checked');
  document.querySelectorAll('.campos').forEach(bloque => {
    bloque.classList.toggle('activo', !!elegido && bloque.dataset.rol === elegido.value);
  });
}
radios.forEach(r => r.addEventListener('change', mostrarCampos));
if (radios.length) mostrarCampos();

// Panel: pestañas (recuerdan la pestaña por la dirección #)
const botones = document.querySelectorAll('.tab-btn');
function abrirTab(nombre) {
  if (!document.getElementById('tab-' + nombre)) nombre = 'perfil';
  botones.forEach(b => b.classList.toggle('activo', b.dataset.tab === nombre));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('activo', p.id === 'tab-' + nombre));
}
botones.forEach(b => b.addEventListener('click', () => { location.hash = b.dataset.tab; abrirTab(b.dataset.tab); }));
if (botones.length) abrirTab(location.hash.slice(1) || 'perfil');

// Carrusel de disciplinas: se arrastra con el mouse
const carrusel = document.querySelector('.carrusel');
if (carrusel) {
  let abajo = false, inicioX = 0, inicioScroll = 0;
  carrusel.addEventListener('mousedown', e => {
    abajo = true; carrusel.classList.add('arrastrando');
    inicioX = e.pageX; inicioScroll = carrusel.scrollLeft;
  });
  window.addEventListener('mouseup', () => { abajo = false; carrusel.classList.remove('arrastrando'); });
  carrusel.addEventListener('mousemove', e => {
    if (!abajo) return;
    e.preventDefault();
    carrusel.scrollLeft = inicioScroll - (e.pageX - inicioX);
  });
}
