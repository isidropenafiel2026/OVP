import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, updateProfile, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, deleteDoc, serverTimestamp, collection, getDocs, writeBatch } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { QUESTIONS, AREAS } from './questions.js';

const firebaseConfig = {
  apiKey: 'AIzaSyDgyqQqZiO4ukezbAHD4Kjxs8GTU2TQo1I',
  authDomain: 'ovp-bd.firebaseapp.com',
  databaseURL: 'https://ovp-bd-default-rtdb.europe-west1.firebasedatabase.app',
  projectId: 'ovp-bd',
  storageBucket: 'ovp-bd.firebasestorage.app',
  messagingSenderId: '245959220517',
  appId: '1:245959220517:web:d312a6f37926bb9f9ececc',
  measurementId: 'G-765D9BDWG2'
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = id => document.getElementById(id);

const views = ['authView', 'studentView', 'quizView', 'personalityView', 'resultView', 'personalityResultView', 'adminView'];
let currentUser = null, currentRole = null, mode = 'login';
let answers = Array(80).fill(null), current = 0, finalScores = [];
let quizStateBeforeViewingResult = null;
let personalityAnswers = Array(20).fill(null), personalityScores = [];
let adminVocational = [], adminPersonality = [], adminStudents = [];
let filteredAdminStudents = [];
let studentChart = null, personalityChart = null, adminChart = null, adminDoughnut = null;
let selectedStudents = new Set();

const fipInfo = {
  'Informática': { icon: '💻', desc: 'Tecnología, programación, sistemas, soporte y creación digital.', url: 'https://pgrado299.github.io/pagina-web-provincia/', video: 'https://www.youtube.com/watch?v=ViG2dDvz0lo' },
  'Contabilidad y Administración': { icon: '📒', desc: 'Registro contable, administración de recursos y análisis financiero.', url: 'https://pgrado299.github.io/pagina-web-provincia/', video: 'https://www.youtube.com/embed/QzIVM0jOmD8' },
  'Comercialización y Ventas': { icon: '🛍️', desc: 'Mercados, promoción, emprendimiento y relación con clientes.', url: 'https://pgrado299.github.io/pagina-web-provincia/', video: 'https://www.youtube.com/embed/QzIVM0jOmD8' },
  'Gestión Administrativa y Logística': { icon: '📦', desc: 'Planificación, cadena de suministro y administración de operaciones.', url: 'https://pgrado299.github.io/pagina-web-provincia/', video: 'https://www.youtube.com/embed/QzIVM0jOmD8' },
  'Gestión Financiera y Contable': { icon: '💹', desc: 'Finanzas, auditoría, presupuestos y control contable.', url: 'https://pgrado299.github.io/pagina-web-provincia/', video: 'https://www.youtube.com/embed/QzIVM0jOmD8' },
  'Soporte Informático': { icon: '🖥️', desc: 'Mantenimiento de equipos, redes y asistencia técnica.', url: 'https://pgrado299.github.io/pagina-web-provincia/', video: 'https://www.youtube.com/watch?v=EdwDxBJtBwA' },
  'Gestión Turística': { icon: '🧭', desc: 'Turismo, orientación al visitante y experiencias locales.', url: 'https://pgrado299.github.io/pagina-web-provincia/', video: 'https://www.youtube.com/embed/Z2m3MZLSDXk' },
  'Ventas e Información Turística': { icon: '🧭', desc: 'Turismo, orientación al visitante, comunicación y experiencias locales.', url: 'https://pgrado299.github.io/pagina-web-provincia/', video: 'https://www.youtube.com/embed/P8ra9X8D1-o' },
  'Servicios Hoteleros': { icon: '🏨', desc: 'Atención, hospitalidad, organización de servicios y experiencias.', url: 'https://pgrado299.github.io/pagina-web-provincia/', video: 'https://www.youtube.com/embed/aPbmGrvQaHI' },
  'Hostelería y Arte Culinario': { icon: '🍽️', desc: 'Gastronomía, cocina profesional y servicio de hospitalidad.', url: 'https://pgrado299.github.io/pagina-web-provincia/', video: 'https://www.youtube.com/embed/aPbmGrvQaHI' }
};

const PERSONALITY = [
  {key:'creativo',name:'Creatividad e iniciativa',desc:'Disfrutas imaginar alternativas, proponer ideas y encontrar maneras originales de expresar lo que piensas.',items:['Me gusta imaginar distintas maneras de hacer una actividad.','Disfruto crear, diseñar o construir algo propio.','Cuando surge un reto, propongo ideas diferentes.','Me interesa expresar mis ideas mediante proyectos.']},
  {key:'analitico',name:'Pensamiento analítico',desc:'Te interesa observar, comparar información, investigar y comprender cómo funcionan las cosas.',items:['Me gusta investigar antes de llegar a una conclusión.','Disfruto resolver problemas paso a paso.','Me fijo en los detalles y busco explicaciones.','Me interesa trabajar con datos, patrones o experimentos.']},
  {key:'social',name:'Colaboración y comunicación',desc:'Valoras el diálogo, el trabajo en equipo y la posibilidad de aprender junto a otras personas.',items:['Me siento cómodo/a compartiendo ideas con otras personas.','Me gusta escuchar y comprender distintos puntos de vista.','Disfruto colaborar para alcanzar una meta común.','Me interesa participar en actividades para mi comunidad.']},
  {key:'organizacion',name:'Organización y liderazgo',desc:'Te agrada planificar, asumir responsabilidades y coordinar tareas para alcanzar objetivos.',items:['Me gusta organizar mis tareas y establecer prioridades.','Suelo tomar la iniciativa cuando un grupo necesita organizarse.','Disfruto planificar actividades y dar seguimiento a sus avances.','Me esfuerzo por cumplir los compromisos que asumo.']},
  {key:'practico',name:'Aprendizaje práctico',desc:'Prefieres aprender haciendo, experimentar y aplicar lo aprendido en situaciones concretas.',items:['Aprendo mejor cuando puedo practicar lo que estudio.','Me gusta reparar, armar o manipular materiales y herramientas.','Disfruto participar en actividades con resultados concretos.','Me motiva aprender habilidades que puedo aplicar en la vida diaria.']}
].flatMap(group => group.items.map(text => ({ text, trait: group.key, traitName: group.name, traitDesc: group.desc })));

function showView(id) {
  views.forEach(v => $(v).classList.toggle('hidden', v !== id));
  $('logoutBtn').classList.toggle('hidden', !currentUser);
  $('roleBadge').classList.toggle('hidden', !currentRole);
  if (currentRole) $('roleBadge').textContent = currentRole === 'directivo' ? 'Acceso Directivo' : 'Acceso Estudiante';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2600); }
