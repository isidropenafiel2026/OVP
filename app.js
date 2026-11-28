import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, updateProfile, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, serverTimestamp, collection, getDocs, deleteDoc, writeBatch } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { QUESTIONS, AREAS } from './questions.js';

// Configuración de Firebase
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

const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app);
const $ = id => document.getElementById(id);
const views = ['authView','studentView','quizView','personalityView','resultView','personalityResultView','adminView'];

// Variables globales
let currentUser=null, currentRole=null, mode='login';
let answers=Array(80).fill(null), current=0, finalScores=[];
let personalityAnswers=Array(20).fill(null), personalityScores=[];
let adminVocational=[], adminPersonality=[];
let studentChart=null, personalityChart=null, adminChart=null, adminDoughnut=null;
let selectedStudents = new Set(); // Para la selección múltiple

// Configuración de Figuras Profesionales (FIP)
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

// Configuración del Test de Personalidad
const PERSONALITY = [
  {key:'creativo',name:'Creatividad e iniciativa',desc:'Disfrutas imaginar alternativas, proponer ideas y encontrar maneras originales de expresar lo que piensas.',items:['Me gusta imaginar distintas maneras de hacer una actividad.','Disfruto crear, diseñar o construir algo propio.','Cuando surge un reto, propongo ideas diferentes.','Me interesa expresar mis ideas mediante proyectos.']},
  {key:'analitico',name:'Pensamiento analítico',desc:'Te interesa observar, comparar información, investigar y comprender cómo funcionan las cosas.',items:['Me gusta investigar antes de llegar a una conclusión.','Disfruto resolver problemas paso a paso.','Me fijo en los detalles y busco explicaciones.','Me interesa trabajar con datos, patrones o experimentos.']},
  {key:'social',name:'Colaboración y comunicación',desc:'Valoras el diálogo, el trabajo en equipo y la posibilidad de aprender junto a otras personas.',items:['Me siento cómodo/a compartiendo ideas con otras personas.','Me gusta escuchar y comprender distintos puntos de vista.','Disfruto colaborar para alcanzar una meta común.','Me interesa participar en actividades para mi comunidad.']},
  {key:'organizacion',name:'Organización y liderazgo',desc:'Te agrada planificar, asumir responsabilidades y coordinar tareas para alcanzar objetivos.',items:['Me gusta organizar mis tareas y establecer prioridades.','Suelo tomar la iniciativa cuando un grupo necesita organizarse.','Disfruto planificar actividades y dar seguimiento a sus avances.','Me esfuerzo por cumplir los compromisos que asumo.']},
  {key:'practico',name:'Aprendizaje práctico',desc:'Prefieres aprender haciendo, experimentar y aplicar lo aprendido en situaciones concretas.',items:['Aprendo mejor cuando puedo practicar lo que estudio.','Me gusta reparar, armar o manipular materiales y herramientas.','Disfruto participar en actividades con resultados concretos.','Me motiva aprender habilidades que puedo aplicar en la vida diaria.']}
].flatMap(group => group.items.map(text => ({ text, trait: group.key, traitName: group.name, traitDesc: group.desc })));

function showView(id){ views.forEach(v => $(v).classList.toggle('hidden', v !== id)); $('logoutBtn').classList.toggle('hidden', !currentUser); $('roleBadge').classList.toggle('hidden', !currentRole); if(currentRole) $('roleBadge').textContent = currentRole === 'directivo' ? 'Acceso Directivo' : 'Acceso Estudiante'; window.scrollTo({top:0, behavior:'smooth'}); }
function toast(msg){ const t=$('toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),2600); }
function authMsg(msg){ $('authMessage').textContent=msg; }
function friendlyError(e){ const m={'auth/email-already-in-use':'Este correo ya tiene una cuenta. Inicia sesión.','auth/invalid-email':'El correo no tiene un formato válido.','auth/weak-password':'La contraseña debe tener al menos 6 caracteres.','auth/invalid-credential':'Correo o contraseña incorrectos.','auth/popup-closed-by-user':'Se cerró la ventana de Google.','permission-denied':'No tienes permisos para consultar esta información.'}; return m[e.code] || e.message || 'No se pudo completar la operación.'; }
function setMode(next){ mode = next; document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.mode === mode)); $('nameField').classList.toggle('hidden', mode !== 'register'); $('accessRole').disabled = mode === 'register'; if(mode === 'register') $('accessRole').value = 'estudiante'; $('authTitle').textContent = mode === 'register' ? 'Crea tu cuenta' : 'Bienvenido/a'; $('authSubtitle').textContent = mode === 'register' ? 'Regístrate para iniciar tu proceso de orientación.' : 'Ingresa para comenzar tu experiencia vocacional.'; $('authSubmit').textContent = mode === 'register' ? 'Crear mi cuenta →' : 'Ingresar →'; authMsg(''); }
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

