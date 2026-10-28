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
  if (!document.getElementById('tab-' + nombre)) nombre = botones[0].dataset.tab;
  botones.forEach(b => b.classList.toggle('activo', b.dataset.tab === nombre));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('activo', p.id === 'tab-' + nombre));
}
botones.forEach(b => b.addEventListener('click', () => { location.hash = b.dataset.tab; abrirTab(b.dataset.tab); }));
if (botones.length) abrirTab(location.hash.slice(1) || botones[0].dataset.tab);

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

// Patrocinador: filtros en vivo
const inBuscar = document.getElementById('buscar');
if (inBuscar) {
  const fDisc = document.getElementById('f-disc');
  const fDep  = document.getElementById('f-dep');
  const fSol  = document.getElementById('f-sol');
  const tarjetas = document.querySelectorAll('.atleta');
  function filtrar() {
    const q = inBuscar.value.trim().toLowerCase();
    let n = 0;
    tarjetas.forEach(t => {
      const ok = (!q || t.dataset.texto.includes(q))
        && (!fDisc.value || t.dataset.disc.includes('|' + fDisc.value + '|'))
        && (!fDep.value || t.dataset.dep === fDep.value)
        && (!fSol.checked || t.dataset.sol === '1');
      t.hidden = !ok;
      if (ok) n++;
    });
    document.getElementById('conteo').textContent = n;
    document.getElementById('sin-resultados').hidden = n > 0;
  }
  [inBuscar, fDisc, fDep, fSol].forEach(el => el.addEventListener('input', filtrar));
  filtrar();

  // Ventana para ofrecer apoyo
  const dlg = document.getElementById('dlg-oferta');
  document.querySelectorAll('.btn-ofrecer').forEach(b => b.addEventListener('click', () => {
    document.getElementById('dlg-id').value = b.dataset.id;
    document.getElementById('dlg-nombre').textContent = b.dataset.nombre;
    dlg.showModal();
  }));
  document.getElementById('dlg-cerrar').addEventListener('click', () => dlg.close());
}

// Campanita de notificaciones
const btnCampana = document.getElementById('btn-campana');
if (btnCampana) {
  const badge = document.getElementById('badge');
  const caja  = document.getElementById('lista-notif');
  const items = document.getElementById('notif-items');
  let anterior = null;

  function aviso(texto) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = '🔔 ' + texto;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 4500);
  }

  async function marcar(id) {
    const datos = new URLSearchParams();
    if (id) datos.set('id', id);
    await fetch('/notificaciones.php', { method: 'POST', body: datos });
    cargarNotif();
  }

  async function cargarNotif() {
    try {
      const r = await fetch('/notificaciones.php');
      if (!r.ok) return;
      const d = await r.json();

      badge.textContent = d.no_leidas > 99 ? '99+' : d.no_leidas;
      badge.hidden = d.no_leidas === 0;

      if (anterior !== null && d.no_leidas > anterior && d.lista.length) {
        btnCampana.classList.add('suena');
        setTimeout(() => btnCampana.classList.remove('suena'), 1800);
        aviso(d.lista[0].mensaje);
      }
      anterior = d.no_leidas;

      items.replaceChildren();
      if (!d.lista.length) {
        const v = document.createElement('div');
        v.className = 'notif-vacia';
        v.textContent = 'No tienes notificaciones aún 🌟';
        items.appendChild(v);
      }
      d.lista.forEach(n => {
        const fila = document.createElement('div');
        fila.className = 'notif' + (n.leido ? '' : ' nueva');
        const msg = document.createElement('div');
        msg.textContent = n.mensaje;
        const fecha = document.createElement('small');
        fecha.textContent = n.fecha;
        fila.append(msg, fecha);
        fila.addEventListener('click', async () => {
          await marcar(n.id);
          caja.hidden = true;
          if (location.pathname === '/panel.php' && typeof botones !== 'undefined' && botones.length) {
            abrirTab('ofertas');
            location.hash = 'ofertas';
          } else {
            location.href = '/panel.php#ofertas';
          }
        });
        items.appendChild(fila);
      });
    } catch (e) { /* si falla, lo intenta en el próximo ciclo */ }
  }

  btnCampana.addEventListener('click', e => { e.stopPropagation(); caja.hidden = !caja.hidden; });
  document.addEventListener('click', e => { if (!e.target.closest('.campana')) caja.hidden = true; });
  document.getElementById('leer-todas').addEventListener('click', () => marcar(0));

  cargarNotif();
  setInterval(cargarNotif, 15000);
}