function authMsg(msg) { $('authMessage').textContent = msg; }
function friendlyError(e) {
  const m = { 'auth/email-already-in-use': 'Este correo ya tiene una cuenta.', 'auth/invalid-email': 'Correo inválido.', 'auth/weak-password': 'Mínimo 6 caracteres.', 'auth/invalid-credential': 'Correo o contraseña incorrectos.', 'auth/popup-closed-by-user': 'Se cerró la ventana de Google.', 'permission-denied': 'No tienes permisos (Firestore).' };
  return m[e.code] || e.message || 'Error en la operación.';
}
function setMode(next) {
  mode = next;
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  $('nameField').classList.toggle('hidden', mode !== 'register');
  $('parallelField').classList.toggle('hidden', mode !== 'register'); // 👈 Mostrar/Ocultar paralelo
  $('accessRole').disabled = mode === 'register';
  if (mode === 'register') $('accessRole').value = 'estudiante';
  $('authTitle').textContent = mode === 'register' ? 'Crea tu cuenta' : 'Bienvenido/a';
  $('authSubtitle').textContent = mode === 'register' ? 'Regístrate para iniciar tu proceso.' : 'Ingresa para comenzar.';
  $('authSubmit').textContent = mode === 'register' ? 'Crear mi cuenta →' : 'Ingresar →';
  authMsg('');
}

// Cambiar entre inicio de sesión y registro.
// Este listener es necesario para que el botón 'Crear cuenta' active el formulario de registro.
document.querySelectorAll('.tab[data-mode]').forEach(button => {
  button.addEventListener('click', () => setMode(button.dataset.mode));
});

const PROGRESS_KEY = uid => `ueproma_progress_${uid}`;
function loadLocalProgress() { if (!currentUser) return null; try { const raw = localStorage.getItem(PROGRESS_KEY(currentUser.uid)); return raw ? JSON.parse(raw) : null; } catch { return null; } }
function progressPayload() { return { uid: currentUser.uid, answers, currentQuestion: current, updatedAtClient: new Date().toISOString() }; }
function saveLocalProgress() { if (!currentUser) return; try { localStorage.setItem(PROGRESS_KEY(currentUser.uid), JSON.stringify(progressPayload())); } catch {} }
async function saveProgressToFirestore() { if (!currentUser) return; const data = progressPayload(); try { await setDoc(doc(db, 'progress', currentUser.uid), { ...data, updatedAt: serverTimestamp() }, { merge: true }); } catch (e) { console.warn('No se pudo sincronizar el avance con Firestore:', e); } }
async function restoreProgress() {
  if (!currentUser) return null;
  let remote = null;
  try { const snap = await getDoc(doc(db, 'progress', currentUser.uid)); if (snap.exists()) remote = snap.data(); } catch (e) { console.warn('No se pudo consultar el avance remoto:', e); }
  const local = loadLocalProgress();
  const remoteDate = remote?.updatedAtClient || '';
  const localDate = local?.updatedAtClient || local?.updatedAt || '';
  const saved = remote && (!local || remoteDate >= localDate) ? remote : local;
  if (saved?.answers?.length === 80) {
    answers = saved.answers.map(v => v === true ? true : v === false ? false : null);
    current = Math.max(0, Math.min(Number(saved.currentQuestion ?? saved.current ?? 0), 79));
    saveLocalProgress();
    return saved;
  }
  return null;
}
async function clearProgress() { if (!currentUser) return; try { localStorage.removeItem(PROGRESS_KEY(currentUser.uid)); } catch {} try { await deleteDoc(doc(db, 'progress', currentUser.uid)); } catch (e) { console.warn('No se pudo limpiar el avance remoto:', e); } }
function hasResumeableQuiz() { const saved = loadLocalProgress(); return !!(saved?.answers?.some(a => a !== null)); }
function showResumeBanner() { const banner = $('resumeBanner'); if (banner) banner.classList.toggle('hidden', !hasResumeableQuiz()); }

async function resolveRole(user) { const snap = await getDoc(doc(db, 'users', user.uid)); return snap.exists() ? snap.data().role : 'estudiante'; }
async function enter(user, requestedRole = null) {
  currentUser = user; currentRole = await resolveRole(user);
  if (requestedRole && requestedRole !== currentRole) throw new Error('Acceso denegado. Solicita autorización.');
  $('studentName').textContent = (user.displayName || user.email?.split('@')[0] || 'estudiante').split(' ')[0];
  if (currentRole === 'directivo') { showView('adminView'); await loadAdminData(); } else { await restoreProgress(); showView('studentView'); showResumeBanner(); }
}

$('authForm').addEventListener('submit', async e => {
  e.preventDefault(); authMsg('');
  const email = $('email').value.trim(), password = $('password').value, requested = $('accessRole').value;
  try {
    if (mode === 'register') {
      if (requested !== 'estudiante') throw new Error('El registro público es solo para estudiantes.');
      const name = $('fullName').value.trim();
      const parallel = $('studentParallel').value; // 👈 Capturamos el paralelo
      
      if (name.length < 4) throw new Error('Escribe tu nombre completo.');
      
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      
      // 👇 Guardamos el paralelo en Firestore
      await setDoc(doc(db, 'users', cred.user.uid), { 
        uid: cred.user.uid, 
        displayName: name, 
        email, 
        parallel: parallel, // 👈 Nuevo campo guardado
        role: 'estudiante', 
        createdAt: serverTimestamp() 
      });
      
      await enter(cred.user, 'estudiante');
    } else {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      await enter(cred.user, requested);
    }
  } catch (err) { authMsg(friendlyError(err)); if (auth.currentUser && currentRole === null) await signOut(auth).catch(() => {}); }
});