// Persistencia de progreso
const PROGRESS_KEY = uid => `ueproma_progress_${uid}`;
function saveLocalProgress(){ if(!currentUser) return; try{ localStorage.setItem(PROGRESS_KEY(currentUser.uid), JSON.stringify({ answers, current, personalityAnswers, currentPersonality: current, updatedAt: new Date().toISOString() })); }catch(e){} }
function loadLocalProgress(){ if(!currentUser) return null; try{ const raw = localStorage.getItem(PROGRESS_KEY(currentUser.uid)); return raw ? JSON.parse(raw) : null; }catch(e){ return null; } }
async function saveProgressToFirestore(){ if(!currentUser) return; try{ await setDoc(doc(db, 'progress', currentUser.uid), { uid: currentUser.uid, answers, current, personalityAnswers, currentPersonality: current, updatedAt: serverTimestamp() }, { merge: true }); }catch(e){} }
function clearLocalProgress(){ if(!currentUser) return; try{ localStorage.removeItem(PROGRESS_KEY(currentUser.uid)); }catch(e){} }
function hasResumeableQuiz(){ const saved = loadLocalProgress(); if(!saved || !Array.isArray(saved.answers)) return false; return saved.answers.some(a => a === null) && saved.answers.some(a => a !== null); }
function showResumeBanner(){ const banner = $('resumeBanner'); if(!banner) return; banner.classList.toggle('hidden', !hasResumeableQuiz()); }

// Autenticación
async function resolveRole(user){ const snap = await getDoc(doc(db, 'users', user.uid)); return snap.exists() ? snap.data().role : 'estudiante'; }
async function enter(user, requestedRole = null){
  currentUser = user; currentRole = await resolveRole(user);
  if(requestedRole && requestedRole !== currentRole){ throw new Error(requestedRole === 'directivo' ? 'Esta cuenta no tiene autorización Directivo. Solicita la habilitación al administrador institucional.' : 'Esta cuenta está registrada con otro tipo de acceso.'); }
  $('studentName').textContent = (user.displayName || user.email?.split('@')[0] || 'estudiante').split(' ')[0];
  if(currentRole === 'directivo'){ showView('adminView'); await loadAdminData(); } else { showView('studentView'); showResumeBanner(); }
}

$('authForm').addEventListener('submit', async e => {
  e.preventDefault(); authMsg('');
  const email = $('email').value.trim(), password = $('password').value, requested = $('accessRole').value;
  try{
    if(mode === 'register'){
      if(requested !== 'estudiante') throw new Error('El registro público solo permite crear cuentas de estudiante.');
      const name = $('fullName').value.trim();
      if(name.length < 4) throw new Error('Escribe tus nombres y apellidos.');
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      await setDoc(doc(db, 'users', cred.user.uid), { uid: cred.user.uid, displayName: name, email, role: 'estudiante', createdAt: serverTimestamp() });
      await enter(cred.user, 'estudiante');
    }else{
      const cred = await signInWithEmailAndPassword(auth, email, password);
      await enter(cred.user, requested);
    }
  }catch(err){ authMsg(friendlyError(err)); if(auth.currentUser && currentRole === null) await signOut(auth).catch(() => {}); }
});

