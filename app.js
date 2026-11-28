import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, updateProfile, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, serverTimestamp, collection, getDocs, writeBatch } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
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
let personalityAnswers = Array(20).fill(null), personalityScores = [];
let adminVocational = [], adminPersonality = [];
let studentChart = null, personalityChart = null, adminChart = null, adminDoughnut = null;
let selectedStudents = new Set();

const fipInfo = {
  'Informática': { icon: '💻', desc: 'Tecnología, programación, sistemas, soporte y creación digital.', url: 'https://www.itsqmet.edu.ec/', video: 'https://www.youtube.com/embed/QzIVM0jOmD8' },
  'Contabilidad y Administración': { icon: '📒', desc: 'Registro contable, administración de recursos y análisis financiero.', url: 'https://www.itsqmet.edu.ec/', video: 'https://www.youtube.com/embed/QzIVM0jOmD8' },
  'Comercialización y Ventas': { icon: '🛍️', desc: 'Mercados, promoción, emprendimiento y relación con clientes.', url: 'https://www.itsqmet.edu.ec/', video: 'https://www.youtube.com/embed/QzIVM0jOmD8' },
  'Gestión Administrativa y Logística': { icon: '📦', desc: 'Planificación, cadena de suministro y administración de operaciones.', url: 'https://www.itsqmet.edu.ec/', video: 'https://www.youtube.com/embed/QzIVM0jOmD8' },
  'Gestión Financiera y Contable': { icon: '💹', desc: 'Finanzas, auditoría, presupuestos y control contable.', url: 'https://www.itsqmet.edu.ec/', video: 'https://www.youtube.com/embed/QzIVM0jOmD8' },
  'Soporte Informático': { icon: '🖥️', desc: 'Mantenimiento de equipos, redes y asistencia técnica.', url: 'https://www.itsqmet.edu.ec/', video: 'https://www.youtube.com/embed/QzIVM0jOmD8' },
  'Gestión Turística': { icon: '🧭', desc: 'Turismo, orientación al visitante y experiencias locales.', url: 'https://www.turismo.gob.ec/', video: 'https://www.youtube.com/embed/Z2m3MZLSDXk' },
  'Ventas e Información Turística': { icon: '🧭', desc: 'Turismo, orientación al visitante, comunicación y experiencias locales.', url: 'https://www.turismo.gob.ec/', video: 'https://www.youtube.com/embed/P8ra9X8D1-o' },
  'Servicios Hoteleros': { icon: '🏨', desc: 'Atención, hospitalidad, organización de servicios y experiencias.', url: 'https://www.turismo.gob.ec/', video: 'https://www.youtube.com/embed/aPbmGrvQaHI' },
  'Hostelería y Arte Culinario': { icon: '🍽️', desc: 'Gastronomía, cocina profesional y servicio de hospitalidad.', url: 'https://www.turismo.gob.ec/', video: 'https://www.youtube.com/embed/aPbmGrvQaHI' }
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

const PROGRESS_KEY = uid => `ueproma_progress_${uid}`;
function saveLocalProgress() { if (!currentUser) return; try { localStorage.setItem(PROGRESS_KEY(currentUser.uid), JSON.stringify({ answers, current, personalityAnswers, currentPersonality: current, updatedAt: new Date().toISOString() })); } catch (e) {} }
function loadLocalProgress() { if (!currentUser) return null; try { const raw = localStorage.getItem(PROGRESS_KEY(currentUser.uid)); return raw ? JSON.parse(raw) : null; } catch (e) { return null; } }
async function saveProgressToFirestore() { if (!currentUser) return; try { await setDoc(doc(db, 'progress', currentUser.uid), { uid: currentUser.uid, answers, current, personalityAnswers, currentPersonality: current, updatedAt: serverTimestamp() }, { merge: true }); } catch (e) {} }
function clearLocalProgress() { if (!currentUser) return; try { localStorage.removeItem(PROGRESS_KEY(currentUser.uid)); } catch (e) {} }
function hasResumeableQuiz() { const saved = loadLocalProgress(); if (!saved || !Array.isArray(saved.answers)) return false; return saved.answers.some(a => a === null) && saved.answers.some(a => a !== null); }
function showResumeBanner() { const banner = $('resumeBanner'); if (!banner) return; banner.classList.toggle('hidden', !hasResumeableQuiz()); }

async function resolveRole(user) { const snap = await getDoc(doc(db, 'users', user.uid)); return snap.exists() ? snap.data().role : 'estudiante'; }
async function enter(user, requestedRole = null) {
  currentUser = user; currentRole = await resolveRole(user);
  if (requestedRole && requestedRole !== currentRole) throw new Error('Acceso denegado. Solicita autorización.');
  $('studentName').textContent = (user.displayName || user.email?.split('@')[0] || 'estudiante').split(' ')[0];
  if (currentRole === 'directivo') { showView('adminView'); await loadAdminData(); } else { showView('studentView'); showResumeBanner(); }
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

$('startQuiz').addEventListener('click', () => {
  const saved = loadLocalProgress();
  if (saved && Array.isArray(saved.answers) && saved.answers.some(a => a !== null) && saved.answers.some(a => a === null)) {
    if (!confirm('Tienes un test en progreso. ¿Continuar donde quedaste?')) { answers = Array(80).fill(null); current = 0; } 
    else { answers = saved.answers; current = Math.min(saved.current || 0, 79); }
  } else { answers = Array(80).fill(null); current = 0; }
  renderQuestion(); showView('quizView');
});
$('backStudent').addEventListener('click', () => { saveLocalProgress(); showView('studentView'); showResumeBanner(); });
$('resumeQuizBtn')?.addEventListener('click', () => { const saved = loadLocalProgress(); if (!saved) return; answers = saved.answers; current = Math.min(saved.current || 0, 79); renderQuestion(); showView('quizView'); });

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
$('prevQuestion').addEventListener('click', () => { if (current > 0) { current--; renderQuestion(); saveLocalProgress(); } });
$('nextQuestion').addEventListener('click', () => { if (answers[current] === null) return; if (current < 79) { current++; renderQuestion(); saveLocalProgress(); } else finishVocational(); });

async function finishVocational() {
  finalScores = AREAS.map(a => ({ ...a, score: a.questions.filter(q => answers[q - 1] === true).length })).sort((a, b) => b.score - a.score);
  renderVocationalResult(); showView('resultView'); clearLocalProgress(); await saveVocational();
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
$('restartQuiz').addEventListener('click', () => { answers = Array(80).fill(null); current = 0; clearLocalProgress(); renderQuestion(); showView('quizView'); });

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
$('downloadStudentPdf').addEventListener('click', async () => {
  toast('Generando Carta de Aceptación...');
  
  try {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF(); // Hoja A4 Vertical
    const name = currentUser.displayName || 'Estudiante';
    const date = new Date().toLocaleDateString('es-EC');
    
    // Obtener el paralelo del estudiante (si no lo tiene, ponemos uno por defecto)
    let parallel = "3ro BGU A"; 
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
    pdf.text('Código AMIE: 13H00000 | Año Lectivo: ' + new Date().getFullYear(), 105, 28, { align: 'center' });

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
    pdf.roundedRect(20, 122, 170, 25, 3, 3, 'F');
    
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(8, 47, 73);
    pdf.text('1ra Área: ' + finalScores[0].name + ' (' + finalScores[0].score + '/16)', 25, 132);
    pdf.text('2da Área: ' + finalScores[1].name + ' (' + finalScores[1].score + '/16)', 25, 140);

    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(50, 50, 50);
    const texto3 = `Con base en estos resultados, se le invita a explorar las Figuras Profesionales (FIP) afines a su perfil, tales como: ${[...new Set([...finalScores[0].fips, ...finalScores[1].fips])].slice(0, 3).join(', ')}.`;
    pdf.text(pdf.splitTextToSize(texto3, 170), 20, 158);

    const texto4 = `Esta carta certifica la participación del estudiante en el proceso, más no constituye una asignación automática de cupo. Se recomienda el acompañamiento familiar y del DECE para la toma de decisiones futuras.`;
    pdf.text(pdf.splitTextToSize(texto4, 170), 20, 172);

    // ==========================================
    // FIRMAS
    // ==========================================
    // Firma Rector
    pdf.setDrawColor(0, 0, 0);
    pdf.setLineWidth(0.5);
    pdf.line(25, 220, 85, 220);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Msc. Rector (a)', 55, 226, { align: 'center' });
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

    // Guardar
    pdf.save('UEPROMA_Carta_Aceptacion.pdf');
    toast('Carta generada con éxito.');
    
  } catch (error) {
    console.error("Error al generar PDF:", error);
    toast('Error al generar la carta.');
  }
});

$('downloadPersonalityPdf').addEventListener('click', () => {
  const { jsPDF } = window.jspdf; const pdf = new jsPDF(); pdfHeader(pdf, 'REFLEXIÓN DE AUTOCONOCIMIENTO');
  pdf.setFontSize(12); pdf.text('Estudiante: ' + (currentUser.displayName || 'Estudiante'), 14, 52); pdf.setFontSize(11); pdf.text('Preferencias destacadas', 14, 70); let y = 82;
  personalityScores.forEach(x => { pdf.setFont('helvetica', 'bold'); pdf.text(x.name, 14, y); pdf.setFont('helvetica', 'normal'); pdf.text(x.score + '/20', 190, y, { align: 'right' }); y += 10; });
  pdf.save('UEPROMA_Autoconocimiento.pdf');
});

$('refreshAdmin').addEventListener('click', loadAdminData);
$('searchStudent').addEventListener('input', renderAdminTable);

async function loadAdminData() {
  if (currentRole !== 'directivo') return;
  try {
    $('adminMessage').textContent = 'Actualizando datos...';
    const [v, p] = await Promise.all([getDocs(collection(db, 'vocationalResults')), getDocs(collection(db, 'personalityResults'))]);
    adminVocational = v.docs.map(d => ({ id: d.id, ...d.data() }));
    adminPersonality = p.docs.map(d => ({ id: d.id, ...d.data() }));
    selectedStudents.clear();
    renderAdmin();
    $('adminMessage').textContent = `Datos cargados: ${adminVocational.length} vocacionales y ${adminPersonality.length} personales.`;
  } catch (e) { $('adminMessage').textContent = 'Error al leer datos. Revisa los permisos.'; }
}

function renderAdmin() {
  const total = adminVocational.length, traits = adminPersonality.length;
  const counts = {}, topCounts = {};
  adminVocational.forEach(r => { (r.scores || []).forEach(s => counts[s.area] = (counts[s.area] || 0) + s.score); const top = r.topArea || r.scores?.slice().sort((a, b) => b.score - a.score)[0]?.area; if (top) topCounts[top] = (topCounts[top] || 0) + 1; });
  const popular = Object.entries(topCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
  $('totalStudents').textContent = total; $('totalPersonality').textContent = traits; $('mostPopular').textContent = popular.length > 19 ? popular.slice(0, 17) + '…' : popular;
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
  $('resultsTable').replaceChildren();
  const rows = adminVocational.filter(r => (r.studentName || '').toLowerCase().includes(term) || (r.email || '').toLowerCase().includes(term));
  if (!rows.length) {
    const tr = document.createElement('tr'), td = document.createElement('td');
    td.colSpan = 7; td.textContent = 'No hay registros.'; tr.append(td); $('resultsTable').append(tr); return;
  }
  rows.sort((a, b) => (b.completedAtClient || '').localeCompare(a.completedAtClient || ''));
  rows.forEach(r => {
    const tr = document.createElement('tr');
    const person = adminPersonality.find(x => x.id === r.id);
    const tdCheck = document.createElement('td'); tdCheck.style.textAlign = 'center';
    const chk = document.createElement('input'); chk.type = 'checkbox'; chk.value = r.id; chk.checked = selectedStudents.has(r.id);
    chk.addEventListener('change', (e) => { if (e.target.checked) selectedStudents.add(r.id); else selectedStudents.delete(r.id); updateDeleteBtn(); });
    tdCheck.append(chk); tr.append(tdCheck);
    const vals = [r.studentName || 'Sin nombre', r.email || '—', r.topArea || '—', (r.topScore ?? '—') + '/16', person ? 'Completado' : 'Pendiente', r.completedAtClient ? new Date(r.completedAtClient).toLocaleDateString('es-EC') : '—'];
    vals.forEach(v => { const td = document.createElement('td'); td.textContent = String(v); tr.append(td); });
    $('resultsTable').append(tr);
  });
  updateDeleteBtn();
}

function updateDeleteBtn() {
  const btn = $('deleteSelectedBtn');
  if (selectedStudents.size > 0) { btn.style.display = 'inline-block'; btn.textContent = `🗑️ Eliminar seleccionados (${selectedStudents.size})`; } 
  else { btn.style.display = 'none'; }
  const allChk = $('selectAllCheckbox');
  if (allChk) {
    const totalVisible = $('resultsTable').querySelectorAll('input[type="checkbox"]').length;
    allChk.checked = totalVisible > 0 && selectedStudents.size === totalVisible;
  }
}

$('selectAllCheckbox')?.addEventListener('change', (e) => {
  const isChecked = e.target.checked;
  $('resultsTable').querySelectorAll('input[type="checkbox"]').forEach(chk => {
    chk.checked = isChecked;
    if (isChecked) selectedStudents.add(chk.value); else selectedStudents.delete(chk.value);
  });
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
$('exportAdminPdf').addEventListener('click', async () => {
  toast('Generando informe, por favor espera...');
  
  try {
    const { jsPDF } = window.jspdf;
    // Hoja A4 Horizontal
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    
    // --- CONFIGURACIÓN DE COLORES ---
    const colorAzulOscuro = [8, 47, 73];   // #082f49
    const colorVerde = [21, 153, 71];      // #159947
    const colorGrisFondo = [241, 246, 252]; // #f1f6fc
    const colorTextoOscuro = [23, 43, 69];
    const colorTextoClaro = [100, 116, 139];

    // ==========================================
    // PÁGINA 1: DASHBOARD (Estadísticas y Gráficos)
    // ==========================================
    
    // 1. Fondo general
    pdf.setFillColor(...colorGrisFondo);
    pdf.rect(0, 0, 297, 210, 'F');

    // 2. Cabecera (Banner Azul)
    pdf.setFillColor(...colorAzulOscuro);
    pdf.roundedRect(14, 14, 269, 25, 3, 3, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(16);
    pdf.text('UEPROMA | DASHBOARD DE ORIENTACIÓN', 22, 26);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.text('Seguimiento consolidado - Proceso ' + new Date().getFullYear(), 22, 33);

    // 3. Tarjetas de Datos (KPIs)
    // Calculamos los datos rápido
    const total = adminVocational.length;
    const traits = adminPersonality.length;
    const topCounts = {};
    adminVocational.forEach(r => { const t = r.topArea || '—'; topCounts[t] = (topCounts[t] || 0) + 1; });
    const popular = Object.entries(topCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
    const latest = adminVocational.map(x => x.completedAtClient).filter(Boolean).sort().at(-1);
    const dateStr = latest ? new Date(latest).toLocaleDateString('es-EC') : '—';

    const dibujarTarjeta = (x, y, ancho, titulo, valor, subtitulo) => {
      pdf.setFillColor(255, 255, 255);
      pdf.roundedRect(x, y, ancho, 22, 2, 2, 'F');
      pdf.setTextColor(...colorTextoClaro);
      pdf.setFontSize(7);
      pdf.setFont('helvetica', 'bold');
      pdf.text(titulo.toUpperCase(), x + 4, y + 6);
      pdf.setTextColor(...colorAzulOscuro);
      pdf.setFontSize(14);
      pdf.text(String(valor).substring(0, 18), x + 4, y + 14);
      pdf.setTextColor(160, 174, 192);
      pdf.setFontSize(6);
      pdf.setFont('helvetica', 'normal');
      pdf.text(subtitulo, x + 4, y + 19);
    };

    dibujarTarjeta(14, 48, 63, 'Estudiantes', total, 'Cuestionarios');
    dibujarTarjeta(82, 48, 63, 'Perfiles', traits, 'Test personales');
    dibujarTarjeta(150, 48, 63, 'Área Común', popular, 'Entre resultados');
    dibujarTarjeta(218, 48, 65, 'Actualización', dateStr, 'Último registro');

    // 4. Recuadros para los Gráficos
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(14, 78, 130, 115, 2, 2, 'F');
    pdf.roundedRect(153, 78, 130, 115, 2, 2, 'F');

    pdf.setTextColor(...colorTextoOscuro);
    pdf.setFontSize(11);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Distribución por áreas', 18, 86);
    pdf.text('Participación de estudiantes', 157, 86);

    // Insertamos los gráficos capturados (Chart.js)
    try {
      const imgBarras = document.getElementById('adminChart').toDataURL('image/png', 1.0);
      const imgDona = document.getElementById('adminDoughnut').toDataURL('image/png', 1.0);
      pdf.addImage(imgBarras, 'PNG', 18, 92, 122, 95);
      pdf.addImage(imgDona, 'PNG', 160, 92, 116, 95);
    } catch (e) {
      pdf.setTextColor(200, 0, 0);
      pdf.text('Gráficos no disponibles. Recargue la página.', 50, 130);
    }

    // ==========================================
    // PÁGINA 2: TABLA DE REGISTROS
    // ==========================================
    pdf.addPage();
    
    // Fondo general
    pdf.setFillColor(...colorGrisFondo);
    pdf.rect(0, 0, 297, 210, 'F');

    // Cabecera
    pdf.setFillColor(...colorAzulOscuro);
    pdf.roundedRect(14, 14, 269, 15, 3, 3, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(12);
    pdf.text('REGISTRO DE ESTUDIANTES EVALUADOS', 22, 24);

    // Recuadro Blanco para la Tabla
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(14, 34, 269, 160, 2, 2, 'F');

    // Cabecera de la Tabla
    pdf.setFillColor(241, 245, 249);
    pdf.rect(16, 38, 265, 8, 'F');
    
    pdf.setTextColor(...colorTextoClaro);
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.text('ESTUDIANTE', 20, 43.5);
    pdf.text('CORREO', 70, 43.5);
    pdf.text('ÁREA PRINCIPAL', 125, 43.5);
    pdf.text('PUNTAJE', 195, 43.5);
    pdf.text('TEST PERSONAL', 215, 43.5);
    pdf.text('FECHA', 255, 43.5);

    // Filas
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(...colorTextoOscuro);
    let y = 52;

    adminVocational.slice(0, 20).forEach(r => { // Límite de 20 para que quepa
      const person = adminPersonality.find(x => x.id === r.id);
      const fecha = r.completedAtClient ? new Date(r.completedAtClient).toLocaleDateString('es-EC') : '—';
      const puntaje = (r.topScore ?? r.scores?.[0]?.score ?? '—') + '/16';
      
      pdf.text(String(r.studentName || 'Sin nombre').substring(0, 35), 20, y);
      pdf.text(String(r.email || '—').substring(0, 38), 70, y);
      pdf.text(String(r.topArea || '—').substring(0, 40), 125, y);
      pdf.text(puntaje, 195, y);
      pdf.text(person ? 'Completado' : 'Pendiente', 215, y);
      pdf.text(fecha, 255, y);
      
      // Línea separadora
      pdf.setDrawColor(240, 240, 240);
      pdf.line(16, y + 2, 281, y + 2);
      y += 7;
    });

    if (adminVocational.length > 20) {
      pdf.setFontSize(7);
      pdf.setTextColor(150);
      pdf.text(`* Mostrando los primeros 20 registros de ${adminVocational.length} en total.`, 20, 188);
    }

    // Pie de página
    pdf.setFontSize(7);
    pdf.setTextColor(150);
    pdf.text('Documento generado automáticamente por la Plataforma UEPROMA - Proyéctate.', 148.5, 202, { align: 'center' });

    // Guardar PDF
    pdf.save('UEPROMA_Informe_Dashboard.pdf');
    toast('Informe generado con éxito.');
    
  } catch (error) {
    console.error("🔥 ERROR DETALLADO:", error);
    toast('Error al generar. Revisa la consola (F12).');
  }
});