$('googleBtn').addEventListener('click', async () => {
  try {
    const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    const r = await signInWithPopup(auth, p);
    const snap = await getDoc(doc(db, 'users', r.user.uid));
    if (!snap.exists()) await setDoc(doc(db, 'users', r.user.uid), { uid: r.user.uid, displayName: r.user.displayName || '', email: r.user.email || '', role: 'estudiante', createdAt: serverTimestamp() });
    await enter(r.user, $('accessRole').value);
  } catch (e) { authMsg(friendlyError(e)); }
});

onAuthStateChanged(auth, async user => {
  if (!user) { currentUser = null; currentRole = null; showView('authView'); return; }
  try { await enter(user); } catch (e) { authMsg(friendlyError(e)); await signOut(auth); }
});

$('logoutBtn').addEventListener('click', () => signOut(auth));

$('startQuiz').addEventListener('click', async () => {
  const saved = await restoreProgress();
  if (saved?.answers?.some(a => a !== null)) {
    if (!confirm('Tienes un test en progreso. ¿Continuar desde la pregunta ' + (current + 1) + '?')) { answers = Array(80).fill(null); current = 0; await clearProgress(); }
  } else { answers = Array(80).fill(null); current = 0; }
  renderQuestion(); showView('quizView');
});
$('backStudent').addEventListener('click', () => { saveLocalProgress(); showView('studentView'); showResumeBanner(); });
$('resumeQuizBtn')?.addEventListener('click', async () => { const saved = await restoreProgress(); if (!saved) return; renderQuestion(); showView('quizView'); });

function renderQuestion() {
  const n = current + 1;
  $('questionCounter').textContent = String(n).padStart(2, '0') + ' / 80';
  $('questionNumber').textContent = String(n).padStart(2, '0');
  $('questionText').textContent = QUESTIONS[current];
  $('progressBar').style.width = (current / 80 * 100) + '%';
  $('progressPercent').textContent = Math.round(answers.filter(x => x !== null).length / 80 * 100) + '% completado';
  document.querySelectorAll('.answer').forEach(b => b.classList.toggle('selected', answers[current] === (b.dataset.answer === 'yes')));
  $('prevQuestion').disabled = current === 0;
  $('nextQuestion').disabled = answers[current] === null;
  $('nextQuestion').textContent = current === 79 ? 'Ver resultados →' : 'Siguiente →';
}

document.querySelectorAll('.answer').forEach(b => b.addEventListener('click', () => { answers[current] = b.dataset.answer === 'yes'; renderQuestion(); saveLocalProgress(); saveProgressToFirestore(); }));
$('prevQuestion').addEventListener('click', () => { if (current > 0) { current--; renderQuestion(); saveLocalProgress(); saveProgressToFirestore(); } });
$('nextQuestion').addEventListener('click', () => { if (answers[current] === null) return; if (current < 79) { current++; renderQuestion(); saveLocalProgress(); saveProgressToFirestore(); } else finishVocational(); });

async function finishVocational() {
  finalScores = AREAS.map(a => ({ ...a, score: a.questions.filter(q => answers[q - 1] === true).length })).sort((a, b) => b.score - a.score);
  $('returnToQuiz')?.classList.add('hidden'); renderVocationalResult(); showView('resultView'); await clearProgress(); await saveVocational();
}

function renderVocationalResult() {
  const [first, second] = finalScores;
  $('topIcon').textContent = first.icon; $('topArea').textContent = first.name; $('topDescription').textContent = first.desc; $('topScore').textContent = first.score + ' / 16';
  $('secondArea').textContent = second.name; $('secondDescription').textContent = second.desc; $('secondScore').textContent = second.score + ' / 16';
  const fipCards = $('fipCards'); fipCards.replaceChildren();
  const fips = [...new Set([...first.fips, ...second.fips])];
  fips.forEach(name => {
    const info = fipInfo[name]; if (!info) return;
    const el = document.createElement('article'); el.className = 'fip-card';
    el.innerHTML = `<div class="fip-icon">${info.icon}</div><h3></h3><p></p><div class="fip-video"><iframe src="${info.video}" title="${name}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div><div class="fip-actions"><a class="btn-secondary" href="${info.url}" target="_blank" rel="noopener">Explorar más ↗</a></div><span class="pill">OPCIÓN PARA EXPLORAR</span>`;
    el.querySelector('h3').textContent = name; el.querySelector('p').textContent = info.desc; fipCards.append(el);
  });
  if (studentChart) studentChart.destroy();
  studentChart = new Chart($('studentChart'), { type: 'bar', data: { labels: finalScores.map(x => x.name), datasets: [{ label: 'Intereses / 16', data: finalScores.map(x => x.score), backgroundColor: ['#159947', '#0ea5e9', '#f59e0b', '#14b8a6', '#a855f7'], borderRadius: 8 }] }, options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, scales: { x: { beginAtZero: true, max: 16, ticks: { stepSize: 4 } } }, plugins: { legend: { display: false } } } });
}

async function saveVocational() {
  const result = { uid: currentUser.uid, studentName: currentUser.displayName || '', email: currentUser.email || '', answers: answers.map((v, i) => ({ question: i + 1, interested: v })), scores: finalScores.map(a => ({ area: a.name, score: a.score })), topArea: finalScores[0].name, topScore: finalScores[0].score, completedAt: serverTimestamp(), completedAtClient: new Date().toISOString() };
  try { await setDoc(doc(db, 'vocationalResults', currentUser.uid), result); toast('Guardado correctamente.'); } catch (e) { toast('Error al guardar.'); }
}

