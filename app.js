import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, updateProfile, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, serverTimestamp, collection, getDocs } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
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
const app = initializeApp(firebaseConfig), auth = getAuth(app), db = getFirestore(app);
const $ = id => document.getElementById(id);
const views = ['authView','studentView','quizView','personalityView','resultView','personalityResultView','adminView'];
let currentUser=null, currentRole=null, mode='login';
let answers=Array(80).fill(null), current=0, finalScores=[];
let personalityAnswers=Array(20).fill(null), personalityScores=[];
let adminVocational=[], adminPersonality=[];
let studentChart=null, personalityChart=null, adminChart=null, adminDoughnut=null;

/* ============================================================
   FIPs ampliadas: info + video + enlace externo
   ============================================================ */
const fipInfo = {
  'Informática': {
    icon: '💻',
    desc: 'Tecnología, programación, sistemas, soporte y creación digital.',
    url: 'https://www.itsqmet.edu.ec/',
    video: 'https://www.youtube.com/embed/QzIVM0jOmD8'
  },
  'Contabilidad y Administración': {
    icon: '📒',
    desc: 'Registro contable, administración de recursos y análisis financiero.',
    url: 'https://www.itsqmet.edu.ec/',
    video: 'https://www.youtube.com/embed/QzIVM0jOmD8'
  },
  'Comercialización y Ventas': {
    icon: '🛍️',
    desc: 'Mercados, promoción, emprendimiento y relación con clientes.',
    url: 'https://www.itsqmet.edu.ec/',
    video: 'https://www.youtube.com/embed/QzIVM0jOmD8'
  },
  'Gestión Administrativa y Logística': {
    icon: '📦',
    desc: 'Planificación, cadena de suministro y administración de operaciones.',
    url: 'https://www.itsqmet.edu.ec/',
    video: 'https://www.youtube.com/embed/QzIVM0jOmD8'
  },
  'Gestión Financiera y Contable': {
    icon: '💹',
    desc: 'Finanzas, auditoría, presupuestos y control contable.',
    url: 'https://www.itsqmet.edu.ec/',
    video: 'https://www.youtube.com/embed/QzIVM0jOmD8'
  },
  'Soporte Informático': {
    icon: '🖥️',
    desc: 'Mantenimiento de equipos, redes y asistencia técnica.',
    url: 'https://www.itsqmet.edu.ec/',
    video: 'https://www.youtube.com/embed/QzIVM0jOmD8'
  },
  'Gestión Turística': {
    icon: '🧭',
    desc: 'Turismo, orientación al visitante y experiencias locales.',
    url: 'https://www.turismo.gob.ec/',
    video: 'https://www.youtube.com/embed/Z2m3MZLSDXk'
  },
  'Ventas e Información Turística': {
    icon: '🧭',
    desc: 'Turismo, orientación al visitante, comunicación y experiencias locales.',
    url: 'https://www.turismo.gob.ec/',
    video: 'https://www.youtube.com/embed/P8ra9X8D1-o'
  },
  'Servicios Hoteleros': {
    icon: '🏨',
    desc: 'Atención, hospitalidad, organización de servicios y experiencias.',
    url: 'https://www.turismo.gob.ec/',
    video: 'https://www.youtube.com/embed/aPbmGrvQaHI'
  },
  'Hostelería y Arte Culinario': {
    icon: '🍽️',
    desc: 'Gastronomía, cocina profesional y servicio de hospitalidad.',
    url: 'https://www.turismo.gob.ec/',
    video: 'https://www.youtube.com/embed/aPbmGrvQaHI'
  }
};

/* ============================================================
   Cuestionario de autoconocimiento (5 dimensiones, 20 ítems)
   ============================================================ */
