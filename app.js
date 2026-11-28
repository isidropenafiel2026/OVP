import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, updateProfile, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, serverTimestamp, collection, getDocs, deleteDoc } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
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

const PERSONALITY = [
  {key:'creativo',name:'Creatividad e iniciativa',desc:'Disfrutas imaginar alternativas, proponer ideas y encontrar maneras originales de expresar lo que piensas.',items:['Me gusta imaginar distintas maneras de hacer una actividad.','Disfruto crear, diseñar o construir algo propio.','Cuando surge un reto, propongo ideas diferentes.','Me interesa expresar mis ideas mediante proyectos.']},
  {key:'analitico',name:'Pensamiento analítico',desc:'Te interesa observar, comparar información, investigar y comprender cómo funcionan las cosas.',items:['Me gusta investigar antes de llegar a una conclusión.','Disfruto resolver problemas paso a paso.','Me fijo en los detalles y busco explicaciones.','Me interesa trabajar con datos, patrones o experimentos.']},
  {key:'social',name:'Colaboración y comunicación',desc:'Valoras el diálogo, el trabajo en equipo y la posibilidad de aprender junto a otras personas.',items:['Me siento cómodo/a compartiendo ideas con otras personas.','Me gusta escuchar y comprender distintos puntos de vista.','Disfruto colaborar para alcanzar una meta común.','Me interesa participar en actividades para mi comunidad.']},
  {key:'organizacion',name:'Organización y liderazgo',desc:'Te agrada planificar, asumir responsabilidades y coordinar tareas para alcanzar objetivos.',items:['Me gusta organizar mis tareas y establecer prioridades.','Suelo tomar la iniciativa cuando un grupo necesita organizarse.','Disfruto planificar actividades y dar seguimiento a sus avances.','Me esfuerzo por cumplir los compromisos que asumo.']},
  {key:'practico',name:'Aprendizaje práctico',desc:'Prefieres aprender haciendo, experimentar y aplicar lo aprendido en situaciones concretas.',items:['Aprendo mejor cuando puedo practicar lo que estudio.','Me gusta reparar, armar o manipular materiales y herramientas.','Disfruto participar en actividades con resultados concretos.','Me motiva aprender habilidades que puedo aplicar en la vida diaria.']}
].flatMap(group => group.items.map(text => ({
  text, trait: group.key, traitName: group.name, traitDesc: group.desc
})));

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

$('backStudent').addEventListener('click', () => { saveLocalProgress(); showView