// Recupera el último resultado del estudiante sin iniciar un nuevo cuestionario.
async function viewPreviousVocationalResult() {
  if (!currentUser) return;
  const button = $('viewPreviousResults');
  if (button) button.disabled = true;
  quizStateBeforeViewingResult = { answers: [...answers], current };
  try {
    const snap = await getDoc(doc(db, 'vocationalResults', currentUser.uid));
    if (!snap.exists()) {
      quizStateBeforeViewingResult = null;
      toast('Todavía no tienes un resultado vocacional guardado.');
      return;
    }

    const saved = snap.data();
    const storedAnswers = Array.isArray(saved.answers) ? saved.answers : [];
    answers = Array.from({ length: 80 }, (_, i) => {
      const item = storedAnswers[i];
      const value = item && typeof item === 'object' && 'interested' in item ? item.interested : item;
      return value === true ? true : value === false ? false : null;
    });

    const storedScores = Array.isArray(saved.scores) ? saved.scores : [];
    finalScores = AREAS.map(area => {
      const stored = storedScores.find(score => score.area === area.name);
      const calculated = area.questions.filter(question => answers[question - 1] === true).length;
      return { ...area, score: Number.isFinite(Number(stored?.score)) ? Number(stored.score) : calculated };
    }).sort((a, b) => b.score - a.score);

    if (!finalScores.length) {
      quizStateBeforeViewingResult = null;
      toast('No se pudo interpretar el resultado guardado.');
      return;
    }

    renderVocationalResult();
    $('returnToQuiz').classList.remove('hidden');
    showView('resultView');
  } catch (error) {
    console.error('No se pudo recuperar el resultado vocacional:', error);
    quizStateBeforeViewingResult = null;
    toast('No se pudo consultar tu resultado. Revisa tu conexión e inténtalo nuevamente.');
  } finally {
    if (button) button.disabled = false;
  }
}

function youtubeEmbedUrl(url) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtube.com') && parsed.pathname === '/watch') {
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}` : url;
    }
    if (parsed.hostname === 'youtu.be') {
      const id = parsed.pathname.replace(/^\\//, '');
      return id ? `https://www.youtube.com/embed/${id}` : url;
    }
    return url;
  } catch {
    return url;
  }
}

// Construye la videoteca dentro de quizView; no modifica las tarjetas de resultados.
function renderQuizFipVideos() {
  const grid = $('quizFipVideoGrid');
  if (grid.dataset.loaded === 'true') return;

  Object.entries(fipInfo).forEach(([name, info]) => {
    const card = document.createElement('article');
    card.className = 'quiz-fip-card';

    const head = document.createElement('div');
    head.className = 'quiz-fip-card-head';

    const visual = document.createElement('div');
    visual.className = 'quiz-fip-visual';
    visual.setAttribute('aria-hidden', 'true');
    visual.textContent = info.icon;

    const title = document.createElement('h3');
    title.textContent = name;
    head.append(visual, title);

    const description = document.createElement('p');
    description.textContent = info.desc;

    const video = document.createElement('div');
    video.className = 'quiz-fip-video';
    const iframe = document.createElement('iframe');
    iframe.src = youtubeEmbedUrl(info.video);
    iframe.title = `Video de la FIP ${name}`;
    iframe.loading = 'lazy';
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    video.append(iframe);

    const link = document.createElement('a');
    link.className = 'quiz-fip-link';
    link.href = info.video;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Abrir video en YouTube ↗';

    card.append(head, description, video, link);
    grid.append(card);
  });

  grid.dataset.loaded = 'true';
}

$('viewPreviousResults')?.addEventListener('click', viewPreviousVocationalResult);