const PERSONALITY = [
  {key:'creativo',name:'Creatividad e iniciativa',desc:'Disfrutas imaginar alternativas, proponer ideas y encontrar maneras originales de expresar lo que piensas.',items:['Me gusta imaginar distintas maneras de hacer una actividad.','Disfruto crear, diseñar o construir algo propio.','Cuando surge un reto, propongo ideas diferentes.','Me interesa expresar mis ideas mediante proyectos.']},
  {key:'analitico',name:'Pensamiento analítico',desc:'Te interesa observar, comparar información, investigar y comprender cómo funcionan las cosas.',items:['Me gusta investigar antes de llegar a una conclusión.','Disfruto resolver problemas paso a paso.','Me fijo en los detalles y busco explicaciones.','Me interesa trabajar con datos, patrones o experimentos.']},
  {key:'social',name:'Colaboración y comunicación',desc:'Valoras el diálogo, el trabajo en equipo y la posibilidad de aprender junto a otras personas.',items:['Me siento cómodo/a compartiendo ideas con otras personas.','Me gusta escuchar y comprender distintos puntos de vista.','Disfruto colaborar para alcanzar una meta común.','Me interesa participar en actividades para mi comunidad.']},
  {key:'organizacion',name:'Organización y liderazgo',desc:'Te agrada planificar, asumir responsabilidades y coordinar tareas para alcanzar objetivos.',items:['Me gusta organizar mis tareas y establecer prioridades.','Suelo tomar la iniciativa cuando un grupo necesita organizarse.','Disfruto planificar actividades y dar seguimiento a sus avances.','Me esfuerzo por cumplir los compromisos que asumo.']},
  {key:'practico',name:'Aprendizaje práctico',desc:'Prefieres aprender haciendo, experimentar y aplicar lo aprendido en situaciones concretas.',items:['Aprendo mejor cuando puedo practicar lo que estudio.','Me gusta reparar, armar o manipular materiales y herramientas.','Disfruto participar en actividades con resultados concretos.','Me motiva aprender habilidades que puedo aplicar en la vida diaria.']}
].flatMap(group => group.items.map(text => ({
  text, trait: group.key, traitName: group.name, traitDesc: group.desc
})));

/* ============================================================
   Navegación y utilidades
   ============================================================ */