$('googleBtn').addEventListener('click', async () => {
  try{
    const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' });
    const r = await signInWithPopup(auth, p);
    const snap = await getDoc(doc(db, 'users', r.user.uid));
    if(!snap.exists()){ await setDoc(doc(db, 'users', r.user.uid), { uid: r.user.uid, displayName: r.user.displayName || '', email: r.user.email || '', role: 'estudiante', createdAt: serverTimestamp() }); }
    await enter(r.user, $('accessRole').value);
  }catch(e){ authMsg(friendlyError(e)); }
});

onAuthStateChanged(auth, async user => {
  if(!user){ currentUser = null; currentRole = null; showView('authView'); return; }
  try{ await enter(user); } catch(e){ authMsg(friendlyError(e)); await signOut(auth); }
});
$('logoutBtn').addEventListener('click', () => signOut(auth));

// Test vocacional
$('startQuiz').addEventListener('click', () => {
  const saved = loadLocalProgress();
  if(saved && Array.isArray(saved.answers) && saved.answers.some(a => a !== null) && saved.answers.some(a => a === null)){
    if(!confirm('Tienes un test vocacional en progreso. ¿Deseas continuar donde quedaste?\n(Aceptar = continuar, Cancelar = reiniciar)')) { answers = Array(80).fill(null); current = 0; } 
    else { answers = saved.answers; current = Math.min(saved.current || 0, 79); }
  }else{ answers = Array(80).fill(null); current = 0; }
  renderQuestion(); showView('quizView');
});
$('backStudent').addEventListener('click', () => { saveLocalProgress(); showView('studentView'); showResumeBanner(); });
$('resumeQuizBtn')?.addEventListener('click', () => { const saved = loadLocalProgress(); if(!saved) return; answers = saved.answers; current = Math.min(saved.current || 0, 79); renderQuestion(); showView('quizView'); });

function renderQuestion(){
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
$('prevQuestion').addEventListener('click', () => { if(current > 0){ current--; renderQuestion(); saveLocalProgress(); } });
$('nextQuestion').addEventListener('click', () => { if(answers[current] === null) return; if(current < 79){ current++; renderQuestion(); saveLocalProgress(); } else finishVocational(); });

async function finishVocational(){
  finalScores = AREAS.map(a => ({ ...a, score: a.questions.filter(q => answers[q - 1] === true).length })).sort((a, b) => b.score - a.score);
  renderVocationalResult(); showView('resultView'); clearLocalProgress(); await saveVocational();
}

function renderVocationalResult(){
  const [first, second] = finalScores;
  $('topIcon').textContent = first.icon; $('topArea').textContent = first.name; $('topDescription').textContent = first.desc; $('topScore').textContent = first.score + ' / 16';
  $('secondArea').textContent = second.name; $('secondDescription').textContent = second.desc; $('secondScore').textContent = second.score + ' / 16';

  const fipCards = $('fipCards'); fipCards.replaceChildren();
  const fips = [...new Set([...first.fips, ...second.fips])];
  fips.forEach(name => {
    const info = fipInfo[name]; if(!info) return;
    const el = document.createElement('article'); el.className = 'fip-card';
    el.innerHTML = `
      <div class="fip-icon">${info.icon}</div>
      <h3></h3>
      <p></p>
      <div class="fip-video">
        <iframe src="${info.video}" title="${name}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>
      </div>
      <div class="fip-actions">
        <a class="btn-secondary" href="${info.url}" target="_blank" rel="noopener">Explorar más ↗</a>
      </div>
      <span class="pill">OPCIÓN PARA EXPLORAR</span>`;
    el.querySelector('h3').textContent = name; el.querySelector('p').textContent = info.desc; fipCards.append(el);
  });

  if(studentChart) studentChart.destroy();
  studentChart = new Chart($('studentChart'), {
    type: 'bar', data: { labels: finalScores.map(x => x.name), datasets: [{ label: 'Intereses / 16', data: finalScores.map(x => x.score), backgroundColor: ['#159947','#0ea5e9','#f59e0b','#14b8a6','#a855f7'], borderRadius: 8 }] },
    options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, scales: { x: { beginAtZero: true, max: 16, ticks: { stepSize: 4 } } }, plugins: { legend: { display: false } } }
  });
}