$('toggleFipVideos')?.addEventListener('click', () => {
  const panel = $('quizFipVideoPanel');
  const button = $('toggleFipVideos');
  const willOpen = panel.classList.contains('hidden');
  if (willOpen) {
    renderQuizFipVideos();
    panel.classList.remove('hidden');
    button.setAttribute('aria-expanded', 'true');
    button.querySelector('.quiz-shortcut-arrow').textContent = '−';
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else {
    panel.classList.add('hidden');
    button.setAttribute('aria-expanded', 'false');
    button.querySelector('.quiz-shortcut-arrow').textContent = '＋';
  }
});

$('closeFipVideos')?.addEventListener('click', () => {
  $('quizFipVideoPanel').classList.add('hidden');
  $('toggleFipVideos').setAttribute('aria-expanded', 'false');
  $('toggleFipVideos').querySelector('.quiz-shortcut-arrow').textContent = '＋';
  $('toggleFipVideos').focus();
});

$('returnToQuiz')?.addEventListener('click', () => {
  if (quizStateBeforeViewingResult) {
    answers = [...quizStateBeforeViewingResult.answers];
    current = quizStateBeforeViewingResult.current;
    quizStateBeforeViewingResult = null;
    renderQuestion();
  }
  $('returnToQuiz').classList.add('hidden');
  showView('quizView');
});
$('restartQuiz').addEventListener('click', async () => { answers = Array(80).fill(null); current = 0; await clearProgress(); renderQuestion(); showView('quizView'); });

$('startPersonality').addEventListener('click', () => { personalityAnswers = Array(20).fill(null); current = 0; renderPersonality(); showView('personalityView'); });
$('backPersonality').addEventListener('click', () => { saveLocalProgress(); showView('studentView'); });

function renderPersonality() {
  const q = PERSONALITY[current];
  $('personalityCounter').textContent = String(current + 1).padStart(2, '0') + ' / 20'; $('personalityQuestion').textContent = q.text;
  $('personalityProgress').style.width = (current / 20 * 100) + '%'; $('personalityPercent').textContent = Math.round(personalityAnswers.filter(x => x !== null).length / 20 * 100) + '% completado';
  $('likertOptions').replaceChildren();
  [['1','No me representa'],['2','Poco'],['3','A veces'],['4','Bastante'],['5','Me representa']].forEach(([v, label]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = Number(personalityAnswers[current]) === Number(v) ? 'selected' : '';
    b.innerHTML = `<b>${v}</b><small>${label}</small>`; b.addEventListener('click', () => { personalityAnswers[current] = Number(v); renderPersonality(); saveLocalProgress(); }); $('likertOptions').append(b);
  });
  $('prevPersonality').disabled = current === 0; $('nextPersonality').disabled = personalityAnswers[current] === null; $('nextPersonality').textContent = current === 19 ? 'Ver mi perfil →' : 'Siguiente →';
}
$('prevPersonality').addEventListener('click', () => { if (current > 0) { current--; renderPersonality(); saveLocalProgress(); } });
$('nextPersonality').addEventListener('click', () => { if (personalityAnswers[current] === null) return; if (current < 19) { current++; renderPersonality(); saveLocalProgress(); } else finishPersonality(); });

async function finishPersonality() {
  const groups = ['creativo','analitico','social','organizacion','practico'];
  personalityScores = groups.map(key => { const qs = PERSONALITY.map((q, i) => ({ q, i })).filter(x => x.q.trait === key); return { key, name: qs[0].q.traitName, description: qs[0].q.traitDesc, score: qs.reduce((s, x) => s + personalityAnswers[x.i], 0), max: 20 }; }).sort((a, b) => b.score - a.score);
  $('personalityTop').textContent = 'Tendencia: ' + personalityScores[0].name;
  $('personalityDescription').textContent = personalityScores[0].description;
  if (personalityChart) personalityChart.destroy();
  personalityChart = new Chart($('personalityChart'), { type: 'radar', data: { labels: personalityScores.map(x => x.name), datasets: [{ label: 'Preferencias', data: personalityScores.map(x => x.score), backgroundColor: 'rgba(21,153,71,.18)', borderColor: '#159947', pointBackgroundColor: '#159947' }] }, options: { responsive: true, maintainAspectRatio: false, scales: { r: { min: 0, max: 20, ticks: { stepSize: 5 } } }, plugins: { legend: { display: false } } } });
  showView('personalityResultView');
  try { await setDoc(doc(db, 'personalityResults', currentUser.uid), { uid: currentUser.uid, studentName: currentUser.displayName || '', email: currentUser.email || '', answers: personalityAnswers, traits: personalityScores.map(({ key, name, score, max }) => ({ key, name, score, max })), topTrait: personalityScores[0].name, completedAt: serverTimestamp(), completedAtClient: new Date().toISOString() }); toast('Reflexión guardada.'); } catch (e) {}
}
$('backFromPersonalityResult').addEventListener('click', () => showView('studentView'));

function pdfHeader(pdf, title) {
  pdf.setFillColor(8, 47, 73); pdf.rect(0, 0, 210, 37, 'F'); pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(17); pdf.text('UEPROMA | PROYÉCTATE', 14, 16);
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(10); pdf.text(title, 14, 26); pdf.setTextColor(25, 48, 61);
}

// Descarga compatible con navegadores de escritorio y teléfonos.
function downloadPdfToDevice(pdf, filename) {
  const blob = pdf.output('blob');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Algunos navegadores móviles abren el PDF en una pestaña; desde allí se puede guardar.
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function getStudentShareText() {
  const first = finalScores[0]?.name || '—';
  const second = finalScores[1]?.name || '—';
  return `He completado mi proceso de orientación vocacional en UEPROMA – Proyéctate. Mis áreas de mayor interés son ${first} y ${second}. El resultado es orientativo y lo conversaré con mi familia y el DECE.`;
}

function shareViaWhatsApp() {
  const message = `${getStudentShareText()}\nConoce la plataforma: ${window.location.href.split('#')[0]}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
}

function shareViaFacebook() {
  const pageUrl = window.location.href.split('#')[0];
  const quote = getStudentShareText();
  const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}&quote=${encodeURIComponent(quote)}`;
  window.open(shareUrl, '_blank', 'noopener,noreferrer');
}
async function createStudentResultPdf() {
  try {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF(); // Hoja A4 Vertical
    const name = currentUser.displayName || 'Estudiante';
    const date = new Date().toLocaleDateString('es-EC');
    
    // Obtener el paralelo del estudiante (si no lo tiene, ponemos uno por defecto)
    let parallel = "Décimo EGB"; 
    try {
      const snap = await getDoc(doc(db, 'users', currentUser.uid));
      if (snap.exists() && snap.data().parallel) {
        parallel = snap.data().parallel;
      }
    } catch(e) { console.log("No se pudo leer el paralelo"); }

    // ==========================================
    // ENCABEZADO INSTITUCIONAL (Membrete)
    // ==========================================
    pdf.setFillColor(8, 47, 73); // Azul oscuro
    pdf.rect(0, 0, 210, 35, 'F');
    
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(16);
    pdf.text('UNIDAD EDUCATIVA "PROVINCIA DE MANABÍ"', 105, 15, { align: 'center' });
    
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.text('Puerto López - Manabí - Ecuador', 105, 22, { align: 'center' });
    pdf.text('Código AMIE: 13H04127 | Año Lectivo: ' + new Date().getFullYear(), 105, 28, { align: 'center' });

    // ==========================================
    // TÍTULO DEL DOCUMENTO
    // ==========================================
    pdf.setTextColor(23, 43, 69);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(18);
    pdf.text('CARTA DE ACEPTACIÓN Y ORIENTACIÓN VOCACIONAL', 105, 55, { align: 'center' });
    
    pdf.setDrawColor(21, 153, 71); // Línea verde
    pdf.setLineWidth(1);
    pdf.line(40, 60, 170, 60);

    // ==========================================
    // CUERPO DEL TEXTO FORMAL
    // ==========================================
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(11);
    pdf.setTextColor(50, 50, 50);
    
    pdf.text('Puerto López, ' + date, 20, 75);
    
    pdf.setFont('helvetica', 'bold');
    pdf.text('A QUIEN CORRESPONDA:', 20, 85);
    
    pdf.setFont('helvetica', 'normal');
    const texto1 = `Por medio de la presente, la Unidad Educativa "Provincia de Manabí" hace constar que el/la estudiante ${name.toUpperCase()}, perteneciente al paralelo ${parallel}, ha completado satisfactoriamente el proceso de Orientación Vocacional y Autoconocimiento en nuestra plataforma digital "UEPROMA - Proyéctate".`;
    pdf.text(pdf.splitTextToSize(texto1, 170), 20, 95);

    const texto2 = `Tras el análisis de sus intereses, se ha determinado que sus principales áreas de afinidad son:`;
    pdf.text(pdf.splitTextToSize(texto2, 170), 20, 115);

    // ==========================================
    // RECUADRO DE RESULTADOS
    // ==========================================
    pdf.setFillColor(241, 246, 252);
    pdf.roundedRect(20, 122, 170, 31, 3, 3, 'F');
    
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(8, 47, 73);
    [[1,132],[2,140],[3,148]].forEach(([n,y],i)=>{ pdf.setFillColor(...(i===0?[21,153,71]:i===1?[14,165,233]:[245,158,11])); pdf.circle(27,y-1.2,2.3,'F'); pdf.setTextColor(255,255,255); pdf.setFont('helvetica','bold'); pdf.setFontSize(7); pdf.text(String(n),27,y+0.4,{align:'center'}); });
    pdf.setTextColor(8,47,73); pdf.setFont('helvetica','bold'); pdf.setFontSize(10);
    pdf.text('1ra Área: ' + finalScores[0].name + ' (' + finalScores[0].score + '/16)', 33, 132);
    pdf.text('2da Área: ' + finalScores[1].name + ' (' + finalScores[1].score + '/16)', 33, 140);
    pdf.text('3ra opción: ' + (finalScores[2]?.name || 'Por definir con el DECE'), 33, 148);

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(50, 50, 50);
    const texto3 = `Con base en estos resultados, se le invita a explorar las Figuras Profesionales (FIP) afines a su perfil, tales como: ${[...new Set([...finalScores[0].fips, ...finalScores[1].fips])].slice(0, 3).join(', ')}.`;
    pdf.text(pdf.splitTextToSize(texto3, 170), 20, 164);

    const texto4 = `Esta carta certifica la participación del estudiante en el proceso, más no constituye una asignación automática de cupo. Se recomienda el acompañamiento familiar y del DECE para la toma de decisiones futuras.`;
    pdf.text(pdf.splitTextToSize(texto4, 170), 20, 180);

    // ==========================================
    // FIRMAS
    // ==========================================
    // Firma Rector
    pdf.setDrawColor(0, 0, 0);
    pdf.setLineWidth(0.5);
    pdf.line(25, 220, 85, 220);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Lic. Jorge Rodríguez Páramo (a)', 55, 226, { align: 'center' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text('Rector de la Institución', 55, 230, { align: 'center' });

    // Firma Representante
    pdf.line(125, 220, 185, 220);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.text('Firma del Representante', 155, 226, { align: 'center' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text('C.I: ____________________', 155, 230, { align: 'center' });

    // Pie de página
    pdf.setFontSize(8);
    pdf.setTextColor(150);
    pdf.text('Documento generado automáticamente por la plataforma UEPROMA.', 105, 280, { align: 'center' });

    return pdf;
    
  } catch (error) {
    console.error('Error al generar PDF:', error);
    throw error;
  }
}


$('downloadStudentPdf').addEventListener('click', async () => {
  try {
    toast('Preparando el informe PDF...');
    const pdf = await createStudentResultPdf();
    downloadPdfToDevice(pdf, 'UEPROMA_Carta_Aceptacion.pdf');
    toast('Informe listo. Si el teléfono lo abre, usa Compartir o Guardar en Archivos.');
  } catch (error) {
    console.error(error);
    toast('No se pudo generar el informe PDF.');
  }
});

$('shareStudentResult')?.addEventListener('click', async () => {
  try {
    const pdf = await createStudentResultPdf();
    const blob = pdf.output('blob');
    const file = typeof File !== 'undefined'
      ? new File([blob], 'UEPROMA_Carta_Aceptacion.pdf', { type: 'application/pdf' })
      : null;
    const text = getStudentShareText();

    // En teléfonos compatibles se adjunta el PDF al menú nativo de compartir.
    if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ title: 'Mi resultado UEPROMA – Proyéctate', text, files: [file] });
    } else if (navigator.share) {
      await navigator.share({ title: 'Mi resultado UEPROMA – Proyéctate', text, url: window.location.href.split('#')[0] });
      toast('Puedes adjuntar el PDF desde Descargas o Archivos.');
    } else if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(`${text}\n${window.location.href.split('#')[0]}`);
      toast('Resumen copiado. Pégalo en WhatsApp o Facebook y adjunta el PDF.');
    } else {
      toast('Usa los botones de WhatsApp o Facebook. Descarga el PDF por separado.');
    }
  } catch (e) {
    if (e.name !== 'AbortError') { console.error(e); toast('No se pudo abrir el menú para compartir.'); }
  }
});