function showView(id){
  views.forEach(v => $(v).classList.toggle('hidden', v !== id));
  $('logoutBtn').classList.toggle('hidden', !currentUser);
  $('roleBadge').classList.toggle('hidden', !currentRole);
  if(currentRole) $('roleBadge').textContent = currentRole === 'directivo' ? 'Acceso Directivo' : 'Acceso Estudiante';
  window.scrollTo({top:0, behavior:'smooth'});
}
function toast(msg){const t=$('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2600);}
function authMsg(msg){$('authMessage').textContent=msg;}
function friendlyError(e){
  const m={
    'auth/email-already-in-use':'Este correo ya tiene una cuenta. Inicia sesión.',
    'auth/invalid-email':'El correo no tiene un formato válido.',
    'auth/weak-password':'La contraseña debe tener al menos 6 caracteres.',
    'auth/invalid-credential':'Correo o contraseña incorrectos.',
    'auth/popup-closed-by-user':'Se cerró la ventana de Google.',
    'permission-denied':'No tienes permisos para consultar esta información.'
  };
  return m[e.code] || e.message || 'No se pudo completar la operación.';
}
function setMode(next){
  mode = next;
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  $('nameField').classList.toggle('hidden', mode !== 'register');
  $('accessRole').disabled = mode === 'register';
  if(mode === 'register') $('accessRole').value = 'estudiante';
  $('authTitle').textContent = mode === 'register' ? 'Crea tu cuenta' : 'Bienvenido/a';
  $('authSubtitle').textContent = mode === 'register' ? 'Regístrate para iniciar tu proceso de orientación.' : 'Ingresa para comenzar tu experiencia vocacional.';
  $('authSubmit').textContent = mode === 'register' ? 'Crear mi cuenta →' : 'Ingresar →';
  authMsg('');
}
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

/* ============================================================
   Persistencia de progreso (localStorage + Firestore)
   ============================================================ */
const PROGRESS_KEY = uid => `ueproma_progress_${uid}`;

function saveLocalProgress(){
  if(!currentUser) return;
  try{
    localStorage.setItem(PROGRESS_KEY(currentUser.uid), JSON.stringify({
      answers, current,
      personalityAnswers, currentPersonality: current,
      updatedAt: new Date().toISOString()
    }));
  }catch(e){ console.warn('No se pudo guardar progreso local', e); }
}

function loadLocalProgress(){
  if(!currentUser) return null;
  try{
    const raw = localStorage.getItem(PROGRESS_KEY(currentUser.uid));
    return raw ? JSON.parse(raw) : null;
  }catch(e){ return null; }
}

async function saveProgressToFirestore(){
  if(!currentUser) return;
  try{
    await setDoc(doc(db, 'progress', currentUser.uid), {
      uid: currentUser.uid,
      answers, current,
      personalityAnswers, currentPersonality: current,
      updatedAt: serverTimestamp()
    }, { merge: true });
  }catch(e){ console.warn('No se pudo guardar progreso remoto', e); }
}

function clearLocalProgress(){
  if(!currentUser) return;
  try{ localStorage.removeItem(PROGRESS_KEY(currentUser.uid)); }catch(e){}
}

function hasResumeableQuiz(){
  const saved = loadLocalProgress();
  if(!saved || !Array.isArray(saved.answers)) return false;
  return saved.answers.some(a => a === null) && saved.answers.some(a => a !== null);
}

function showResumeBanner(){
  const banner = $('resumeBanner');
  if(!banner) return;
  banner.classList.toggle('hidden', !hasResumeableQuiz());
}

/* ============================================================
   Autenticación
   ============================================================ */
async function resolveRole(user){
  const snap = await getDoc(doc(db, 'users', user.uid));
  return snap.exists() ? snap.data().role : 'estudiante';
}

async function enter(user, requestedRole = null){
  currentUser = user;
  currentRole = await resolveRole(user);
  if(requestedRole && requestedRole !== currentRole){
    throw new Error(requestedRole === 'directivo'
      ? 'Esta cuenta no tiene autorización Directivo. Solicita la habilitación al administrador institucional.'
      : 'Esta cuenta está registrada con otro tipo de acceso.');
  }
  $('studentName').textContent = (user.displayName || user.email?.split('@')[0] || 'estudiante').split(' ')[0];
  if(currentRole === 'directivo'){
    showView('adminView');
    await loadAdminData();
  }else{
    showView('studentView');
    showResumeBanner();
  }
}

$('authForm').addEventListener('submit', async e => {
  e.preventDefault();
  authMsg('');
  const email = $('email').value.trim(), password = $('password').value, requested = $('accessRole').value;
  try{
    if(mode === 'register'){
      if(requested !== 'estudiante') throw new Error('El registro público solo permite crear cuentas de estudiante.');
      const name = $('fullName').value.trim();
      if(name.length < 4) throw new Error('Escribe tus nombres y apellidos.');
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      await setDoc(doc(db, 'users', cred.user.uid), {
        uid: cred.user.uid, displayName: name, email,
        role: 'estudiante', createdAt: serverTimestamp()
      });
      await enter(cred.user, 'estudiante');
    }else{
      const cred = await signInWithEmailAndPassword(auth, email, password);
      await enter(cred.user, requested);
    }
  }catch(err){
    authMsg(friendlyError(err));
    if(auth.currentUser && currentRole === null) await signOut(auth).catch(() => {});
  }
});

$('googleBtn').addEventListener('click', async () => {
  try{
    const p = new GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    const r = await signInWithPopup(auth, p);
    const snap = await getDoc(doc(db, 'users', r.user.uid));
    if(!snap.exists()){
      await setDoc(doc(db, 'users', r.user.uid), {
        uid: r.user.uid,
        displayName: r.user.displayName || '',
        email: r.user.email || '',
        role: 'estudiante',
        createdAt: serverTimestamp()
      });
    }
    await enter(r.user, $('accessRole').value);
  }catch(e){ authMsg(friendlyError(e)); }
});

onAuthStateChanged(auth, async user => {
  if(!user){ currentUser = null; currentRole = null; showView('authView'); return; }
  try{ await enter(user); }
  catch(e){ authMsg(friendlyError(e)); await signOut(auth); }
});

$('logoutBtn').addEventListener('click', () => signOut(auth));

/* ============================================================
   Test vocacional (80 ítems)
   ============================================================ */
$('startQuiz').addEventListener('click', () => {
  const saved = loadLocalProgress();
  if(saved && Array.isArray(saved.answers) && saved.answers.some(a => a !== null) && saved.answers.some(a => a === null)){
    if(!confirm('Tienes un test vocacional en progreso. ¿Deseas continuar donde quedaste?\n(Aceptar = continuar, Cancelar = reiniciar)')) {
      answers = Array(80).fill(null); current = 0;
    } else {
      answers = saved.answers; current = Math.min(saved.current || 0, 79);
    }
  }else{
    answers = Array(80).fill(null); current = 0;
  }
  renderQuestion();
  showView('quizView');
});

$('backStudent').addEventListener('click', () => { saveLocalProgress(); showView('studentView'); showResumeBanner(); });

$('resumeQuizBtn')?.addEventListener('click', () => {
  const saved = loadLocalProgress();
  if(!saved) return;
  answers = saved.answers;
  current = Math.min(saved.current || 0, 79);
  renderQuestion();
  showView('quizView');
});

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

document.querySelectorAll('.answer').forEach(b => b.addEventListener('click', () => {
  answers[current] = b.dataset.answer === 'yes';
  renderQuestion();
  saveLocalProgress();
  saveProgressToFirestore();
}));

$('prevQuestion').addEventListener('click', () => {
  if(current > 0){ current--; renderQuestion(); saveLocalProgress(); }
});

$('nextQuestion').addEventListener('click', () => {
  if(answers[current] === null) return;
  if(current < 79){ current++; renderQuestion(); saveLocalProgress(); }
  else finishVocational();
});

async function finishVocational(){
  finalScores = AREAS.map(a => ({
    ...a,
    score: a.questions.filter(q => answers[q - 1] === true).length
  })).sort((a, b) => b.score - a.score);
  renderVocationalResult();
  showView('resultView');
  clearLocalProgress();
  await saveVocational();
}

function renderVocationalResult(){
  const [first, second] = finalScores;
  $('topIcon').textContent = first.icon;
  $('topArea').textContent = first.name;
  $('topDescription').textContent = first.desc;
  $('topScore').textContent = first.score + ' / 16';
  $('secondArea').textContent = second.name;
  $('secondDescription').textContent = second.desc;
  $('secondScore').textContent = second.score + ' / 16';

  // ---- FIPs con video + "Explorar más" ----
  const fipCards = $('fipCards');
  fipCards.replaceChildren();
  const fips = [...new Set([...first.fips, ...second.fips])];
  fips.forEach(name => {
    const info = fipInfo[name];
    if(!info) return;
    const el = document.createElement('article');
    el.className = 'fip-card';
    el.innerHTML = `
      <div class="fip-icon">${info.icon}</div>
      <h3></h3>
      <p></p>
      <div class="fip-video">
        <iframe src="${info.video}" title="${name}" frameborder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen loading="lazy"></iframe>
      </div>
      <div class="fip-actions">
        <a class="btn-secondary" href="${info.url}" target="_blank" rel="noopener">Explorar más ↗</a>
      </div>
      <span class="pill">OPCIÓN PARA EXPLORAR</span>
    `;
    el.querySelector('h3').textContent = name;
    el.querySelector('p').textContent = info.desc;
    fipCards.append(el);
  });

  // ---- Gráfico ----
  if(studentChart) studentChart.destroy();
  studentChart = new Chart($('studentChart'), {
    type: 'bar',
    data: {
      labels: finalScores.map(x => x.name),
      datasets: [{
        label: 'Intereses / 16',
        data: finalScores.map(x => x.score),
        backgroundColor: ['#159947','#0ea5e9','#f59e0b','#14b8a6','#a855f7'],
        borderRadius: 8
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      scales: { x: { beginAtZero: true, max: 16, ticks: { stepSize: 4 } } },
      plugins: { legend: { display: false } }
    }
  });
}

async function saveVocational(){
  const result = {
    uid: currentUser.uid,
    studentName: currentUser.displayName || '',
    email: currentUser.email || '',
    answers: answers.map((v, i) => ({ question: i + 1, interested: v })),
    scores: finalScores.map(a => ({ area: a.name, score: a.score })),
    topArea: finalScores[0].name,
    topScore: finalScores[0].score,
    completedAt: serverTimestamp(),
    completedAtClient: new Date().toISOString()
  };
  try{
    await setDoc(doc(db, 'vocationalResults', currentUser.uid), result);
    toast('Resultado guardado correctamente.');
  }catch(e){
    console.error(e);
    toast('No se pudo guardar en Firestore. Revisa las reglas de seguridad.');
  }
}

$('restartQuiz').addEventListener('click', () => {
  answers = Array(80).fill(null);
  current = 0;
  clearLocalProgress();
  renderQuestion();
  showView('quizView');
});

/* ============================================================
   Test de autoconocimiento (20 ítems)
   ============================================================ */
$('startPersonality').addEventListener('click', () => {
  personalityAnswers = Array(20).fill(null);
  current = 0;
  renderPersonality();
  showView('personalityView');
});
$('backPersonality').addEventListener('click', () => { saveLocalProgress(); showView('studentView'); });

function renderPersonality(){
  const q = PERSONALITY[current];
  $('personalityCounter').textContent = String(current + 1).padStart(2, '0') + ' / 20';
  $('personalityQuestion').textContent = q.text;
  $('personalityProgress').style.width = (current / 20 * 100) + '%';
  $('personalityPercent').textContent = Math.round(personalityAnswers.filter(x => x !== null).length / 20 * 100) + '% completado';
  $('likertOptions').replaceChildren();
  [['1','No me representa'],['2','Poco'],['3','A veces'],['4','Bastante'],['5','Me representa']].forEach(([v, label]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = Number(personalityAnswers[current]) === Number(v) ? 'selected' : '';
    b.innerHTML = `<b>${v}</b><small>${label}</small>`;
    b.addEventListener('click', () => {
      personalityAnswers[current] = Number(v);
      renderPersonality();
      saveLocalProgress();
    });
    $('likertOptions').append(b);
  });
  $('prevPersonality').disabled = current === 0;
  $('nextPersonality').disabled = personalityAnswers[current] === null;
  $('nextPersonality').textContent = current === 19 ? 'Ver mi perfil →' : 'Siguiente →';
}

$('prevPersonality').addEventListener('click', () => {
  if(current > 0){ current--; renderPersonality(); saveLocalProgress(); }
});
$('nextPersonality').addEventListener('click', () => {
  if(personalityAnswers[current] === null) return;
  if(current < 19){ current++; renderPersonality(); saveLocalProgress(); }
  else finishPersonality();
});

async function finishPersonality(){
  const groups = ['creativo','analitico','social','organizacion','practico'];
  personalityScores = groups.map(key => {
    const qs = PERSONALITY.map((q, i) => ({ q, i })).filter(x => x.q.trait === key);
    return {
      key,
      name: qs[0].q.traitName,
      description: qs[0].q.traitDesc,
      score: qs.reduce((s, x) => s + personalityAnswers[x.i], 0),
      max: 20
    };
  }).sort((a, b) => b.score - a.score);

  $('personalityTop').textContent = 'Tendencia destacada: ' + personalityScores[0].name;
  $('personalityDescription').textContent = personalityScores[0].description +
    ' Las demás dimensiones también forman parte de tu manera de aprender y participar; no existe un perfil mejor que otro.';

  if(personalityChart) personalityChart.destroy();
  personalityChart = new Chart($('personalityChart'), {
    type: 'radar',
    data: {
      labels: personalityScores.map(x => x.name),
      datasets: [{
        label: 'Preferencias (máximo 20)',
        data: personalityScores.map(x => x.score),
        backgroundColor: 'rgba(21,153,71,.18)',
        borderColor: '#159947',
        pointBackgroundColor: '#159947'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { r: { min: 0, max: 20, ticks: { stepSize: 5 } } },
      plugins: { legend: { display: false } }
    }
  });

  showView('personalityResultView');
  try{
    await setDoc(doc(db, 'personalityResults', currentUser.uid), {
      uid: currentUser.uid,
      studentName: currentUser.displayName || '',
      email: currentUser.email || '',
      answers: personalityAnswers,
      traits: personalityScores.map(({ key, name, score, max }) => ({ key, name, score, max })),
      topTrait: personalityScores[0].name,
      completedAt: serverTimestamp(),
      completedAtClient: new Date().toISOString()
    });
    toast('Tu reflexión personal fue guardada.');
  }catch(e){
    console.error(e);
    toast('No se pudo sincronizar el test personal.');
  }
}

$('backFromPersonalityResult').addEventListener('click', () => showView('studentView'));

/* ============================================================
   PDFs del estudiante
   ============================================================ */
function pdfHeader(pdf, title){
  pdf.setFillColor(8, 47, 73);
  pdf.rect(0, 0, 210, 37, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(17);
  pdf.text('UEPROMA | PROYÉCTATE', 14, 16);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(10);
  pdf.text(title, 14, 26);
  pdf.setTextColor(25, 48, 61);
}

$('downloadStudentPdf').addEventListener('click', () => {
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF();
  const name = currentUser.displayName || 'Estudiante';
  const date = new Date().toLocaleDateString('es-EC');
  pdfHeader(pdf, 'INFORME PERSONAL DE INTERESES VOCACIONALES');
  pdf.setFontSize(11);
  pdf.text('Estudiante: ' + name, 14, 50);
  pdf.text('Correo: ' + (currentUser.email || ''), 14, 58);
  pdf.text('Fecha: ' + date, 14, 66);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Resultados por área', 14, 82);
  let y = 92;
  pdf.setFont('helvetica', 'normal');
  finalScores.forEach(a => {
    pdf.text(a.name, 14, y);
    pdf.text(a.score + '/16', 190, y, { align: 'right' });
    pdf.setDrawColor(220, 230, 238);
    pdf.line(14, y + 2, 192, y + 2);
    y += 10;
  });
  y += 8;
  pdf.setFont('helvetica', 'bold');
  pdf.text('Orientación', 14, y);
  y += 8;
  pdf.setFont('helvetica', 'normal');
  const text = `Tu área de mayor interés es ${finalScores[0].name}. La segunda es ${finalScores[1].name}. Este resultado refleja tus preferencias actuales y no determina tu futuro académico o profesional.`;
  pdf.text(pdf.splitTextToSize(text, 180), 14, y);
  y += 25;
  pdf.setFont('helvetica', 'bold');
  pdf.text('Figuras profesionales para explorar', 14, y);
  y += 8;
  pdf.setFont('helvetica', 'normal');
  [...new Set([...finalScores[0].fips, ...finalScores[1].fips])].forEach(f => {
    pdf.text('• ' + f, 17, y);
    y += 7;
  });
  pdf.setFontSize(8);
  pdf.setTextColor(100);
  pdf.text(pdf.splitTextToSize('Instrumento orientativo de autoconocimiento. No es diagnóstico psicológico ni asignación de cupo. Se recomienda conversar con la familia y el DECE.', 180), 14, 270);
  pdf.addPage();
  pdfHeader(pdf, 'CONSTANCIA DE PARTICIPACIÓN');
  pdf.setFontSize(11);
  pdf.text('Puerto López, ' + date, 14, 55);
  pdf.setFont('helvetica', 'bold');
  pdf.text('A quien corresponda:', 14, 73);
  pdf.setFont('helvetica', 'normal');
  const cert = `Se deja constancia de que ${name}, con cuenta ${currentUser.email || 'no registrada'}, ha completado el cuestionario de identificación de intereses vocacionales de la plataforma UEPROMA – Proyéctate. La actividad forma parte de un proceso educativo de exploración y autoconocimiento.`;
  pdf.text(pdf.splitTextToSize(cert, 180), 14, 86);
  pdf.text(pdf.splitTextToSize('Esta constancia acredita la realización del cuestionario. No representa admisión, asignación de cupo ni compromiso de matrícula en una figura profesional.', 180), 14, 122);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Área principal: ' + finalScores[0].name + ' (' + finalScores[0].score + '/16)', 14, 160);
  pdf.text('Área secundaria: ' + finalScores[1].name + ' (' + finalScores[1].score + '/16)', 14, 170);
  pdf.setDrawColor(110);
  pdf.line(20, 235, 88, 235);
  pdf.line(122, 235, 190, 235);
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.text('Firma del/de la estudiante', 54, 242, { align: 'center' });
  pdf.text('Representante / DECE', 156, 242, { align: 'center' });
  pdf.setFontSize(8);
  pdf.text('Documento generado digitalmente por UEPROMA – Proyéctate.', 14, 278);
  pdf.save('UEPROMA_Informe_y_Constancia.pdf');
});

$('downloadPersonalityPdf').addEventListener('click', () => {
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF();
  pdfHeader(pdf, 'REFLEXIÓN DE AUTOCONOCIMIENTO');
  pdf.setFontSize(12);
  pdf.text('Estudiante: ' + (currentUser.displayName || 'Estudiante'), 14, 52);
  pdf.setFontSize(11);
  pdf.text('Preferencias destacadas', 14, 70);
  let y = 82;
  personalityScores.forEach(x => {
    pdf.setFont('helvetica', 'bold');
    pdf.text(x.name, 14, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(x.score + '/20', 190, y, { align: 'right' });
    y += 7;
    pdf.text(pdf.splitTextToSize(x.description, 178), 14, y);
    y += 15;
  });
  pdf.setFontSize(8);
  pdf.text(pdf.splitTextToSize('Actividad educativa de reflexión personal. No es una prueba psicológica validada, diagnóstico ni etiqueta de personalidad.', 180), 14, 275);
  pdf.save('UEPROMA_Autoconocimiento.pdf');
});

/* ============================================================
   Dashboard Directivo
   ============================================================ */
$('refreshAdmin').addEventListener('click', loadAdminData);
$('searchStudent').addEventListener('input', renderAdminTable);

async function loadAdminData(){
  if(currentRole !== 'directivo') return;
  try{
    $('adminMessage').textContent = 'Actualizando datos...';
    const [v, p] = await Promise.all([
      getDocs(collection(db, 'vocationalResults')),
      getDocs(collection(db, 'personalityResults'))
    ]);
    adminVocational = v.docs.map(d => ({ id: d.id, ...d.data() }));
    adminPersonality = p.docs.map(d => ({ id: d.id, ...d.data() }));
    renderAdmin();
    $('adminMessage').textContent = `Datos cargados: ${adminVocational.length} procesos vocacionales y ${adminPersonality.length} test personales.`;
  }catch(e){
    console.error(e);
    $('adminMessage').textContent = 'No fue posible leer los resultados. Verifica que el usuario tenga rol directivo y las reglas de Firestore estén publicadas.';
  }
}

function renderAdmin(){
  const total = adminVocational.length, traits = adminPersonality.length;
  const counts = {}, topCounts = {};
  adminVocational.forEach(r => {
    (r.scores || []).forEach(s => counts[s.area] = (counts[s.area] || 0) + s.score);
    const top = r.topArea || r.scores?.slice().sort((a, b) => b.score - a.score)[0]?.area;
    if(top) topCounts[top] = (topCounts[top] || 0) + 1;
  });
  const popular = Object.entries(topCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
  $('totalStudents').textContent = total;
  $('totalPersonality').textContent = traits;
  $('mostPopular').textContent = popular.length > 19 ? popular.slice(0, 17) + '…' : popular;
  const latest = adminVocational.map(x => x.completedAtClient).filter(Boolean).sort().at(-1);
  $('lastUpdate').textContent = latest ? new Date(latest).toLocaleDateString('es-EC') : '—';

  const labels = AREAS.map(a => a.name);
  const values = labels.map(n => counts[n] || 0);
  if(adminChart) adminChart.destroy();
  adminChart = new Chart($('adminChart'), {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Puntaje acumulado',
        data: values,
        backgroundColor: ['#a855f7','#0ea5e9','#f59e0b','#14b8a6','#22c55e'],
        borderRadius: 7
      }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
  });

  if(adminDoughnut) adminDoughnut.destroy();
  adminDoughnut = new Chart($('adminDoughnut'), {
    type: 'doughnut',
    data: {
      labels: ['Con test vocacional', 'Con test personal'],
      datasets: [{ data: [total, traits], backgroundColor: ['#159947','#0ea5e9'], borderWidth: 0 }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
  });

  renderAdminTable();
}

function renderAdminTable(){
  const term = ($('searchStudent').value || '').toLowerCase();
  $('resultsTable').replaceChildren();
  const rows = adminVocational.filter(r =>
    (r.studentName || '').toLowerCase().includes(term) || (r.email || '').toLowerCase().includes(term)
  );
  if(!rows.length){
    const tr = document.createElement('tr'), td = document.createElement('td');
    td.colSpan = 6;
    td.textContent = 'No existen registros que coincidan con la búsqueda.';
    tr.append(td);
    $('resultsTable').append(tr);
    return;
  }
  rows.sort((a, b) => (b.completedAtClient || '').localeCompare(a.completedAtClient || ''));
  rows.forEach(r => {
    const tr = document.createElement('tr');
    const person = adminPersonality.find(x => x.id === r.id);
    const vals = [
      r.studentName || 'Sin nombre',
      r.email || '—',
      r.topArea || r.scores?.[0]?.area || '—',
      (r.topScore ?? r.scores?.[0]?.score ?? '—') + '/16',
      person ? 'Completado' : 'Pendiente',
      r.completedAtClient ? new Date(r.completedAtClient).toLocaleDateString('es-EC') : '—'
    ];
    vals.forEach(v => {
      const td = document.createElement('td');
      td.textContent = String(v);
      tr.append(td);
    });
    $('resultsTable').append(tr);
  });
}

$('exportExcel').addEventListener('click', () => {
  if(!window.XLSX){ toast('No se pudo cargar la librería Excel.'); return; }
  const rows = adminVocational.map(r => {
    const p = adminPersonality.find(x => x.id === r.id);
    const row = {
      Estudiante: r.studentName || '',
      Correo: r.email || '',
      Area_principal: r.topArea || '',
      Puntaje_principal: r.topScore ?? '',
      Test_personal: p ? 'Completado' : 'Pendiente',
      Fecha: r.completedAtClient || ''
    };
    (r.scores || []).forEach(s => row[s.area] = s.score);
    return row;
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Resultados');
  const totals = AREAS.map(a => ({
    Area: a.name,
    Participantes: adminVocational.filter(r => (r.scores || []).some(s => s.area === a.name)).length,
    Puntaje_acumulado: adminVocational.reduce((sum, r) => sum + ((r.scores || []).find(s => s.area === a.name)?.score || 0), 0)
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(totals), 'Resumen por áreas');
  XLSX.writeFile(wb, 'UEPROMA_Resultados_Vocacionales.xlsx');
});

$('exportAdminPdf').addEventListener('click', () => {
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ orientation: 'landscape' });
  pdfHeader(pdf, 'REPORTE INSTITUCIONAL DE ORIENTACIÓN VOCACIONAL');
  pdf.setFontSize(11);
  pdf.text('Fecha de emisión: ' + new Date().toLocaleString('es-EC'), 14, 48);
  pdf.text('Total de cuestionarios vocacionales: ' + adminVocational.length, 14, 58);
  pdf.text('Test complementarios completados: ' + adminPersonality.length, 14, 66);
  pdf.setFont('helvetica', 'bold');
  pdf.text('Distribución de puntajes acumulados por área', 14, 82);
  let y = 93;
  pdf.setFont('helvetica', 'normal');
  AREAS.forEach(a => {
    const score = adminVocational.reduce((s, r) => s + ((r.scores || []).find(x => x.area === a.name)?.score || 0), 0);
    pdf.text(a.name, 14, y);
    pdf.text(String(score), 270, y, { align: 'right' });
    y += 8;
  });
  y += 6;
  pdf.setFont('helvetica', 'bold');
  pdf.text('Detalle de estudiantes', 14, y);
  y += 8;
  pdf.setFontSize(8);
  pdf.text('ESTUDIANTE', 14, y);
  pdf.text('CORREO', 75, y);
  pdf.text('ÁREA PRINCIPAL', 155, y);
  pdf.text('PUNTAJE', 245, y);
  pdf.text('FECHA', 270, y);
  y += 6;
  pdf.setFont('helvetica', 'normal');
  adminVocational.slice(0, 23).forEach(r => {
    if(y > 190){ pdf.addPage('landscape'); y = 20; }
    pdf.text(String(r.studentName || '').slice(0, 30), 14, y);
    pdf.text(String(r.email || '').slice(0, 39), 75, y);
    pdf.text(String(r.topArea || '').slice(0, 43), 155, y);
    pdf.text(String(r.topScore ?? ''), 245, y);
    pdf.text(r.completedAtClient ? new Date(r.completedAtClient).toLocaleDateString('es-EC') : '—', 270, y);
    y += 7;
  });
  pdf.setFontSize(8);
  pdf.text('Documento de seguimiento institucional. Los resultados son orientativos y no constituyen diagnóstico ni asignación de cupos.', 14, 200);
  pdf.save('UEPROMA_Reporte_Institucional.pdf');
});

/* ============================================================
   Init
   ============================================================ */
$('year').textContent = new Date().getFullYear();
showView('authView');