async function saveVocational(){
  const result = { uid: currentUser.uid, studentName: currentUser.displayName || '', email: currentUser.email || '', answers: answers.map((v, i) => ({ question: i + 1, interested: v })), scores: finalScores.map(a => ({ area: a.name, score: a.score })), topArea: finalScores[0].name, topScore: finalScores[0].score, completedAt: serverTimestamp(), completedAtClient: new Date().toISOString() };
  try{ await setDoc(doc(db, 'vocationalResults', currentUser.uid), result); toast('Resultado guardado correctamente.'); }catch(e){ toast('No se pudo guardar en Firestore.'); }
}
$('restartQuiz').addEventListener('click', () => { answers = Array(80).fill(null); current = 0; clearLocalProgress(); renderQuestion(); showView('quizView'); });

// Test de autoconocimiento
$('startPersonality').addEventListener('click', () => { personalityAnswers = Array(20).fill(null); current = 0; renderPersonality(); showView('personalityView'); });
$('backPersonality').addEventListener('click', () => { saveLocalProgress(); showView('studentView'); });

function renderPersonality(){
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
$('prevPersonality').addEventListener('click', () => { if(current > 0){ current--; renderPersonality(); saveLocalProgress(); } });
$('nextPersonality').addEventListener('click', () => { if(personalityAnswers[current] === null) return; if(current < 19){ current++; renderPersonality(); saveLocalProgress(); } else finishPersonality(); });

async function finishPersonality(){
  const groups = ['creativo','analitico','social','organizacion','practico'];
  personalityScores = groups.map(key => { const qs = PERSONALITY.map((q, i) => ({ q, i })).filter(x => x.q.trait === key); return { key, name: qs[0].q.traitName, description: qs[0].q.traitDesc, score: qs.reduce((s, x) => s + personalityAnswers[x.i], 0), max: 20 }; }).sort((a, b) => b.score - a.score);
  $('personalityTop').textContent = 'Tendencia destacada: ' + personalityScores[0].name;
  $('personalityDescription').textContent = personalityScores[0].description + ' Las demás dimensiones también forman parte de tu manera de aprender y participar; no existe un perfil mejor que otro.';
  if(personalityChart) personalityChart.destroy();
  personalityChart = new Chart($('personalityChart'), { type: 'radar', data: { labels: personalityScores.map(x => x.name), datasets: [{ label: 'Preferencias (máximo 20)', data: personalityScores.map(x => x.score), backgroundColor: 'rgba(21,153,71,.18)', borderColor: '#159947', pointBackgroundColor: '#159947' }] }, options: { responsive: true, maintainAspectRatio: false, scales: { r: { min: 0, max: 20, ticks: { stepSize: 5 } } }, plugins: { legend: { display: false } } } });
  showView('personalityResultView');
  try{ await setDoc(doc(db, 'personalityResults', currentUser.uid), { uid: currentUser.uid, studentName: currentUser.displayName || '', email: currentUser.email || '', answers: personalityAnswers, traits: personalityScores.map(({ key, name, score, max }) => ({ key, name, score, max })), topTrait: personalityScores[0].name, completedAt: serverTimestamp(), completedAtClient: new Date().toISOString() }); toast('Tu reflexión personal fue guardada.'); }catch(e){}
}
$('backFromPersonalityResult').addEventListener('click', () => showView('studentView'));

// PDFs del estudiante
function pdfHeader(pdf, title){
  pdf.setFillColor(8, 47, 73); pdf.rect(0, 0, 210, 37, 'F'); pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold'); pdf.setFontSize(17); pdf.text('UEPROMA | PROYÉCTATE', 14, 16);
  pdf.setFont('helvetica', 'normal'); pdf.setFontSize(10); pdf.text(title, 14, 26); pdf.setTextColor(25, 48, 61);
}

$('downloadStudentPdf').addEventListener('click', () => {
  const { jsPDF } = window.jspdf; const pdf = new jsPDF(); const name = currentUser.displayName || 'Estudiante'; const date = new Date().toLocaleDateString('es-EC');
  pdfHeader(pdf, 'INFORME PERSONAL DE INTERESES VOCACIONALES'); pdf.setFontSize(11);
  pdf.text('Estudiante: ' + name, 14, 50); pdf.text('Correo: ' + (currentUser.email || ''), 14, 58); pdf.text('Fecha: ' + date, 14, 66);
  pdf.setFont('helvetica', 'bold'); pdf.text('Resultados por área', 14, 82); let y = 92; pdf.setFont('helvetica', 'normal');
  finalScores.forEach(a => { pdf.text(a.name, 14, y); pdf.text(a.score + '/16', 190, y, { align: 'right' }); pdf.setDrawColor(220, 230, 238); pdf.line(14, y + 2, 192, y + 2); y += 10; });
  y += 8; pdf.setFont('helvetica', 'bold'); pdf.text('Orientación', 14, y); y += 8; pdf.setFont('helvetica', 'normal');
  const text = `Tu área de mayor interés es ${finalScores[0].name}. La segunda es ${finalScores[1].name}. Este resultado refleja tus preferencias actuales y no determina tu futuro académico o profesional.`;
  pdf.text(pdf.splitTextToSize(text, 180), 14, y); y += 25; pdf.setFont('helvetica', 'bold'); pdf.text('Figuras profesionales para explorar', 14, y); y += 8; pdf.setFont('helvetica', 'normal');
  [...new Set([...finalScores[0].fips, ...finalScores[1].fips])].forEach(f => { pdf.text('• ' + f, 17, y); y += 7; });
  pdf.setFontSize(8); pdf.setTextColor(100); pdf.text(pdf.splitTextToSize('Instrumento orientativo de autoconocimiento. No es diagnóstico psicológico ni asignación de cupo. Se recomienda conversar con la familia y el DECE.', 180), 14, 270);
  pdf.save('UEPROMA_Informe_y_Constancia.pdf');
});
$('downloadPersonalityPdf').addEventListener('click', () => {
  const { jsPDF } = window.jspdf; const pdf = new jsPDF(); pdfHeader(pdf, 'REFLEXIÓN DE AUTOCONOCIMIENTO');
  pdf.setFontSize(12); pdf.text('Estudiante: ' + (currentUser.displayName || 'Estudiante'), 14, 52); pdf.setFontSize(11); pdf.text('Preferencias destacadas', 14, 70); let y = 82;
  personalityScores.forEach(x => { pdf.setFont('helvetica', 'bold'); pdf.text(x.name, 14, y); pdf.setFont('helvetica', 'normal'); pdf.text(x.score + '/20', 190, y, { align: 'right' }); y += 7; pdf.text(pdf.splitTextToSize(x.description, 178), 14, y); y += 15; });
  pdf.save('UEPROMA_Autoconocimiento.pdf');
});

// ADMINISTRADOR
$('refreshAdmin').addEventListener('click', loadAdminData);
$('searchStudent').addEventListener('input', renderAdminTable);

async function loadAdminData(){
  if(currentRole !== 'directivo') return;
  try{
    $('adminMessage').textContent = 'Actualizando datos...';
    const [v, p] = await Promise.all([ getDocs(collection(db, 'vocationalResults')), getDocs(collection(db, 'personalityResults')) ]);
    adminVocational = v.docs.map(d => ({ id: d.id, ...d.data() }));
    adminPersonality = p.docs.map(d => ({ id: d.id, ...d.data() }));
    selectedStudents.clear();
    renderAdmin();
    $('adminMessage').textContent = `Datos cargados: ${adminVocational.length} procesos vocacionales y ${adminPersonality.length} test personales.`;
  }catch(e){ $('adminMessage').textContent = 'No fue posible leer los resultados.'; }
}

function renderAdmin(){
  const total = adminVocational.length, traits = adminPersonality.length;
  const counts = {}, topCounts = {};
  adminVocational.forEach(r => { (r.scores || []).forEach(s => counts[s.area] = (counts[s.area] || 0) + s.score); const top = r.topArea || r.scores?.slice().sort((a, b) => b.score - a.score)[0]?.area; if(top) topCounts[top] = (topCounts[top] || 0) + 1; });
  const popular = Object.entries(topCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
  
  $('totalStudents').textContent = total;
  $('totalPersonality').textContent = traits;
  $('mostPopular').textContent = popular.length > 19 ? popular.slice(0, 17) + '…' : popular;
  const latest = adminVocational.map(x => x.completedAtClient).filter(Boolean).sort().at(-1);
  $('lastUpdate').textContent = latest ? new Date(latest).toLocaleDateString('es-EC') : '—';

  if(adminChart) adminChart.destroy();
  adminChart = new Chart($('adminChart'), { type: 'bar', data: { labels: AREAS.map(a => a.name), datasets: [{ label: 'Puntaje acumulado', data: AREAS.map(a => counts[a.name] || 0), backgroundColor: ['#a855f7','#0ea5e9','#f59e0b','#14b8a6','#22c55e'], borderRadius: 7 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } } });
  
  if(adminDoughnut) adminDoughnut.destroy();
  adminDoughnut = new Chart($('adminDoughnut'), { type: 'doughnut', data: { labels: ['Con test vocacional', 'Con test personal'], datasets: [{ data: [total, traits], backgroundColor: ['#159947','#0ea5e9'], borderWidth: 0 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } } });

  renderAdminTable();
}

function renderAdminTable(){
  const term = ($('searchStudent').value || '').toLowerCase();
  $('resultsTable').replaceChildren();
  
  const rows = adminVocational.filter(r => (r.studentName || '').toLowerCase().includes(term) || (r.email || '').toLowerCase().includes(term));
  
  if(!rows.length){
    const tr = document.createElement('tr'), td = document.createElement('td');
    td.colSpan = 7; td.textContent = 'No existen registros que coincidan con la búsqueda.';
    tr.append(td); $('resultsTable').append(tr); return;
  }
  
  rows.sort((a, b) => (b.completedAtClient || '').localeCompare(a.completedAtClient || ''));
  
  rows.forEach(r => {
    const tr = document.createElement('tr');
    const person = adminPersonality.find(x => x.id === r.id);
    
    // Checkbox
    const tdCheck = document.createElement('td'); tdCheck.style.textAlign = 'center';
    const chk = document.createElement('input'); chk.type = 'checkbox'; chk.value = r.id; chk.checked = selectedStudents.has(r.id);
    chk.addEventListener('change', (e) => { if(e.target.checked) selectedStudents.add(r.id); else selectedStudents.delete(r.id); updateDeleteBtn(); });
    tdCheck.append(chk); tr.append(tdCheck);

    const vals = [ r.studentName || 'Sin nombre', r.email || '—', r.topArea || r.scores?.[0]?.area || '—', (r.topScore ?? r.scores?.[0]?.score ?? '—') + '/16', person ? 'Completado' : 'Pendiente', r.completedAtClient ? new Date(r.completedAtClient).toLocaleDateString('es-EC') : '—' ];
    vals.forEach(v => { const td = document.createElement('td'); td.textContent = String(v); tr.append(td); });
    
    $('resultsTable').append(tr);
  });
  updateDeleteBtn();
}

function updateDeleteBtn() {
  const btn = $('deleteSelectedBtn');
  if(selectedStudents.size > 0) {
    btn.style.display = 'inline-block';
    btn.textContent = `🗑️ Eliminar seleccionados (${selectedStudents.size})`;
  } else {
    btn.style.display = 'none';
  }
  const allChk = $('selectAllCheckbox');
  if(allChk) {
    const totalVisible = $('resultsTable').querySelectorAll('input[type="checkbox"]').length;
    allChk.checked = totalVisible > 0 && selectedStudents.size === totalVisible;
  }
}

$('selectAllCheckbox')?.addEventListener('change', (e) => {
  const isChecked = e.target.checked;
  const checkboxes = $('resultsTable').querySelectorAll('input[type="checkbox"]');
  checkboxes.forEach(chk => {
    chk.checked = isChecked;
    if(isChecked) selectedStudents.add(chk.value);
    else selectedStudents.delete(chk.value);
  });
  updateDeleteBtn();
});

$('deleteSelectedBtn')?.addEventListener('click', async () => {
  if(selectedStudents.size === 0) return;
  if(!confirm(`¿Estás seguro de que deseas eliminar permanentemente los ${selectedStudents.size} registros seleccionados?`)) return;
  
  try {
    const batch = writeBatch(db);
    selectedStudents.forEach(id => {
      batch.delete(doc(db, 'vocationalResults', id));
      batch.delete(doc(db, 'personalityResults', id));
    });
    await batch.commit();
    toast('Registros eliminados correctamente.');
    selectedStudents.clear();
    await loadAdminData();
  } catch(e) {
    console.error(e);
    toast('Error al eliminar. Revisa los permisos en Firestore.');
  }
});

// EXPORTAR EXCEL
$('exportExcel').addEventListener('click', () => {
  if(!window.XLSX){ toast('No se pudo cargar la librería Excel.'); return; }
  const rows = adminVocational.map(r => { const p = adminPersonality.find(x => x.id === r.id); const row = { Estudiante: r.studentName || '', Correo: r.email || '', Area_principal: r.topArea || '', Puntaje_principal: r.topScore ?? '', Test_personal: p ? 'Completado' : 'Pendiente', Fecha: r.completedAtClient || '' }; (r.scores || []).forEach(s => row[s.area] = s.score); return row; });
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Resultados');
  XLSX.writeFile(wb, 'UEPROMA_Resultados_Vocacionales.xlsx');
});

// INFORME PDF TIPO CANVA (CAPTURA DE PANTALLA)
$('exportAdminPdf').addEventListener('click', async () => {
  toast('Generando PDF, por favor espera...');
  
  const portadaElement = document.querySelector('.admin-hero');
  const statsElement = document.querySelector('.stats-grid');
  
  // Crear un contenedor temporal para la portada tipo Canva
  const tempContainer = document.createElement('div');
  tempContainer.style.background = '#f1f6fc';
  tempContainer.style.padding = '20px';
  tempContainer.style.width = '1000px'; // Ancho fijo para que no se deforme
  
  // Clonamos el hero y las estadísticas para capturarlos
  tempContainer.appendChild(portadaElement.cloneNode(true));
  tempContainer.appendChild(statsElement.cloneNode(true));

  try {
    // 1. CAPTURAR LA PORTADA (DISEÑO CANVA)
    const canvasPortada = await html2canvas(tempContainer, { scale: 2, useCORS: true, backgroundColor: '#f1f6fc' });
    const imgDataPortada = canvasPortada.toDataURL('image/jpeg', 0.95);

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

    // Agregar la portada al PDF (ajustando al ancho de la hoja A4 horizontal = 297mm)
    pdf.addImage(imgDataPortada, 'JPEG', 0, 10, 297, (canvasPortada.height * 297) / canvasPortada.width);

    // 2. CAPTURAR LOS GRÁFICOS (CHART.JS)
    const adminChartImg = document.getElementById('adminChart').toDataURL('image/png', 1.0);
    const adminDoughnutImg = document.getElementById('adminDoughnut').toDataURL('image/png', 1.0);

    // 3. CREAR LA SEGUNDA HOJA CON DISEÑO
    pdf.addPage();
    
    // Encabezado de la segunda hoja
    pdf.setFillColor(8, 47, 73);
    pdf.rect(0, 0, 297, 20, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(14);
    pdf.text('UEPROMA | REPORTE ESTADÍSTICO Y DE ESTUDIANTES', 14, 13);

    // Dibujar recuadros blancos para los gráficos
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(14, 30, 130, 70, 3, 3, 'F'); // Recuadro gráfico 1
    pdf.roundedRect(153, 30, 130, 70, 3, 3, 'F'); // Recuadro gráfico 2

    pdf.setTextColor(23, 43, 69);
    pdf.setFontSize(12);
    pdf.text('Distribución por áreas', 18, 38);
    pdf.text('Participación', 157, 38);

    // Insertar los gráficos
    pdf.addImage(adminChartImg, 'PNG', 16, 42, 126, 55);
    pdf.addImage(adminDoughnutImg, 'PNG', 160, 42, 116, 55);

    // 4. DIBUJAR LA TABLA DE ESTUDIANTES
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(14, 110, 269, 85, 3, 3, 'F'); // Recuadro para la tabla
    
    pdf.setTextColor(23, 43, 69);
    pdf.setFontSize(12);
    pdf.text('Resultados de estudiantes', 18, 118);

    // Cabecera de la tabla
    pdf.setFillColor(241, 245, 249);
    pdf.rect(16, 123, 265, 8, 'F');
    pdf.setTextColor(94, 113, 133);
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.text('ESTUDIANTE', 18, 128.5);
    pdf.text('CORREO', 65, 128.5);
    pdf.text('ÁREA PRINCIPAL', 120, 128.5);
    pdf.text('PUNTAJE', 190, 128.5);
    pdf.text('TEST PERSONAL', 215, 128.5);
    pdf.text('FECHA', 250, 128.5);

    // Llenar la tabla con los datos
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(61, 83, 105);
    let y = 138;
    
    adminVocational.slice(0, 9).forEach(r => { // Mostramos hasta 9 para que quepan en la hoja
      const person = adminPersonality.find(x => x.id === r.id);
      const fecha = r.completedAtClient ? new Date(r.completedAtClient).toLocaleDateString('es-EC') : '—';
      const puntaje = (r.topScore ?? r.scores?.[0]?.score ?? '—') + '/16';
      
      pdf.text(String(r.studentName || 'Sin nombre').substring(0, 35), 18, y);
      pdf.text(String(r.email || '—').substring(0, 38), 65, y);
      pdf.text(String(r.topArea || '—').substring(0, 40), 120, y);
      pdf.text(puntaje, 190, y);
      pdf.text(person ? 'Completado' : 'Pendiente', 215, y);
      pdf.text(fecha, 250, y);
      y += 7;
    });

    if (adminVocational.length > 9) {
      pdf.setFontSize(7);
      pdf.text(`* Mostrando los primeros 9 registros de ${adminVocational.length} en total.`, 18, 188);
    }

    // Pie de página
    pdf.setFontSize(7);
    pdf.setTextColor(150);
    pdf.text('Documento de seguimiento institucional UEPROMA - Proyéctate.', 148.5, 205, { align: 'center' });

    // 5. GUARDAR EL PDF FINAL
    pdf.save('UEPROMA_Dashboard_Institucional.pdf');
    toast('PDF generado con éxito.');
    
  } catch (error) {
    console.error(error);
    toast('Error al generar el PDF.');
  }
});
  
  // Ocultamos temporalmente los botones y el buscador para que no salgan en el PDF
  const btnDelete = $('deleteSelectedBtn');
  const searchBox = $('searchStudent');
  const selectAll = $('selectAllCheckbox');
  const actionsDiv = document.querySelector('.actions');
  const btnsToHide = actionsDiv ? actionsDiv.children : [];
  
  if(btnDelete) btnDelete.style.display = 'none';
  if(searchBox) searchBox.style.visibility = 'hidden';
  if(selectAll) selectAll.style.visibility = 'hidden';
  Array.from(btnsToHide).forEach(b => b.style.visibility = 'hidden');

  const opt = {
    margin:       10,
    filename:     'UEPROMA_Dashboard_Institucional.pdf',
    image:        { type: 'jpeg', quality: 0.98 },
    html2canvas:  { scale: 2, useCORS: true, backgroundColor: '#f1f6fc' },
    jsPDF:        { unit: 'mm', format: 'a4', orientation: 'landscape' }
  };

  toast('Generando PDF, por favor espera...');

  // Generar y guardar
  html2pdf().set(opt).from(element).save().then(() => {
    // Restaurar visibilidad
    if(searchBox) searchBox.style.visibility = 'visible';
    if(selectAll) selectAll.style.visibility = 'visible';
    Array.from(btnsToHide).forEach(b => b.style.visibility = 'visible');
    toast('PDF generado con éxito.');
  });
});

$('year').textContent = new Date().getFullYear();
showView('authView');