$('shareWhatsApp')?.addEventListener('click', shareViaWhatsApp);
$('shareFacebook')?.addEventListener('click', shareViaFacebook);

$('downloadPersonalityPdf').addEventListener('click', () => {
  const { jsPDF } = window.jspdf; const pdf = new jsPDF(); pdfHeader(pdf, 'REFLEXIÓN DE AUTOCONOCIMIENTO');
  pdf.setFontSize(12); pdf.text('Estudiante: ' + (currentUser.displayName || 'Estudiante'), 14, 52); pdf.setFontSize(11); pdf.text('Preferencias destacadas', 14, 70); let y = 82;
  personalityScores.forEach(x => { pdf.setFont('helvetica', 'bold'); pdf.text(x.name, 14, y); pdf.setFont('helvetica', 'normal'); pdf.text(x.score + '/20', 190, y, { align: 'right' }); y += 10; });
  downloadPdfToDevice(pdf, 'UEPROMA_Autoconocimiento.pdf');
  toast('Reflexión PDF preparada para guardar en tu dispositivo.');
});

$('refreshAdmin').addEventListener('click', loadAdminData);
$('searchStudent').addEventListener('input', renderAdminTable);
$('filterParallel')?.addEventListener('change', () => { selectedStudents.clear(); $('selectAllCheckbox').checked = false; renderAdminTable(); });

async function loadAdminData() {
  if (currentRole !== 'directivo') return;
  try {
    $('adminMessage').textContent = 'Actualizando datos...';
    const [v, p, u] = await Promise.all([getDocs(collection(db, 'vocationalResults')), getDocs(collection(db, 'personalityResults')), getDocs(collection(db, 'users'))]);
    adminVocational = v.docs.map(d => ({ id: d.id, ...d.data() }));
    adminPersonality = p.docs.map(d => ({ id: d.id, ...d.data() }));
    adminStudents = u.docs.map(d => ({ id: d.id, ...d.data() })).filter(x => x.role === 'estudiante');
    selectedStudents.clear();
    renderAdmin();
    $('adminMessage').textContent = `Registros: ${adminStudents.length} estudiantes; ${adminVocational.length} cuestionarios completados y ${adminPersonality.length} perfiles personales.`;
  } catch (e) { $('adminMessage').textContent = 'Error al leer datos. Revisa los permisos.'; }
}

function renderAdmin() {
  const total = adminVocational.length, traits = adminPersonality.length;
  const counts = {}, topCounts = {};
  adminVocational.forEach(r => { (r.scores || []).forEach(s => counts[s.area] = (counts[s.area] || 0) + s.score); const top = r.topArea || r.scores?.slice().sort((a, b) => b.score - a.score)[0]?.area; if (top) topCounts[top] = (topCounts[top] || 0) + 1; });
  const popular = Object.entries(topCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
  $('totalStudents').textContent = adminStudents.length; $('totalPersonality').textContent = traits; $('mostPopular').textContent = popular.length > 19 ? popular.slice(0, 17) + '…' : popular;
  const latest = adminVocational.map(x => x.completedAtClient).filter(Boolean).sort().at(-1);
  $('lastUpdate').textContent = latest ? new Date(latest).toLocaleDateString('es-EC') : '—';
  if (adminChart) adminChart.destroy();
  adminChart = new Chart($('adminChart'), { type: 'bar', data: { labels: AREAS.map(a => a.name), datasets: [{ label: 'Puntaje', data: AREAS.map(a => counts[a.name] || 0), backgroundColor: ['#a855f7','#0ea5e9','#f59e0b','#14b8a6','#22c55e'], borderRadius: 7 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } } });
  if (adminDoughnut) adminDoughnut.destroy();
  adminDoughnut = new Chart($('adminDoughnut'), { type: 'doughnut', data: { labels: ['Vocacional', 'Personal'], datasets: [{ data: [total, traits], backgroundColor: ['#159947','#0ea5e9'], borderWidth: 0 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } } });
  renderAdminTable();
}

function renderAdminTable() {
  const term = ($('searchStudent').value || '').toLowerCase();
  const parallel = $('filterParallel')?.value || 'todos';
  const vocById = new Map(adminVocational.map(r => [r.id, r]));
  const rows = adminStudents.filter(st => {
    const matchesText = (st.displayName || st.studentName || '').toLowerCase().includes(term) || (st.email || '').toLowerCase().includes(term);
    const matchesParallel = parallel === 'todos' || String(st.parallel || '').toUpperCase().endsWith(parallel);
    return matchesText && matchesParallel;
  }).map(st => ({ ...st, result: vocById.get(st.id) || null }));
  filteredAdminStudents = rows;
  $('resultsTable').replaceChildren();
  if (!rows.length) { const tr=document.createElement('tr'),td=document.createElement('td'); td.colSpan=8; td.textContent='No hay estudiantes para este filtro.'; tr.append(td); $('resultsTable').append(tr); updateDeleteBtn(); return; }
  rows.sort((a,b)=>(a.displayName||'').localeCompare(b.displayName||''));
  rows.forEach(st => {
    const tr=document.createElement('tr'); const tdCheck=document.createElement('td'); tdCheck.style.textAlign='center';
    const chk=document.createElement('input'); chk.type='checkbox'; chk.value=st.id; chk.checked=selectedStudents.has(st.id);
    chk.addEventListener('change',e=>{ if(e.target.checked) selectedStudents.add(st.id); else selectedStudents.delete(st.id); updateDeleteBtn(); }); tdCheck.append(chk); tr.append(tdCheck);
    const person=adminPersonality.find(x=>x.id===st.id); const r=st.result;
    const vals=[st.displayName||st.studentName||'Sin nombre',st.email||'—',st.parallel||'Sin paralelo',r?.topArea||'Pendiente',r ? `${r.topScore ?? r.scores?.[0]?.score ?? '—'}/16` : '—',person?'Completado':'Pendiente',r?.completedAtClient?new Date(r.completedAtClient).toLocaleDateString('es-EC'):'—'];
    vals.forEach(v=>{const td=document.createElement('td');td.textContent=String(v);tr.append(td);}); $('resultsTable').append(tr);
  }); updateDeleteBtn();
}

function updateDeleteBtn() {
  const btn = $('deleteSelectedBtn');
  if (selectedStudents.size > 0) { btn.style.display = 'inline-block'; btn.textContent = `🗑️ Eliminar seleccionados (${selectedStudents.size})`; } 
  else { btn.style.display = 'none'; }
  const allChk = $('selectAllCheckbox');
  if (allChk) {
    const visibleIds = [...$('resultsTable').querySelectorAll('input[type="checkbox"]')].map(x=>x.value);
    allChk.checked = visibleIds.length > 0 && visibleIds.every(id=>selectedStudents.has(id));
  }
}

$('selectAllCheckbox')?.addEventListener('change', (e) => {
  const isChecked = e.target.checked;
  $('resultsTable').querySelectorAll('input[type="checkbox"]').forEach(chk => { chk.checked = isChecked; if (isChecked) selectedStudents.add(chk.value); else selectedStudents.delete(chk.value); });
  updateDeleteBtn();
});

$('deleteSelectedBtn')?.addEventListener('click', async () => {
  if (selectedStudents.size === 0) return;
  if (!confirm(`¿Eliminar permanentemente ${selectedStudents.size} registros?`)) return;
  try {
    const batch = writeBatch(db);
    selectedStudents.forEach(id => {
      batch.delete(doc(db, 'vocationalResults', id));
      batch.delete(doc(db, 'personalityResults', id));
      batch.delete(doc(db, 'users', id));
      batch.delete(doc(db, 'progress', id));
    });
    await batch.commit();
    toast('Eliminados correctamente.');
    selectedStudents.clear();
    await loadAdminData();
  } catch (e) {
    console.error(e);
    toast('Error al eliminar. Revisa las reglas de Firestore.');
  }
});

// ============ INFORME PDF TIPO CANVA (2 HOJAS CORREGIDO) ============
$('exportAdminPdf').addEventListener('click', () => {
  try {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const navy=[8,47,73], green=[21,153,71], pale=[241,246,252], ink=[23,43,69];
    const filter=$('filterParallel')?.value||'todos';
    const label=filter==='todos'?'Todos los paralelos':`Décimo EGB ${filter}`;
    const rows=filteredAdminStudents;
    pdf.setFillColor(...pale); pdf.rect(0,0,297,210,'F');
    pdf.setFillColor(...navy); pdf.rect(0,0,297,34,'F'); pdf.setTextColor(255,255,255); pdf.setFont('helvetica','bold'); pdf.setFontSize(16); pdf.text('UNIDAD EDUCATIVA “PROVINCIA DE MANABÍ”',14,13); pdf.setFontSize(13); pdf.text('UEPROMA | PROYÉCTATE · INFORME DE ORIENTACIÓN',14,23); pdf.setFont('helvetica','normal'); pdf.setFontSize(9); pdf.text(`Año lectivo ${new Date().getFullYear()} · ${label}`,14,29);
    const completed=rows.filter(x=>x.result).length;
    const kpis=[['Estudiantes registrados',rows.length],['Cuestionarios completos',completed],['Pendientes',rows.length-completed]];
    kpis.forEach((k,i)=>{const x=14+i*91;pdf.setFillColor(255,255,255);pdf.roundedRect(x,42,83,22,3,3,'F');pdf.setTextColor(100,116,139);pdf.setFontSize(8);pdf.text(k[0],x+5,50);pdf.setTextColor(...navy);pdf.setFont('helvetica','bold');pdf.setFontSize(16);pdf.text(String(k[1]),x+5,59);});
    pdf.setTextColor(...ink);pdf.setFont('helvetica','bold');pdf.setFontSize(11);pdf.text('DASHBOARD · DISTRIBUCIÓN DE INTERESES',14,78);
    try {
      pdf.setFillColor(255,255,255); pdf.roundedRect(14,84,130,88,3,3,'F'); pdf.roundedRect(153,84,130,88,3,3,'F');
      pdf.setTextColor(...navy); pdf.setFontSize(9); pdf.text('Resultados por áreas',19,91); pdf.text('Participación',158,91);
      pdf.addImage(document.getElementById('adminChart').toDataURL('image/png',1),'PNG',18,94,122,73);
      pdf.addImage(document.getElementById('adminDoughnut').toDataURL('image/png',1),'PNG',158,94,120,73);
    } catch(e) { pdf.setTextColor(120); pdf.setFontSize(9); pdf.text('Los gráficos no están disponibles en esta sesión.',20,110); }
    pdf.setFontSize(7); pdf.setTextColor(100); pdf.text('El informe contiene únicamente el dashboard y el listado de estudiantes del filtro seleccionado.',14,183);
    pdf.addPage(); pdf.setFillColor(...pale); pdf.rect(0,0,297,210,'F'); pdf.setFillColor(...navy); pdf.rect(0,0,297,24,'F'); pdf.setTextColor(255,255,255); pdf.setFont('helvetica','bold'); pdf.setFontSize(12); pdf.text('LISTADO DE ESTUDIANTES REGISTRADOS',14,15); pdf.setFont('helvetica','normal'); pdf.setFontSize(8); pdf.text(label,14,20);
    let y=34; const headers=[['N°',14],['ESTUDIANTE',25],['CORREO',91],['PARALELO',164],['ÁREA PRINCIPAL',192],['ESTADO',258]];
    const drawHead=()=>{pdf.setFillColor(...navy);pdf.rect(14,y,269,9,'F');pdf.setTextColor(255,255,255);pdf.setFont('helvetica','bold');pdf.setFontSize(7);headers.forEach(([t,x])=>pdf.text(t,x+2,y+6));y+=12;};
    const footer=()=>{pdf.setFont('helvetica','normal');pdf.setFontSize(7);pdf.setTextColor(110);pdf.text('Documento generado por UEPROMA – Proyéctate. Uso institucional y orientación educativa.',148.5,204,{align:'center'});};
    drawHead();
    rows.forEach((st,i)=>{
      if(y>193){footer();pdf.addPage();pdf.setFillColor(...pale);pdf.rect(0,0,297,210,'F');pdf.setFillColor(...navy);pdf.rect(0,0,297,20,'F');pdf.setTextColor(255,255,255);pdf.setFont('helvetica','bold');pdf.setFontSize(11);pdf.text('CONTINUACIÓN · REGISTRO DE ESTUDIANTES',14,13);y=28;drawHead();}
      const r=st.result; pdf.setTextColor(...ink);pdf.setFont('helvetica','normal');pdf.setFontSize(7);
      const cells=[String(i+1),String(st.displayName||st.studentName||'Sin nombre').slice(0,35),String(st.email||'—').slice(0,38),String(st.parallel||'—'),String(r?.topArea||'Pendiente').slice(0,35),r?'Completado':'Pendiente'];
      cells.forEach((v,j)=>pdf.text(v,headers[j][1]+2,y));pdf.setDrawColor(220,228,235);pdf.line(14,y+2,283,y+2);y+=7;
    });
    footer();
    downloadPdfToDevice(pdf, `UEPROMA_Informe_${filter==='todos'?'Todos':'Decimo_'+filter}.pdf`);toast('Informe PDF preparado para descargar en tu dispositivo.');
  } catch(e){console.error(e);toast('No se pudo generar el PDF institucional.');}
});
