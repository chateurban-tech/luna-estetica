let patients = [];
let patientsDataVersion = 0;
let promotions = [];
let promotionRequestId = null;
let patientsLoaded = false;
let patientsLoadingPromise = null;

function goLanding(){
 hideAll();
 document.getElementById('landing').classList.remove('hidden');let patients = [];
let patientsDataVersion = 0;
let promotions = [];
let promotionRequestId = null;
let patientsLoaded = false;
let patientsLoadingPromise = null;

function goLanding(){
 hideAll();
 document.getElementById('landing').classList.remove('hidden');
 window.scrollTo({top:0,left:0,behavior:'auto'});
}
function hideAll(){['landing','patient','admin'].forEach(id=>document.getElementById(id).classList.add('hidden'))}
const APP_CONFIG = Object.freeze({
  // El frontend se comunica únicamente con el proxy de Cloudflare.
  API_URL: 'https://luna-estetica-api.chateurban.workers.dev',
  API_TIMEOUT_MS: 15000
});

async function enviarApi(accion, datos = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    APP_CONFIG.API_TIMEOUT_MS
  );

  try {
    const respuesta = await fetch(APP_CONFIG.API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        accion,
        ...datos
      }),
      signal: controller.signal
    });

    let resultado = null;

    try {
      resultado = await respuesta.json();
    } catch {
      throw new Error(
        'El servidor respondió con un formato inválido.'
      );
    }

    if (!respuesta.ok || !resultado?.ok) {
      throw new Error(
        resultado?.mensaje ||
        'La operación no pudo completarse.'
      );
    }

    return resultado;

  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(
        'La comunicación con el servidor excedió el tiempo de espera.'
      );
    }

    throw error;

  } finally {
    clearTimeout(timeoutId);
  }
}

function componentesFechaLima(fecha = new Date()) {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', hourCycle: 'h23'
  }).formatToParts(fecha);
  return Object.fromEntries(partes.map(parte => [parte.type, parte.value]));
}

function hoyEnLima() {
  const partes = componentesFechaLima();
  return new Date(Number(partes.year), Number(partes.month) - 1, Number(partes.day));
}

function fechaCalendarioValida(anio, mes, dia) {
  const fecha = new Date(anio, mes - 1, dia);
  return fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
}

function normalizarFechaApi(valor) {
  if (!valor) return '';

  const texto = String(valor);

  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return texto;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(texto)) {
    return texto.slice(0, 10);
  }
  const fecha = new Date(texto);
  if (Number.isNaN(fecha.getTime())) return '';
  const partes = componentesFechaLima(fecha);
  return `${partes.year}-${partes.month}-${partes.day}`;
}


function calcularEdadDesdeIso(fechaIso) {
  if (!fechaIso) return '';

  const partes = fechaIso.split('-').map(Number);

  if (partes.length !== 3 || partes.some(Number.isNaN)) {
    return '';
  }

  const [anio, mes, dia] = partes;
  if (!fechaCalendarioValida(anio, mes, dia)) return '';
  const hoy = hoyEnLima();

  let edad = hoy.getFullYear() - anio;

  const cumplio =
    (hoy.getMonth() + 1 > mes) ||
    (
      hoy.getMonth() + 1 === mes &&
      hoy.getDate() >= dia
    );

  if (!cumplio) edad--;

  return edad >= 0 ? `${edad} años` : '';
}


function formatearCelularUI(valor) {
  const celular = String(valor || '').replace(/\D/g, '');

  if (celular.length !== 9) {
    return String(valor || '');
  }

  return `${celular.slice(0, 3)} ${celular.slice(3, 6)} ${celular.slice(6)}`;
}


function mapearPacienteApi(item) {
  const fechaNacimiento =
    normalizarFechaApi(item.fechaNacimiento);
  const atenciones = ordenarAtenciones(item.atenciones);

  return {
    idPaciente:
      String(item.idPaciente || '').trim(),

    revisionEdicion:
      String(item.revisionEdicion || ''),

    datosEditables: {
      nombre: String(item.nombre || '').trim(),
      apellido: String(item.apellido || '').trim(),
      dni: String(item.dni || '').trim(),
      celular: String(item.celular || '').trim(),
      distrito: String(item.distrito || '').trim(),
      ocupacion: String(item.ocupacion || '').trim(),
      sede: String(item.sede || '').trim(),
      comoNosConocio: String(item.comoNosConocio || '').trim(),
      alergiasEnfermedades: String(item.alergiasEnfermedades || '').trim()
    },

    name:
      `${item.nombre || ''} ${item.apellido || ''}`.trim(),

    firstName:
      String(item.nombre || '').trim(),

    lastName:
      String(item.apellido || '').trim(),

    dni:
      String(item.dni || '').trim(),

    cell:
      formatearCelularUI(item.celular),

    age:
      calcularEdadDesdeIso(fechaNacimiento),

    last:
      atenciones.length ? (atenciones[0].date ? formatDisplayDateShort(atenciones[0].date) : 'Atención registrada') : 'Sin atenciones',

    birthDate:
      fechaNacimiento,

    district:
      String(item.distrito || '').trim() || 'No indicado',

    occupation:
      String(item.ocupacion || '').trim() || 'No indicado',

    branch:
      String(item.sede || '').trim() || 'No indicada',

    referral:
      String(item.comoNosConocio || '').trim() || 'No indicado',

    allergy:
      String(item.alergiasEnfermedades || '').trim() ||
      'Sin información registrada.',

    previousFaceProcedure:
      String(item.intervencionPrevia || '').trim() || 'No indicado',

    previousFaceProcedureDetails:
      String(item.detalleIntervencion || '').trim(),

    firstFacialCleaning:
      String(item.primeraLimpiezaFacial || '').trim() || 'No indicado',

    consentAccepted:
      item.consentimientoAceptado === true,

    consentVersion:
      String(item.versionConsentimiento || '').trim(),

    fechaRegistro:
      item.fechaRegistro || null,

    estado:
      String(item.estado || '').trim(),

    hasAttention:
      atenciones.length > 0,

    appointments:
      atenciones
  };
}


async function cargarPacientesDesdeApi({ force = false } = {}) {
  if (patientsLoaded && !force) {
    return patients;
  }

  if (patientsLoadingPromise && !force) {
    return patientsLoadingPromise;
  }

  patientsLoadingPromise = (async () => {
    const version = patientsDataVersion;
    const resultado = await enviarApi('listarPacientes');
    if (version !== patientsDataVersion) return patients;

    const registros = Array.isArray(resultado?.pacientes)
      ? resultado.pacientes
      : [];

    patients = registros
      .filter(item =>
        String(item.estado || '').trim().toLowerCase() !== 'inactivo'
      )
      .map(mapearPacienteApi)
      .sort((a, b) => {
        const fa = new Date(a.fechaRegistro || 0).getTime();
        const fb = new Date(b.fechaRegistro || 0).getTime();
        return fb - fa;
      });

    patientsLoaded = true;
    refreshPatientLists();

    return patients;
  })();

  try {
    return await patientsLoadingPromise;
  } finally {
    patientsLoadingPromise = null;
  }
}

let selectedPatientBranch = '';

function showPatient(branch=''){
 selectedPatientBranch = branch || '';

 resetPatientForm();
 hideAll();
 document.getElementById('patient').classList.remove('hidden');
 if(branchesLoaded) renderPatientBranches();
 else retryPatientBranches();
 window.scrollTo({top:0,left:0,behavior:'auto'});
}

function resetPatientForm(){
  pStep = 1;
  const saveError = document.getElementById('patientSaveError');
  saveError.textContent = '';
  saveError.classList.add('hidden');

  ['patientName','patientLastName','dni','cel','patientOccupation','patientAllergy'].forEach(id=>{
    const el=document.getElementById(id);
    if(el) el.value='';
  });

  ['patientDistrict','birthDay','birthMonth','birthYear'].forEach(id=>{
    const el=document.getElementById(id);
    if(el) el.value='';
  });

  document.getElementById('ageField').value='';
  document.getElementById('consent').checked=false;

  const otherDistrictWrap=document.getElementById('otherDistrictWrap');
  const otherDistrict=document.getElementById('otherDistrict');
  if(otherDistrictWrap) otherDistrictWrap.classList.add('hidden');
  if(otherDistrict) otherDistrict.value='';

  [...document.querySelectorAll('#referralChips .chip')].forEach(b=>b.classList.remove('active'));

  const prevGroup=document.querySelector('.binary-options[data-group="previousFaceProcedure"]');
  if(prevGroup){
    prevGroup.querySelectorAll('.binary-option').forEach(b=>b.classList.toggle('active', b.dataset.value==='No'));
  }
  const previousWrap=document.getElementById('previousFaceProcedureDetailsWrap');
  const previousInput=document.getElementById('previousFaceProcedureDetails');
  if(previousWrap){
    previousWrap.classList.add('hidden');
    previousWrap.style.display='none';
  }
  if(previousInput) previousInput.value='';

  const firstGroup=document.querySelector('.binary-options[data-group="firstFacialCleaning"]');
  if(firstGroup){
    firstGroup.querySelectorAll('.binary-option').forEach(b=>b.classList.toggle('active', b.dataset.value==='Sí'));
  }
  const other=document.getElementById('otherReferral');
  if(other){
    other.classList.add('hidden');
    const otherInput=other.querySelector('input');
    if(otherInput) otherInput.value='';
  }

  updatePatient();
}
function selectBinaryOption(button){
  const group=button.closest('.binary-options');
  if(!group) return;
  group.querySelectorAll('.binary-option').forEach(b=>b.classList.remove('active'));
  button.classList.add('active');

  const groupName = group.dataset.group;
  if(groupName === 'previousFaceProcedure'){
    const wrap = document.getElementById('previousFaceProcedureDetailsWrap');
    const input = document.getElementById('previousFaceProcedureDetails');
    const isYes = button.dataset.value === 'Sí';

    if(wrap){
      if(isYes){
        wrap.classList.remove('hidden');
        wrap.style.display = '';
      } else {
        wrap.classList.add('hidden');
        wrap.style.display = 'none';
      }
    }
    if(!isYes && input) input.value = '';
    if(isYes) setTimeout(()=>input?.focus(), 0);
  }
}

function getBinaryValue(groupName){
  return document.querySelector(`.binary-options[data-group="${groupName}"] .binary-option.active`)?.dataset.value || '';
}

function toggleOtherDistrict(){
  const select=document.getElementById('patientDistrict');
  const wrap=document.getElementById('otherDistrictWrap');
  const input=document.getElementById('otherDistrict');
  const isOther=select?.value==='Otros';
  if(wrap) wrap.classList.toggle('hidden', !isOther);
  if(!isOther && input) input.value='';
  if(isOther) setTimeout(()=>input?.focus(),0);
}

function toggleTabletMenu(){
  const nav=document.querySelector('.sidebar .nav');
  const btn=document.getElementById('tabletMenuBtn');
  if(!nav || !btn) return;
  const open=nav.classList.toggle('tablet-open');
  btn.classList.toggle('open',open);
  btn.setAttribute('aria-expanded',open ? 'true' : 'false');
}

function closeTabletMenu(){
  const nav=document.querySelector('.sidebar .nav');
  const btn=document.getElementById('tabletMenuBtn');
  if(nav) nav.classList.remove('tablet-open');
  if(btn){
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded','false');
  }
}

function openMobileMore(){
  const menu=document.getElementById('mobileMoreMenu');
  if(!menu) return;
  menu.classList.remove('hidden');
  menu.setAttribute('aria-hidden','false');
  document.body.style.overflow='hidden';
}
function closeMobileMore(){
  const menu=document.getElementById('mobileMoreMenu');
  if(!menu) return;
  menu.classList.add('hidden');
  menu.setAttribute('aria-hidden','true');
  document.body.style.overflow='';
}

let fechaActualMostrada = '';

function actualizarFechaActual() {
  const ahora = new Date();
  const fecha = new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima', weekday: 'long', day: 'numeric', month: 'long'
  }).format(ahora);
  const fechaVisible = fecha.charAt(0).toLocaleUpperCase('es-PE') + fecha.slice(1);
  const hora = Number(componentesFechaLima(ahora).hour);
  const saludo = hora >= 5 && hora < 12 ? 'Buenos días' :
    hora >= 12 && hora < 19 ? 'Buenas tardes' : 'Buenas noches';
  document.getElementById('homeGreeting').textContent = saludo;
  document.getElementById('homeCurrentDate').textContent = fechaVisible;
  document.getElementById('agendaCurrentDate').textContent = fechaVisible;
  const partes = componentesFechaLima(ahora);
  const fechaActual = `${partes.year}-${partes.month}-${partes.day}`;
  if (fechaActualMostrada && fechaActualMostrada !== fechaActual) {
    if (fechaActualMostrada.slice(0, 4) !== partes.year) actualizarAniosNacimiento();
    patients.forEach(p => { p.age = calcularEdadDesdeIso(p.birthDate); });
    refreshPatientLists();
    if (!document.getElementById('profile').classList.contains('hidden')) renderSelectedPatientProfile();
  }
  fechaActualMostrada = fechaActual;
}

function showAdmin(page='home'){
 actualizarFechaActual();
 if(page === 'profile' && !patients.some(p => String(p.dni) === String(selectedPatientDni))) page = 'home';
 closeTabletMenu();
 hideAll();
 document.getElementById('admin').classList.remove('hidden');
 window.scrollTo({top:0,left:0,behavior:'auto'});
 document.querySelectorAll('.admin-page').forEach(e=>e.classList.add('hidden'));
 const id = page==='profile' ? 'profile'
          : page==='appointment' ? 'appointment'
          : page==='agenda' ? 'agenda'
          : page==='settings' ? 'settings'
          : 'adminHome';
 document.getElementById(id).classList.remove('hidden');
 if(page==='profile') renderSelectedPatientProfile();
 if(page==='appointment'){
   const p = patients.find(x => String(x.dni) === String(selectedPatientDni));
   const crumb = document.querySelector('#appointment .admin-top .muted');
   if(p && crumb) crumb.textContent = `${p.name} / Nueva atención`;
   resetAppointmentForm();
   cargarDatosSeccion('appointment');
 }
 if(page==='agenda' || page==='settings') cargarDatosSeccion(page);
 document.querySelectorAll('.nav button').forEach(b=>b.classList.remove('active'));
 const key = page==='profile' ? 'patients'
           : page==='appointment' ? 'appointments'
           : page==='agenda' ? 'agenda'
           : page==='settings' ? 'settings'
           : 'home';
 const active=document.querySelector(`.nav button[data-page="${key}"]`);
 if(active)active.classList.add('active');
 if((page==='agenda'||page==='settings') && window.matchMedia('(max-width:700px)').matches){
   const more=document.querySelector('.nav .mobile-more-btn');
   if(more) more.classList.add('active');
 }
 closeMobileMore();
}
let pStep=1;
let patientRegistrationSaving = false;
function setPatientRegistrationSaving(saving){
  patientRegistrationSaving = saving;
  document.getElementById('patientSaveStatus').classList.toggle('hidden', !saving);
  document.getElementById('patientForm').setAttribute('aria-busy', String(saving));
  ['nextBtn', 'backBtn', 'patientExitBtn'].forEach(id => { document.getElementById(id).disabled = saving; });
  document.getElementById('nextBtn').textContent = saving ? 'Guardando…' : (pStep===2 ? 'Finalizar registro' : 'Continuar');
}
function updatePatient(){
 document.querySelectorAll('.step').forEach(e=>e.classList.toggle('active',+e.dataset.step===pStep));
 document.getElementById('progressLabel').textContent=`PASO ${pStep} DE 3`;
 document.getElementById('progressBar').style.width=(pStep*(100/3))+'%';
 document.getElementById('backBtn').classList.toggle('hidden',pStep===1||pStep===3);
 document.getElementById('nextBtn').textContent=pStep===2?'Finalizar registro':'Continuar';
 document.getElementById('nextBtn').classList.toggle('hidden',pStep===3);
}
async function patientNext(){
  if(patientRegistrationSaving) return;
  if(pStep===1){
    if(!selectedPatientBranch){toast('Selecciona tu sede para continuar.');return}
    const name=document.getElementById('patientName').value.trim();
    const lastName=document.getElementById('patientLastName').value.trim();
    const dni=document.getElementById('dni').value.replace(/\D/g,'');
    const cel=document.getElementById('cel').value.replace(/\D/g,'');
    const birthDay=document.getElementById('birthDay')?.value;
    const birthMonth=document.getElementById('birthMonth')?.value;
    const birthYear=document.getElementById('birthYear')?.value;
    const district=document.getElementById('patientDistrict')?.value;

    if(!name){toast('Ingresa tu nombre.');return}
    if(!lastName){toast('Ingresa tu apellido.');return}
    if(dni.length!==8){toast('Ingresa un DNI válido de 8 dígitos.');return}
    if(cel.length!==9 || !cel.startsWith('9')){toast('Ingresa un celular válido de 9 dígitos que comience con 9.');return}
    if(!birthDay || !birthMonth || !birthYear){toast('Selecciona tu fecha de nacimiento.');return}
    if(!district){toast('Selecciona tu distrito.');return}
    if(district==='Otros' && !document.getElementById('otherDistrict')?.value.trim()){
      toast('Escribe tu distrito.');
      return;
    }

    if(!fechaCalendarioValida(+birthYear, +birthMonth, +birthDay)){toast('Ingresa una fecha de nacimiento válida.');return}
    const birth = new Date(+birthYear, +birthMonth - 1, +birthDay);
    const today = hoyEnLima();
    let age = today.getFullYear() - birth.getFullYear();
    const beforeBirthday = (today.getMonth() < birth.getMonth()) ||
      (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
    if(beforeBirthday) age--;
    if(age < 18){toast('Debes tener 18 años o más para registrarte.');return}
  }

  if(pStep===2){
    if(!document.getElementById('consent').checked){
      toast('Debes leer y aceptar el consentimiento para continuar.');
      return;
    }

    const errorBox = document.getElementById('patientSaveError');
    errorBox.classList.add('hidden');
    errorBox.textContent = '';
    setPatientRegistrationSaving(true);
    let registrado;
    try { registrado = await registerPatientFromForm(); }
    finally { setPatientRegistrationSaving(false); }
    if(!registrado) return;
  }

  if(pStep<3){
    pStep++;
    updatePatient();
    if(pStep===3) window.scrollTo({top:0,left:0,behavior:'auto'});
  }
}
function patientPrev(){if(!patientRegistrationSaving && pStep>1){pStep--;document.getElementById('patientSaveError').classList.add('hidden');updatePatient()}}

async function registerPatientFromForm(){
  try{
    if(!selectedPatientBranch){
      throw new Error('Selecciona una sede para continuar.');
    }

    try { await cargarSedesDesdeApi(); }
    catch (error) { throw new Error('No se pudieron comprobar las sedes. Revisa la conexión y vuelve a intentarlo.'); }
    const sedeActiva = branchesCatalog.find(
      s => s.active && s.name === selectedPatientBranch
    );

    if(!sedeActiva){
      throw new Error('La sede seleccionada no está disponible.');
    }

    const nombre = document.getElementById('patientName')?.value.trim() || '';
    const apellido = document.getElementById('patientLastName')?.value.trim() || '';
    const dni = document.getElementById('dni')?.value.replace(/\D/g,'') || '';
    const celular = document.getElementById('cel')?.value.replace(/\D/g,'') || '';
    const dia = Number(document.getElementById('birthDay')?.value);
    const mes = Number(document.getElementById('birthMonth')?.value);
    const anio = Number(document.getElementById('birthYear')?.value);
    const fechaNacimiento = `${anio}-${String(mes).padStart(2,'0')}-${String(dia).padStart(2,'0')}`;

    const distritoSeleccionado = document.getElementById('patientDistrict')?.value || '';
    const distrito = distritoSeleccionado === 'Otros'
      ? document.getElementById('otherDistrict')?.value.trim() || 'Otros'
      : distritoSeleccionado;

    const referralButton = document.querySelector('#referralChips .chip.active');
    let comoNosConocio = referralButton ? referralButton.textContent.trim() : '';
    if(comoNosConocio === 'Otros'){
      comoNosConocio = document.querySelector('#otherReferral input')?.value.trim() || 'Otros';
    }

    const pacienteApi = {
      sede: selectedPatientBranch,
      nombre,
      apellido,
      dni,
      celular,
      fechaNacimiento,
      distrito,
      ocupacion: document.getElementById('patientOccupation')?.value.trim() || '',
      intervencionPrevia: getBinaryValue('previousFaceProcedure'),
      detalleIntervencion: document.getElementById('previousFaceProcedureDetails')?.value.trim() || '',
      primeraLimpiezaFacial: getBinaryValue('firstFacialCleaning'),
      alergiasEnfermedades: document.getElementById('patientAllergy')?.value.trim() || '',
      comoNosConocio,
      consentimientoAceptado: document.getElementById('consent')?.checked === true
    };

    await enviarApi('registrarPaciente', { paciente: pacienteApi });

    // El registro ya fue confirmado; un fallo al refrescar no debe presentarse como fallo al guardar.
    cargarPacientesDesdeApi({ force: true }).catch(error => console.error('No se pudo actualizar la lista de pacientes:', error));

    const successText = document.querySelector('.step[data-step="3"] .success .muted');
    if(successText){
      successText.textContent = `${nombre} ${apellido}, tus datos se guardaron correctamente.`;
    }

    return true;
  }catch(error){
    console.error('Error al registrar paciente:', error);
    const errorBox = document.getElementById('patientSaveError');
    errorBox.textContent = `${error.message || 'No se pudo confirmar el registro.'} Consulta al personal antes de volver a intentarlo.`;
    errorBox.classList.remove('hidden');
    return false;
  }
}

function refreshPatientLists(){
  const recent = document.getElementById('recentPatients');
  if(recent) recent.innerHTML = patients.map(patientHtml).join('');

  const q = document.getElementById('searchInput')?.value.trim();
  if(q) renderSearch();

  renderUpcomingBirthdays();
}

function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.remove('hidden');setTimeout(()=>t.classList.add('hidden'),2500)}

const refs=['TikTok','Instagram','Facebook','Google Maps','Recomendación','Otros'];
const refEl=document.getElementById('referralChips');
refs.forEach(r=>{
  const b=document.createElement('button');
  b.className='chip';
  b.type='button';
  b.textContent=r;
  b.onclick=()=>{
    [...refEl.children].forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    document.getElementById('otherReferral').classList.toggle('hidden',r!=='Otros');
  };
  refEl.appendChild(b);
});

let selectedPatientDni = '';

function patientHtml(p){
  return `<div class="patient-row card">
    <div class="avatar">${esc((p.name||'?')[0])}</div>
    <div><strong>${esc(p.name)}</strong><div class="meta">DNI ${esc(p.dni)} &nbsp;·&nbsp; ${esc(p.cell)} &nbsp;·&nbsp; ${esc(p.age)}</div></div>
    <div><div class="eyebrow">ÚLTIMA ATENCIÓN</div><strong>${esc(p.last)}</strong></div>
    <button class="btn light" type="button" onclick="viewPatient(${esc(JSON.stringify(String(p.dni)))})">Ver ficha</button>
  </div>`;
}

function viewPatient(dni){
  selectedPatientDni = String(dni);
  closeAllPatientsModal();
  renderSelectedPatientProfile();
  showAdmin('profile');
}

function ordenarAtenciones(atenciones) {
  return Array.isArray(atenciones) ? [...atenciones].sort((a, b) => {
    const fechaA = /^\d{4}-\d{2}-\d{2}$/.test(a.date || '') ? a.date : '';
    const fechaB = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : '';
    return fechaB.localeCompare(fechaA);
  }) : [];
}

function formatBirthDate(iso){
  if(!iso) return 'No indicada';
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
  if(!partes) return 'Fecha no válida';
  const [y,m,d] = partes.slice(1).map(Number);
  if(!fechaCalendarioValida(y,m,d)) return 'Fecha no válida';
  const months = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  return `${String(d).padStart(2,'0')} ${months[m-1]} ${y}`;
}

function renderSelectedPatientProfile(){
  const p = patients.find(x => String(x.dni) === String(selectedPatientDni));
  if(!p) return;

  const parts = (p.name || '').trim().split(/\s+/);
  const firstName = p.firstName || parts.shift() || '';
  const lastName = p.lastName || parts.join(' ') || '';
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'P';

  const setText = (id,val) => {
    const el = document.getElementById(id);
    if(el) el.textContent = val;
  };

  setText('profileBreadcrumbName', p.name);
  setText('profileAvatar', initials);
  setText('profileFullName', p.name);
  setText('profileMeta', `DNI ${p.dni} · ${p.cell} · Edad: ${p.age}`);
  setText('profileLastAttention', p.hasAttention ? p.last : 'Sin atenciones');
  setText('profilePatientCode', `PAC-${String(p.dni).slice(-6).padStart(6,'0')}`);
  setText('profileName', firstName);
  setText('profileLastName', lastName);
  setText('profileDni', p.dni);
  setText('profileCell', p.cell);
  setText('profileBirthDate', formatBirthDate(p.birthDate));
  setText('profileAge', p.age);
  setText('profileDistrict', p.district || 'No indicado');
  setText('profileOccupation', p.occupation || 'No indicado');
  setText('profileBranch', p.branch || 'No indicada');
  setText('profileReferral', p.referral || 'No indicado');
  setText('profileAllergy', p.allergy || 'Sin información registrada.');
  setText('profilePreviousProcedure', p.previousFaceProcedure || 'No indicado');
  setText('profileFirstFacialCleaning', p.firstFacialCleaning || 'No indicado');
  setText('profileConsent', p.consentAccepted === true ? 'He leído y acepto' : (p.consentAccepted === false ? 'No aceptado' : 'No indicado'));

  const procedureDetailsItem = document.getElementById('profilePreviousProcedureDetailsItem');
  const hasProcedureDetails = (p.previousFaceProcedure === 'Sí') && String(p.previousFaceProcedureDetails || '').trim();
  if(procedureDetailsItem){
    procedureDetailsItem.classList.toggle('hidden', !hasProcedureDetails);
  }
  setText('profilePreviousProcedureDetails', hasProcedureDetails ? p.previousFaceProcedureDetails : 'No indicado');

  const evolution = document.getElementById('profileEvolution');
  const diagnosisContent = document.getElementById('profileDiagnosisContent');
  const recommendationsContent = document.getElementById('profileRecommendationsContent');
  const historyContent = document.getElementById('profileHistoryContent');

  const appts = Array.isArray(p.appointments) ? p.appointments : [];

  if(appts.length){
    renderPatientAppointments(p, appts, evolution, diagnosisContent, recommendationsContent, historyContent);
  }else{
    if(evolution) evolution.innerHTML = `
      <div class="panel card">
        <h3>Historial de atenciones</h3>
        <div class="empty">Este paciente todavía no tiene atenciones registradas.</div>
      </div>`;
    if(diagnosisContent) diagnosisContent.innerHTML = `<div class="panel card"><h3>Histórico de diagnósticos</h3><div class="empty">Sin diagnósticos registrados.</div></div>`;
    if(recommendationsContent) recommendationsContent.innerHTML = `<div class="panel card"><h3>Recomendaciones</h3><div class="empty">Sin recomendaciones registradas.</div></div>`;
    if(historyContent) historyContent.innerHTML = `<div class="panel card"><h3>Historial de atenciones</h3><div class="empty">Sin atenciones registradas.</div></div>`;
  }
}

function renderPatientAppointments(p, appts, evolution, diagnosisContent, recommendationsContent, historyContent){
  const dateLabel = iso => formatBirthDate(iso);

  if(evolution){
    evolution.innerHTML = `
      <div class="panel card">
        <h3>Evolución reciente</h3>
        <p class="muted">Diagnósticos registrados por atención</p>
        ${appts.slice(0,4).map(a=>`
          <div class="timeline-item">
            <div class="eyebrow">${esc(dateLabel(a.date)).toUpperCase()}</div>
            ${a.diagnoses?.length
              ? `<div class="chips" style="margin-top:10px">${a.diagnoses.map(d=>`<span class="chip">${esc(d)}</span>`).join('')}</div>`
              : `<div class="muted" style="margin-top:8px">Sin diagnósticos registrados.</div>`}
          </div>`).join('')}
      </div>
      <div class="panel card">
        <h3>Últimas atenciones</h3>
        ${appts.slice(0,4).map(a=>{
          const treatmentNames=(a.treatments||[]).map(t=>t.name).filter(Boolean);
          return `<div class="timeline-item">
            <strong>${esc(treatmentNames.join(', ') || 'Atención')}</strong>
            <div class="muted">${esc(dateLabel(a.date))} · ${esc(a.totalText || 'S/ 0.00')} · ${esc(a.specialist || '')}</div>
          </div>`;
        }).join('')}
      </div>`;
  }

  if(diagnosisContent){
    diagnosisContent.innerHTML = `
      <div class="panel card">
        <h3>Histórico de diagnósticos</h3>
        <p class="muted">Cada diagnóstico permanece asociado a su atención.</p>
        ${appts.map(a=>`
          <div class="timeline-item">
            <strong>${esc(dateLabel(a.date))}</strong>
            ${a.diagnoses?.length
              ? `<div class="chips" style="margin-top:10px">${a.diagnoses.map(d=>`<span class="chip">${esc(d)}</span>`).join('')}</div>`
              : `<div class="muted" style="margin-top:8px">Sin diagnósticos registrados.</div>`}
          </div>`).join('')}
      </div>`;
  }

  if(recommendationsContent){
    recommendationsContent.innerHTML = `
      <div class="panel card">
        <h3>Recomendaciones</h3>
        ${appts.map(a=>`
          <div class="timeline-item">
            <div class="eyebrow">${esc(dateLabel(a.date)).toUpperCase()}</div>
            ${a.recommendation ? `<strong>Recomendación</strong><p>${esc(a.recommendation)}</p>` : ''}
            ${a.routine ? `<strong>Rutina / indicaciones</strong><p>${esc(a.routine)}</p>` : ''}
            ${!a.recommendation && !a.routine ? `<div class="muted">Sin recomendaciones registradas.</div>` : ''}
          </div>`).join('')}
      </div>`;
  }

  if(historyContent){
    historyContent.innerHTML = `
      <div class="panel card">
        <h3>Historial de atenciones</h3>
        <div class="history-row head"><div>FECHA</div><div>TRATAMIENTO</div><div>ESPECIALISTA</div><div>MONTO</div><div>DETALLE</div></div>
        ${appts.map(a=>{
          const treatmentNames=(a.treatments||[]).map(t=>t.name).filter(Boolean).join(', ') || 'Atención';
          return `<div class="history-row">
            <div>${esc(dateLabel(a.date))}</div>
            <div><strong>${esc(treatmentNames)}</strong>${a.estadoAtencion==='pendiente_cobro' ? '<div class="pending-badge">Pendiente de cobro</div>' : ''}</div>
            <div>${esc(a.specialist || '—')}</div>
            <div>${esc(a.totalText || 'S/ 0.00')}</div>
            <button class="btn history-detail-btn" type="button" onclick="showAppointmentDetail(${esc(JSON.stringify(String(a.id)))})">Ver detalle</button>
          </div>`;
        }).join('')}
        <div class="mobile-history">
          ${appts.map(a=>{
            const treatmentNames=(a.treatments||[]).map(t=>t.name).filter(Boolean).join(', ') || 'Atención';
            return `<div class="card" style="padding:18px">
              <div class="eyebrow">${esc(dateLabel(a.date)).toUpperCase()}</div>
              <h3>${esc(treatmentNames)}</h3>${a.estadoAtencion==='pendiente_cobro' ? '<div class="pending-badge">Pendiente de cobro</div>' : ''}
              <div class="muted">${esc(a.specialist || '—')} · Total ${esc(a.totalText || 'S/ 0.00')}</div>
              <button class="btn history-detail-btn" type="button" onclick="showAppointmentDetail(${esc(JSON.stringify(String(a.id)))})">Ver detalle</button>
            </div>`;
          }).join('')}
        </div>
      </div>`;
  }
}

function showAppointmentDetailAnterior(id){
  const p=patients.find(x=>String(x.dni)===String(selectedPatientDni));
  let a=p?.appointments?.find(x=>String(x.id)===String(id));

  if(!a){
    toast('No se encontró el detalle de esta atención.');
    return;
  }

  const treatments=(a.treatments||[]).map(t=>`${esc(t.name)}${t.price!=null ? ` · S/ ${Number(t.price).toFixed(2)}` : ''}`).join('<br>') || 'Sin tratamientos';
  const products=(a.products||[]).map(x=>`${esc(x.name)}${x.qty ? ` x${x.qty}` : ''}`).join('<br>') || 'Sin productos';
  const diagnoses=(a.diagnoses||[]).map(esc).join(', ') || 'Sin diagnósticos';
  const next=a.nextRecommendation
    ? esc(a.nextMode === 'date' ? formatBirthDate(a.nextRecommendation) : a.nextRecommendation)
    : 'No registrada';

  const content=document.getElementById('appointmentDetailContent');
  if(content){
    content.innerHTML=`
      <div class="prototype-detail-grid">
        <div class="prototype-detail-item"><div class="k">FECHA</div><div class="v">${esc(formatBirthDate(a.date))}</div></div>
        <div class="prototype-detail-item"><div class="k">ESPECIALISTA</div><div class="v">${esc(a.specialist || '—')}</div></div>
        <div class="prototype-detail-item"><div class="k">SEDE</div><div class="v">${esc(a.branch || '—')}</div></div>
        <div class="prototype-detail-item"><div class="k">MEDIO DE PAGO</div><div class="v">${esc(a.payment || '—')}</div></div>
        <div class="prototype-detail-item prototype-detail-item--wide"><div class="k">DIAGNÓSTICOS</div><div class="v">${diagnoses}</div></div>
        <div class="prototype-detail-item prototype-detail-item--wide"><div class="k">RECOMENDACIONES</div><div class="v">${esc(a.recommendation || 'Sin recomendaciones')}</div></div>
        <div class="prototype-detail-item prototype-detail-item--wide"><div class="k">RUTINA / INDICACIONES</div><div class="v">${esc(a.routine || 'Sin indicaciones')}</div></div>
        <div class="prototype-detail-item prototype-detail-item--wide"><div class="k">OBSERVACIONES</div><div class="v">${esc(a.observations || 'Sin observaciones')}</div></div>
        <div class="prototype-detail-item"><div class="k">TRATAMIENTOS</div><div class="v">${treatments}</div></div>
        <div class="prototype-detail-item"><div class="k">PRODUCTOS</div><div class="v">${products}</div></div>
        <div class="prototype-detail-item"><div class="k">DESCUENTO</div><div class="v">${a.descuentoDetalle?.nombre ? esc(a.descuentoDetalle.nombre) + ' · ' : ''}${a.descuentoDetalle?.tipo === 'porcentaje' ? esc(a.descuentoDetalle.valor) + '% · ' : ''}S/ ${Number(a.discount || 0).toFixed(2)}</div></div>
        <div class="prototype-detail-item"><div class="k">TOTAL</div><div class="v">${esc(a.totalText || 'S/ 0.00')}</div></div>
        <div class="prototype-detail-item"><div class="k">PRÓXIMA CITA</div><div class="v">${next}</div></div>
      </div>`;
  }

  document.getElementById('appointmentDetailModal')?.classList.remove('hidden');
  document.body.style.overflow='hidden';
}

let detalleAtencionActual = null;
let fichaGuardadaTimer = null;
function mostrarAvisoFichaGuardada() {
  const aviso=document.getElementById('fichaGuardadaAviso');
  if(!aviso) return;
  clearTimeout(fichaGuardadaTimer);
  aviso.classList.remove('hidden');
  fichaGuardadaTimer=setTimeout(()=>aviso.classList.add('hidden'),4000);
}
function campoFicha(label, id, value, type='text', options='') {
  return `<label class="ficha-field"><span>${esc(label)}</span><input id="${id}" type="${type}" value="${esc(value ?? '')}" ${options}></label>`;
}
function fechaCalendarioLarga(valor){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(valor || '')) return '';
  const fecha=new Date(valor+'T12:00:00Z');
  if(Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0,10)!==valor) return '';
  const texto=new Intl.DateTimeFormat('es-PE',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(fecha);
  return texto.charAt(0).toUpperCase()+texto.slice(1);
}
function actualizarResumenCalendario(input){
  const bloque=input.closest('.calendario-luna'); if(!bloque) return;
  const resumen=bloque.querySelector('.calendario-luna-fecha');
  if(resumen) resumen.textContent=fechaCalendarioLarga(input.value);
}
function prepararCalendarios(raiz=document){
  raiz.querySelectorAll('input[type="date"]').forEach(input=>{
    if(input.closest('.calendario-luna')) return;
    const recomendado=['appointmentNextDate','fichaProxima'].includes(input.id);
    if(!recomendado) return;
    const bloque=document.createElement('div');bloque.className='calendario-luna'+(recomendado?' calendario-luna-recomendado':'');
    const linea=document.createElement('div');linea.className='calendario-luna-linea';
    const icono=document.createElement('span');icono.className='calendario-luna-icono';icono.setAttribute('aria-hidden','true');icono.textContent='▦';
    input.parentNode.insertBefore(bloque,input);bloque.appendChild(linea);linea.append(icono,input);
    const resumen=document.createElement('div');resumen.className='calendario-luna-fecha';resumen.setAttribute('aria-live','polite');bloque.appendChild(resumen);
    if(recomendado){const nota=document.createElement('div');nota.className='calendario-luna-nota';nota.textContent='Fecha recomendada · Aún no es una cita confirmada';bloque.appendChild(nota);}
    input.addEventListener('input',()=>actualizarResumenCalendario(input));
    input.addEventListener('change',()=>actualizarResumenCalendario(input));
    actualizarResumenCalendario(input);
  });
}
function filaFichaItem(item, tipo) {
  const producto = tipo === 'producto';
  const catalogo = producto ? productsCatalog : treatmentsCatalog;
  const nombre = String(item.name || '');
  const opciones = catalogo.filter(x => x.active).map(x => `<option value="${esc(String(x.id))}">${esc(x.name)}</option>`).join('');
  return `<div class="ficha-item" data-tipo="${tipo}" data-original-name="${esc(item.name || '')}" data-id="${esc(item.id ?? '')}">
    <select class="item-name" aria-label="${producto ? 'Producto' : 'Tratamiento'}" onchange="seleccionarItemFicha(this)">${nombre ? `<option value="__original" selected>${esc(nombre)} (registrado)</option>` : `<option value="" selected>Seleccionar ${tipo}</option>`}${opciones}</select>
    ${producto ? `<input class="item-qty" aria-label="Cantidad" type="number" min="1" step="1" value="${esc(item.qty ?? 1)}">` : ''}
    <input class="item-price" aria-label="Precio unitario" type="number" min="0" step="0.01" value="${esc(item.price ?? 0)}">
    <button type="button" class="btn light ficha-remove" onclick="confirmarQuitarItemFicha(this)" aria-label="Quitar ${tipo}" title="Quitar ${tipo}">🗑</button></div>`;
}
function confirmarQuitarItemFicha(boton){
  const fila=boton.closest('.ficha-item');
  const tipo=fila.dataset.tipo==='producto'?'producto':'tratamiento';
  const dialogo=document.getElementById('confirmarQuitarFicha');
  const seleccion=fila.querySelector('.item-name');
  const nombre=seleccion.value ? seleccion.options[seleccion.selectedIndex].textContent.replace(/ \(registrado\)$/, '') : '';
  document.getElementById('tituloQuitarFicha').textContent=`¿Quitar ${tipo}?`;
  document.getElementById('textoQuitarFicha').textContent=nombre ? `¿Deseas quitar ${nombre} de esta atención?` : `¿Deseas quitar este ${tipo} de la atención?`;
  dialogo.returnValue='cancelar';
  dialogo.onclose=()=>{if(dialogo.returnValue==='quitar' && fila.isConnected){fila.remove();actualizarTotalFicha();} else if(boton.isConnected) boton.focus();};
  dialogo.showModal();
}
function diagnosticosFichaHtml(anteriores){
  const lista=[...new Set([...diagnoses,...anteriores])];
  return lista.map(nombre=>`<button type="button" class="chip ficha-diagnostico ${anteriores.includes(nombre)?'active':''}" aria-pressed="${anteriores.includes(nombre)}" data-diagnostico="${esc(nombre)}" onclick="alternarDiagnosticoFicha(this)">${esc(nombre)}</button>`).join('');
}
function alternarDiagnosticoFicha(boton){
  boton.classList.toggle('active');boton.setAttribute('aria-pressed',String(boton.classList.contains('active')));
  detalleAtencionActual.diagnosticosEditados=true;
}
function obtenerDiagnosticosFicha(estado){
  const nuevos=document.getElementById('fichaOtrosDiagnosticos').value.trim();
  if(!estado.diagnosticosEditados && !nuevos) return estado.original.diagnoses || [];
  const seleccionados=[...document.querySelectorAll('#fichaDiagnosticos .ficha-diagnostico.active')].map(b=>b.dataset.diagnostico);
  const anteriores=(estado.original.diagnoses || []).filter(x=>seleccionados.includes(x));
  return [...new Set([...anteriores,...seleccionados,...nuevos.split(',').map(x=>x.trim()).filter(Boolean)])];
}
function combinarRutinaRecomendaciones(atencion){
  const rutina=String(atencion.routine || '').replace(/\r\n?/g,'\n');
  const recomendacion=String(atencion.recommendation || '').replace(/\r\n?/g,'\n');
  if(!rutina.trim()) return recomendacion;
  if(!recomendacion.trim() || rutina.trim()===recomendacion.trim()) return rutina;
  return rutina+'\n\n'+recomendacion;
}
function seleccionarItemFicha(select) {
  const row=select.closest('.ficha-item');
  const catalogo=row.dataset.tipo==='producto'?productsCatalog:treatmentsCatalog;
  const item=catalogo.find(x=>String(x.id)===select.value);
  if(item) row.querySelector('.item-price').value=Number(item.price || 0);
  actualizarTotalFicha();
}
function agregarItemFicha(tipo) {
  document.getElementById(tipo === 'producto' ? 'fichaProductos' : 'fichaTratamientos').insertAdjacentHTML('beforeend', filaFichaItem({qty:1, price:0}, tipo));
}
function showAppointmentDetail(id){
  asegurarCatalogoServicios().then(actualizarCatalogoFicha).catch(()=>toast('No se pudo cargar el catálogo. Vuelve a abrir la ficha para reintentar.'));
  const p=patients.find(x=>String(x.dni)===String(selectedPatientDni));
  const a=p?.appointments?.find(x=>String(x.id)===String(id));
  if(!a){toast('No se encontró la atención.');return}
  detalleAtencionActual = { pacienteId:p.idPaciente, id:String(a.id), revision:JSON.stringify(a), original:JSON.parse(JSON.stringify(a)) };
  document.getElementById('fichaEstadoGuardado').classList.toggle('hidden',a.estadoAtencion!=='pendiente_cobro');
  const d = a.descuentoDetalle || {tipo:'monto', valor:Number(a.discount || 0)};
  const tipoDescuento = ['none','monto','porcentaje'].includes(d.tipo) ? d.tipo : 'monto';
  const content=document.getElementById('appointmentDetailContent');
  content.innerHTML = `<div id="fichaA4" class="ficha-a4">
    <div class="ficha-brand">LUNA ESTÉTICA</div><h2>Detalle de la atención</h2>${a.estadoAtencion==='pendiente_cobro' ? '<div class="pending-badge ficha-pending">Pendiente de cobro · Completa el pago para finalizar</div>' : ''}
    <div class="ficha-grid ficha-grid-3">${campoFicha('Fecha de atención','fichaFecha',a.date || '', 'date')}${campoFicha('Especialista','fichaEspecialista',a.specialist || '')}${campoFicha('Sede','fichaSede',a.branch || '')}</div>
    <h3>Datos generales</h3><div class="ficha-grid ficha-grid-2 ficha-personal-grid">
      ${campoFicha('Nombre','fichaNombre',p.firstName || '')}${campoFicha('Apellido','fichaApellido',p.lastName || '')}${campoFicha('DNI','fichaDni',p.dni || '', 'text','inputmode="numeric" maxlength="8"')}${campoFicha('Celular','fichaCelular',p.datosEditables.celular || '', 'text','inputmode="numeric" maxlength="9"')}${campoFicha('Nacimiento','fichaNacimiento',p.birthDate || '', 'date')}${campoFicha('Distrito','fichaDistrito',p.datosEditables.distrito || '')}${campoFicha('Ocupación','fichaOcupacion',p.datosEditables.ocupacion || '')}${campoFicha('Alergias / enfermedades','fichaAlergias',p.datosEditables.alergiasEnfermedades || '')}<label class="ficha-field"><span>Intervención previa</span><select id="fichaIntervencion"><option value="" ${!['Sí','No'].includes(p.previousFaceProcedure)?'selected':''}>No indicado</option><option value="Sí" ${p.previousFaceProcedure==='Sí'?'selected':''}>Sí</option><option value="No" ${p.previousFaceProcedure==='No'?'selected':''}>No</option></select></label>${campoFicha('Detalle de intervención','fichaIntervencionDetalle',p.previousFaceProcedureDetails || '')}
    </div>
    <h3>Evaluación</h3><div class="ficha-grid">
      <div class="ficha-field"><span>Diagnósticos</span><div id="fichaDiagnosticos" class="chips ficha-diagnosticos">${diagnosticosFichaHtml(a.diagnoses || [])}</div></div>
      <label class="ficha-field"><span>Otros diagnósticos</span><input id="fichaOtrosDiagnosticos" placeholder="Agregar diagnóstico (separados por coma)"></label>
      <label class="ficha-field"><span>Rutina y recomendaciones</span><textarea id="fichaRutinaUnificada" rows="3">${esc(combinarRutinaRecomendaciones(a))}</textarea></label>
      <label class="ficha-field"><span>Observaciones</span><textarea id="fichaObservaciones" rows="2">${esc(a.observations || '')}</textarea></label></div>
    <h3>Tratamientos</h3><div class="ficha-items-head"><span>Nombre</span><span>Precio (S/)</span></div><div id="fichaTratamientos">${(a.treatments || []).map(x=>filaFichaItem(x,'tratamiento')).join('')}</div><button class="btn light no-print ficha-add" type="button" onclick="agregarItemFicha('tratamiento')">+ Agregar tratamiento</button>
    <h3>Productos</h3><div class="ficha-items-head ficha-products-head"><span>Nombre</span><span>Cantidad</span><span>Precio unitario (S/)</span></div><div id="fichaProductos">${(a.products || []).map(x=>filaFichaItem(x,'producto')).join('')}</div><button class="btn light no-print ficha-add" type="button" onclick="agregarItemFicha('producto')">+ Agregar producto</button>
    <h3>Pago y seguimiento</h3><div class="ficha-grid ficha-grid-2"><label class="ficha-field"><span>Medio de pago</span><select id="fichaPago"></select></label><label class="ficha-field"><span>Tipo de descuento</span><select id="fichaDescuentoTipo" onchange="cambiarDescuentoFicha()"><option value="none" ${tipoDescuento==='none'?'selected':''}>Sin descuento</option><option value="monto" ${tipoDescuento==='monto'?'selected':''}>Monto (S/)</option><option value="porcentaje" ${tipoDescuento==='porcentaje'?'selected':''}>Porcentaje (%)</option></select></label>${campoFicha('Descuento','fichaDescuento',tipoDescuento==='porcentaje'?d.valor:(a.discount || 0),'number','min="0" step="0.01" oninput="actualizarTotalFicha()"')}${campoFicha('Total (S/)','fichaTotal',a.totalText || 'S/ 0.00','text','readonly')}<div class="ficha-proxima"><label class="ficha-field"><span>Próxima cita</span><input id="fichaProxima" type="date" value="${esc(fechaProximaEditable(a))}"></label>${a.nextRecommendation && !fechaProximaEditable(a) ? `<p class="ficha-note">Indicación anterior: ${esc(a.nextRecommendation)}. Se conservará si no eliges una fecha.</p><label class="ficha-note"><input id="fichaQuitarProximaAnterior" type="checkbox"> Quitar indicación anterior</label>` : ''}</div></div>
    <div id="fichaError" class="ficha-error hidden" role="alert"></div>
  </div>`;
  content.oninput = actualizarTotalFicha;
  prepararCalendarios(content);
  renderPagoFicha(a.payment || '');
  cargarMediosPagoDesdeApi().then(()=>renderPagoFicha()).catch(()=>{});
  document.getElementById('fichaDescuento').disabled = tipoDescuento==='none';
  document.getElementById('appointmentDetailModal').classList.remove('hidden');
  document.body.style.overflow='hidden';
}
function renderPagoFicha(valorInicial) {
  const select=document.getElementById('fichaPago'); if(!select) return;
  const actual=valorInicial===undefined ? select.value : valorInicial;
  const activos=paymentMethodsCatalog.filter(x=>x.active && x.name);
  select.innerHTML='<option value="">Seleccionar medio de pago</option>'+
    (actual && !activos.some(x=>x.name===actual) ? `<option value="${esc(actual)}">${esc(actual)} (registrado)</option>` : '')+
    activos.map(x=>`<option value="${esc(x.name)}">${esc(x.name)}</option>`).join('');
  select.value=actual;
}
function cambiarDescuentoFicha(){
  document.getElementById('fichaDescuento').disabled=document.getElementById('fichaDescuentoTipo').value==='none';
  actualizarTotalFicha();
}
function itemsFicha(selector, originales) {
  return [...document.querySelectorAll(selector+' .ficha-item')].map((row, i) => {
    const select=row.querySelector('.item-name');
    const catalogo=row.dataset.tipo==='producto'?productsCatalog:treatmentsCatalog;
    const seleccionado=catalogo.find(x=>String(x.id)===select.value);
    const name=select.value==='__original' ? row.dataset.originalName : (seleccionado ? String(seleccionado.name).trim() : '');
    const price=Number(row.querySelector('.item-price').value);
    const old=(originales || []).find(x=>String(x.id ?? '')===row.dataset.id && x.name===row.dataset.originalName) || {};
    const item={...old,name,price};
    if (select.value !== '__original') { delete item.id; if (seleccionado) item.id=seleccionado.id; }
    if(row.dataset.tipo==='producto') item.qty=Number(row.querySelector('.item-qty').value);
    return item;
  });
}
function actualizarTotalFicha(){
  const total=document.getElementById('fichaTotal'); if(!total) return;
  const rows=[...document.querySelectorAll('#fichaTratamientos .ficha-item, #fichaProductos .ficha-item')];
  const subtotal=rows.reduce((sum,row)=>sum+(Number(row.querySelector('.item-price').value)||0)*(row.dataset.tipo==='producto'?(Number(row.querySelector('.item-qty').value)||0):1),0);
  const type=document.getElementById('fichaDescuentoTipo').value;
  const value=Number(document.getElementById('fichaDescuento').value)||0;
  const discount=type==='porcentaje'?subtotal*value/100:type==='monto'?value:0;
  total.value='S/ '+Math.max(0,subtotal-discount).toFixed(2);
}
function fechaProximaEditable(a){
  const valor=String(a.nextRecommendation || '');
  if(a.nextMode!=='date' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return '';
  const fecha=new Date(valor+'T00:00:00Z');
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0,10)===valor ? valor : '';
}
async function guardarDetalleAtencion(){
  const estado=detalleAtencionActual; if(!estado) return;
  const button=document.getElementById('saveAppointmentDetailButton'); if(button.disabled) return;
  const get=id=>document.getElementById(id).value.trim();
  const treatments=itemsFicha('#fichaTratamientos',estado.original.treatments);
  const products=itemsFicha('#fichaProductos',estado.original.products);
  const type=get('fichaDescuentoTipo'), value=Number(get('fichaDescuento'));
  const error=document.getElementById('fichaError'); error.classList.add('hidden');
  const finalizar=estado.original.estadoAtencion==='pendiente_cobro' && !!get('fichaPago');
  if(!get('fichaFecha') || !Number.isFinite(value) || value<0 || (type==='porcentaje' && value>100) || [...treatments,...products].some(x=>!x.name || !Number.isFinite(x.price) || x.price<0) || products.some(x=>!Number.isInteger(x.qty)||x.qty<1)) {error.textContent='Revisa la fecha, los productos, precios y descuento.';error.classList.remove('hidden');return;}
  const subtotal=treatments.reduce((s,x)=>s+x.price,0)+products.reduce((s,x)=>s+x.price*x.qty,0);
  if(type==='monto' && value>Math.round(subtotal*100)/100){error.textContent='El descuento no puede ser mayor que el subtotal.';error.classList.remove('hidden');return;}
  const oldDiscount=estado.original.descuentoDetalle || {};
  const unchanged=oldDiscount.tipo===type && Number(oldDiscount.valor)===value;
  const changes={date:get('fichaFecha'),branch:get('fichaSede'),specialist:get('fichaEspecialista'),diagnoses:obtenerDiagnosticosFicha(estado),observations:get('fichaObservaciones'),treatments,products,payment:get('fichaPago'),discount:type==='monto'?value:0,descuentoDetalle:{tipo:type,valor:type==='none'?0:value,nombre:unchanged?oldDiscount.nombre || '':'',promocionId:unchanged?oldDiscount.promocionId || '':''}};
  const fechaProxima=get('fichaProxima');
  const quitarProxima=document.getElementById('fichaQuitarProximaAnterior')?.checked;
  if(quitarProxima && fechaProxima){error.textContent='Elige una fecha o marca quitar la indicación anterior, pero no ambas opciones.';error.classList.remove('hidden');return;}
  if(fechaProxima!==fechaProximaEditable(estado.original) || quitarProxima) {
    changes.nextMode='date'; changes.nextRecommendation=fechaProxima;
  }
  const rutinaUnificada=document.getElementById('fichaRutinaUnificada').value.replace(/\r\n?/g,'\n');
  if(rutinaUnificada!==combinarRutinaRecomendaciones(estado.original)) {
    changes.routine=rutinaUnificada;
    changes.recommendation='';
  }
  if(finalizar) changes.estadoAtencion='finalizada';
  const itemsIguales=(a,b,producto)=>a.length===b.length && a.every((x,i)=>x.name===String(b[i].name || '') && Number(x.price)===Number(b[i].price || 0) && (!producto || Number(x.qty)===Number(b[i].qty)));
  const originalTipo=oldDiscount.tipo || 'monto';
  const originalValor=originalTipo==='porcentaje'?Number(oldDiscount.valor || 0):Number(estado.original.discount || 0);
  const cambioCobro=!itemsIguales(treatments,estado.original.treatments || [],false) || !itemsIguales(products,estado.original.products || [],true) || type!==originalTipo || (type!=='none' && value!==originalValor);
  if(!cambioCobro) ['treatments','products','discount','descuentoDetalle'].forEach(k=>delete changes[k]);
  if(get('fichaPago')===String(estado.original.payment || '')) delete changes.payment;
  const p=patients.find(x=>String(x.idPaciente)===String(estado.pacienteId));
  if(!p || !p.revisionEdicion){error.textContent='Recarga la ficha antes de editar.';error.classList.remove('hidden');return;}
  const personal={...p.datosEditables,idPaciente:p.idPaciente,revisionEdicion:p.revisionEdicion,nombre:get('fichaNombre'),apellido:get('fichaApellido'),dni:get('fichaDni'),celular:get('fichaCelular'),distrito:get('fichaDistrito'),ocupacion:get('fichaOcupacion'),alergiasEnfermedades:get('fichaAlergias')};
  const nacimiento=get('fichaNacimiento'), intervencion=get('fichaIntervencion'), detalle=get('fichaIntervencionDetalle');
  if(nacimiento!==String(p.birthDate || '')) personal.fechaNacimiento=nacimiento;
  if(intervencion!==String(['Sí','No'].includes(p.previousFaceProcedure)?p.previousFaceProcedure:'') || detalle!==String(p.previousFaceProcedureDetails || '')) { personal.intervencionPrevia=intervencion; personal.detalleIntervencion=detalle; }
  if(!personal.nombre || !personal.apellido || !/^\d{8}$/.test(personal.dni) || !/^9\d{8}$/.test(personal.celular) || (personal.fechaNacimiento!==undefined && !personal.fechaNacimiento) || (personal.intervencionPrevia!==undefined && (!['Sí','No'].includes(intervencion) || (intervencion==='Sí' && !detalle)))) {error.textContent='Revisa los datos personales y la intervención previa.';error.classList.remove('hidden');return;}
  const camposPersonales=['nombre','apellido','dni','celular','distrito','ocupacion','alergiasEnfermedades'];
  const cambioPersonal=camposPersonales.some(k=>personal[k]!==String(p.datosEditables[k] || '')) || personal.fechaNacimiento!==undefined || personal.intervencionPrevia!==undefined;
  button.disabled=true; button.textContent='Guardando…';
  let personalGuardado=false;
  try {
    try { await enviarApi('guardarAtencion', { verificarEdicionAtencion: true }); }
    catch (e) { throw new Error('No se pudo comprobar que el servidor de atenciones esté actualizado. Verifica la conexión y la implementación antes de guardar.'); }
    if(cambioPersonal){
      const resultadoPaciente=await enviarApi('actualizarPaciente',{paciente:personal});
      personalGuardado=true;
      if(resultadoPaciente.versionEdicion!==2) throw new Error('Actualiza el servidor de pacientes antes de continuar; revisa los datos básicos guardados.');
      p.revisionEdicion=resultadoPaciente.revisionEdicion;
      p.datosEditables={nombre:personal.nombre,apellido:personal.apellido,dni:personal.dni,celular:personal.celular,distrito:personal.distrito,ocupacion:personal.ocupacion,sede:personal.sede,comoNosConocio:personal.comoNosConocio,alergiasEnfermedades:personal.alergiasEnfermedades};
      p.firstName=personal.nombre;p.lastName=personal.apellido;p.name=personal.nombre+' '+personal.apellido;
      p.dni=personal.dni;p.cell=formatearCelularUI(personal.celular);p.district=personal.distrito || 'No indicado';p.occupation=personal.ocupacion || 'No indicado';p.allergy=personal.alergiasEnfermedades || 'Sin información registrada.';
      if(personal.fechaNacimiento!==undefined){p.birthDate=nacimiento;p.age=calcularEdadDesdeIso(nacimiento);}
      if(personal.intervencionPrevia!==undefined){p.previousFaceProcedure=intervencion;p.previousFaceProcedureDetails=detalle;}
      selectedPatientDni=personal.dni;patientsDataVersion++;refreshPatientLists();renderSelectedPatientProfile();
    }
    const result=await enviarApi('guardarAtencion',{idPaciente:estado.pacienteId,edicionAtencion:{id:estado.id,revision:estado.revision,cambios:changes}});
    if(!result.atencion || String(result.atencion.id)!==estado.id) throw new Error('No se pudo confirmar la edición. Actualiza el servidor.');
    patientsDataVersion++;
    const idx=p?.appointments?.findIndex(x=>String(x.id)===estado.id);
    if(idx>=0){p.appointments[idx]=result.atencion;p.appointments=ordenarAtenciones(p.appointments);p.last=formatDisplayDateShort(p.appointments[0].date);renderSelectedPatientProfile();}
    showAppointmentDetail(estado.id);mostrarAvisoFichaGuardada();
  } catch(e){error.textContent=(personalGuardado ? 'Los datos personales se guardaron, pero la atención no se pudo guardar. ' : '')+(e.message || 'No se pudieron guardar los cambios.');error.classList.remove('hidden');}
  finally{button.disabled=false;button.textContent='Guardar cambios';}
}
function imprimirDetalleAtencion(){
  const ficha=document.getElementById('fichaA4'); if(!ficha) return;
  ficha.querySelectorAll('.print-value').forEach(el=>el.remove());
  ficha.querySelectorAll('input,textarea,select').forEach(control=>{
    const valor=control.tagName==='SELECT' ? control.options[control.selectedIndex]?.textContent : control.type==='date' && control.value ? formatBirthDate(control.value) : control.value;
    const span=document.createElement('span'); span.className='print-value'; span.textContent=valor || '—';
    control.insertAdjacentElement('afterend',span);
  });
  window.print();
}
function closeAppointmentDetailModal(){
  if(document.getElementById('saveAppointmentDetailButton')?.disabled) return;
  clearTimeout(fichaGuardadaTimer);
  document.getElementById('fichaGuardadaAviso')?.classList.add('hidden');
  detalleAtencionActual=null;
  document.getElementById('appointmentDetailModal')?.classList.add('hidden');
  document.body.style.overflow='';
}

document.getElementById('recentPatients').innerHTML=patients.map(patientHtml).join('');
function openPatientEditModal(){
  const p=patients.find(x=>String(x.dni)===String(selectedPatientDni));
  if(!p){toast('No se encontró al paciente.');return}

  const datos = p.datosEditables;
  document.getElementById('editPatientFirstName').value=datos.nombre;
  document.getElementById('editPatientLastName').value=datos.apellido;
  document.getElementById('editPatientDni').value=datos.dni;
  document.getElementById('editPatientCell').value=datos.celular;
  document.getElementById('editPatientDistrict').value=datos.distrito;
  document.getElementById('editPatientOccupation').value=datos.ocupacion;
  document.getElementById('editPatientBranch').value=datos.sede;
  document.getElementById('editPatientReferral').value=datos.comoNosConocio;
  document.getElementById('editPatientAllergy').value=datos.alergiasEnfermedades;

  document.getElementById('patientEditModal')?.classList.remove('hidden');
  document.body.style.overflow='hidden';
}

function closePatientEditModal(){
  document.getElementById('patientEditModal')?.classList.add('hidden');
  document.body.style.overflow='';
}

async function savePatientEdit(){
  const p=patients.find(x=>String(x.dni)===String(selectedPatientDni));
  if(!p){toast('No se encontró al paciente.');return}
  if(!p.revisionEdicion){toast('Actualiza el servidor y recarga la página antes de editar.');return}

  const firstName=document.getElementById('editPatientFirstName').value.trim();
  const lastName=document.getElementById('editPatientLastName').value.trim();
  const dni=document.getElementById('editPatientDni').value.replace(/\D/g,'');
  const cell=document.getElementById('editPatientCell').value.replace(/\D/g,'');

  if(!firstName || !lastName){toast('Completa nombre y apellido.');return}
  if(dni.length!==8){toast('El DNI debe tener 8 dígitos.');return}
  if(cell.length!==9 || !cell.startsWith('9')){toast('El celular debe tener 9 dígitos y comenzar con 9.');return}

  const duplicate=patients.find(x=>x!==p && String(x.dni)===dni);
  if(duplicate){toast('Ya existe otro paciente con ese DNI.');return}

  const dniAnterior = String(p.dni);
  const datos = {
    idPaciente: p.idPaciente, revisionEdicion: p.revisionEdicion,
    nombre: firstName, apellido: lastName, dni, celular: cell,
    distrito: document.getElementById('editPatientDistrict').value.trim(),
    ocupacion: document.getElementById('editPatientOccupation').value.trim(),
    sede: document.getElementById('editPatientBranch').value.trim(),
    comoNosConocio: document.getElementById('editPatientReferral').value.trim(),
    alergiasEnfermedades: document.getElementById('editPatientAllergy').value.trim()
  };
  const button = document.getElementById('savePatientEditButton');
  if (button.disabled) return;
  button.disabled = true;
  try {
    const resultado = await enviarApi('actualizarPaciente', { paciente: datos });
    patientsDataVersion++;
    const actualizado = patients.find(item => item.idPaciente === p.idPaciente);
    if (actualizado) {
      actualizado.revisionEdicion = resultado.revisionEdicion;
      actualizado.datosEditables = datos;
      actualizado.firstName = firstName;
      actualizado.lastName = lastName;
      actualizado.name = `${firstName} ${lastName}`;
      actualizado.dni = dni;
      actualizado.cell = formatearCelularUI(cell);
      actualizado.district = datos.distrito || 'No indicado';
      actualizado.occupation = datos.ocupacion || 'No indicado';
      actualizado.branch = datos.sede || 'No indicada';
      actualizado.referral = datos.comoNosConocio || 'No indicado';
      actualizado.allergy = datos.alergiasEnfermedades || 'Sin información registrada.';
    }
    const mismaFicha = String(selectedPatientDni) === dniAnterior;
    if (mismaFicha) selectedPatientDni = dni;
    refreshPatientLists();
    if (mismaFicha) {
      renderSelectedPatientProfile();
      closePatientEditModal();
    }
    toast('Datos del paciente actualizados.');
  } catch(error) {
    toast(error.message || 'No se pudieron guardar los cambios.');
  } finally {
    button.disabled = false;
  }
}

function openAllPatientsModal(){
  if(!patientsLoaded){toast('La lista de pacientes aún no está disponible.');return;}
  const el=document.getElementById('allPatientsList');
  if(el){
    el.innerHTML=patients.map(patientHtml).join('');
  }
  document.getElementById('allPatientsModal')?.classList.remove('hidden');
  document.body.style.overflow='hidden';
}

function closeAllPatientsModal(){
  document.getElementById('allPatientsModal')?.classList.add('hidden');
  document.body.style.overflow='';
}

function renderSearch(){
 const q=document.getElementById('searchInput').value.toLowerCase().trim();
 const el=document.getElementById('searchResults'); if(!q){el.innerHTML='';return}
 if(!patientsLoaded){el.innerHTML='<div class="empty">La lista de pacientes aún no está disponible.</div>';return}
 const norm=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 const nq=norm(q);
 const found=patients.filter(p=>norm(`${p.name} ${p.dni} ${p.cell} ${p.idPaciente || ''}`).includes(nq));
 el.innerHTML=found.length?found.map(patientHtml).join(''):'<div class="empty">No encontramos pacientes con esa búsqueda.</div>';
}
function tab(id,btn){document.querySelectorAll('.tab-pane').forEach(e=>e.classList.remove('active'));document.getElementById(id).classList.add('active');document.querySelectorAll('.tabs button').forEach(e=>e.classList.remove('active'));btn.classList.add('active')}

const diagnoses=['Piel normal','Piel seca','Piel grasa','Piel mixta','Piel acneica','Secuelas de acné','Piel sensible','Melasma','Rosácea','Manchas','Inflamación','Poros abiertos','Puntos negros','Deshidratada','Comedogénico','Arrugas','Embarazo','Acné hormonal'];
const diagEl=document.getElementById('diagnosisChips');
diagnoses.forEach(d=>{
  const b=document.createElement('button');
  b.className='chip';
  b.type='button';
  b.textContent=d;
  b.onclick=()=>b.classList.toggle('active');
  diagEl.appendChild(b);
});

let treatments=[], products=[];
function renderTreatments(){
  document.getElementById('treatments').innerHTML = treatments.map((item, index) => `
    <div class="line-item">
      <div><label>TRATAMIENTO</label><select onchange="selectTreatment(${index}, this.value)">
        <option value="" ${item.id == null ? 'selected' : ''}>Seleccionar tratamiento</option>
        ${treatmentsCatalog.filter(t => t.active || String(t.id) === String(item.id)).map(t =>
          `<option value="${esc(t.id)}" ${String(t.id) === String(item.id) ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
      </select></div>
      <div><label>PRECIO</label><input type="number" min="0" value="${item.price}" ${item.id == null ? 'disabled' : ''} oninput="treatments[${index}].price=+this.value;calcTotal()"/></div>
      <button class="remove" onclick="treatments.splice(${index},1);renderTreatments();calcTotal()">×</button>
    </div>`).join('');
}
function selectTreatment(index, id){
  if (!id) { treatments[index] = { id: null, name: '', price: 0 }; renderTreatments(); calcTotal(); return; }
  const item = treatmentsCatalog.find(t => String(t.id) === id);
  if (!item) return;
  treatments[index] = { id: item.id, name: item.name, price: item.price };
  renderTreatments();
  calcTotal();
}
function addTreatment(){
  const item = treatmentsCatalog.find(t => t.active);
  if (!item) { toast('No hay tratamientos disponibles.'); return; }
  treatments.push({ id: null, name: '', price: 0 });
  renderTreatments(); calcTotal();
}
function renderProducts(){
  document.getElementById('products').innerHTML = products.map((item, index) => `
    <div class="product-item">
      <div><label>PRODUCTO</label><select onchange="selectProduct(${index}, this.value)">
        <option value="" ${item.id == null ? 'selected' : ''}>Seleccionar producto</option>
        ${productsCatalog.filter(p => p.active || String(p.id) === String(item.id)).map(p =>
          `<option value="${esc(p.id)}" ${String(p.id) === String(item.id) ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
      </select></div>
      <div><label>CANT.</label><input type="number" min="1" value="${item.qty}" ${item.id == null ? 'disabled' : ''} oninput="products[${index}].qty=+this.value;calcTotal()"/></div>
      <div><label>P. UNIT.</label><input type="number" min="0" value="${item.price}" ${item.id == null ? 'disabled' : ''} oninput="products[${index}].price=+this.value;calcTotal()"/></div>
      <div><label>SUBTOTAL</label><input disabled value="S/ ${(item.qty * item.price).toFixed(2)}"/></div>
      <button class="remove" onclick="products.splice(${index},1);renderProducts();calcTotal()">×</button>
    </div>`).join('');
}
function selectProduct(index, id){
  if (!id) { products[index] = { id: null, name: '', price: 0, qty: 1 }; calcTotal(); return; }
  const item = productsCatalog.find(p => String(p.id) === id);
  if (!item) return;
  products[index] = { id: item.id, name: item.name, price: item.price, qty: products[index].qty };
  calcTotal();
}
function addProduct(){
  const item = productsCatalog.find(p => p.active);
  if (!item) { toast('No hay productos disponibles.'); return; }
  products.push({ id: null, name: '', price: 0, qty: 1 });
  calcTotal();
}
function discountDetails(){
  const mode = document.getElementById('discountMode').value;
  const promotion = mode.startsWith('promo:') ? promotions.find(p => String(p.id) === mode.slice(6)) : null;
  const type = promotion ? promotion.tipo : mode;
  const value = type === 'none' ? 0 : Number(document.getElementById('discount').value);
  return { tipo: type, valor: value, nombre: promotion?.nombre || '', promocionId: promotion?.id || '' };
}
function calcTotal(){
  const treatmentsTotal = treatments.reduce((sum, item) => sum + (+item.price || 0), 0);
  const productsTotal = products.reduce((sum, item) => sum + (+item.qty || 0) * (+item.price || 0), 0);
  const subtotal = Math.round((treatmentsTotal + productsTotal) * 100) / 100;
  const details = discountDetails();
  const value = Number.isFinite(details.valor) ? Math.max(0, details.valor) : 0;
  const rawDiscount = details.tipo === 'porcentaje' ? subtotal * Math.min(value, 100) / 100 : details.tipo === 'monto' ? value : 0;
  const discount = Math.min(subtotal, Math.round(rawDiscount * 100) / 100);
  document.getElementById('sumTreat').textContent = `S/ ${treatmentsTotal.toFixed(2)}`;
  document.getElementById('sumProd').textContent = `S/ ${productsTotal.toFixed(2)}`;
  document.getElementById('sumDisc').textContent = `- S/ ${discount.toFixed(2)}`;
  document.getElementById('grandTotal').textContent = `S/ ${(subtotal - discount).toFixed(2)}`;
  renderProducts();
  return { subtotal, discount, total: Math.round((subtotal - discount) * 100) / 100 };
}
function changeDiscountMode(){
  const mode = document.getElementById('discountMode').value;
  const promotion = mode.startsWith('promo:') ? promotions.find(p => String(p.id) === mode.slice(6)) : null;
  const type = promotion ? promotion.tipo : mode;
  document.getElementById('discountValueWrap').classList.toggle('hidden', type === 'none');
  document.getElementById('discountValueLabel').textContent = type === 'porcentaje' ? 'DESCUENTO (%)' : 'DESCUENTO (S/)';
  document.getElementById('discount').value = promotion ? promotion.valor : 0;
  calcTotal();
}
function setNextMode(m){document.getElementById('dateMode').classList.toggle('active',m==='date');document.getElementById('approxMode').classList.toggle('active',m==='approx');document.getElementById('nextDate').classList.toggle('hidden',m!=='date');document.getElementById('nextApprox').classList.toggle('hidden',m!=='approx')}
function esc(v){
  return String(v ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'
  }[c]));
}

function getSelectedDiagnoses(){
  return [...document.querySelectorAll('#diagnosisChips .chip.active')]
    .map(b=>b.textContent.trim());
}

let pendingAppointment = null;
let savingAppointment = false;

function resetAppointmentForm(){
  pendingAppointment = null;
  const appointmentDate = document.getElementById('appointmentDate');
  if (appointmentDate) {
    const today = hoyEnLima();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    appointmentDate.value = `${year}-${month}-${day}`;
    actualizarResumenCalendario(appointmentDate);
  }
  const p=patients.find(x=>String(x.dni)===String(selectedPatientDni));
  const lastAppointment = Array.isArray(p?.appointments) && p.appointments.length ? p.appointments[0] : null;
  const isFirstTime = !lastAppointment;

  const contextNote=document.getElementById('appointmentContextNote');
  if(contextNote){
    contextNote.textContent = isFirstTime
      ? 'Paciente primerizo: la atención inicia completamente limpia.'
      : 'Paciente con historial: se muestran como referencia el último diagnóstico, recomendación y rutina. Puedes modificarlos para esta nueva atención.';
  }

  // Limpiar siempre los datos propios de la nueva atención/transacción.
  document.querySelectorAll('#diagnosisChips .chip').forEach(b=>b.classList.remove('active'));

  ['appointmentOtherDiagnosis','appointmentRoutine',
   'appointmentObservations','appointmentNextDate','appointmentNextApprox'].forEach(id=>{
    const el=document.getElementById(id);
    if(el) {el.value='';if(el.type==='date') actualizarResumenCalendario(el);}
  });

  const payment=document.getElementById('appointmentPayment');
  if(payment) payment.value='';

  const discount=document.getElementById('discount');
  if(discount) discount.value='0';
  document.getElementById('discountMode').value = 'none';
  document.getElementById('discountValueWrap').classList.add('hidden');

  treatments=[{ id: null, name: '', price: 0 }];
  products=[{ id: null, name: '', price: 0, qty: 1 }];
  renderTreatments();
  renderProducts();
  calcTotal();
  setNextMode('date');

  // Datos operativos que sí pueden heredarse del paciente.
  const branch=document.getElementById('appointmentBranch');
  if(branch && p?.branch && [...branch.options].some(o=>o.value===p.branch)){
    branch.value=p.branch;
  }

  const specialist=document.getElementById('appointmentSpecialist');
  if(specialist && selectedStaff){
    const opt=[...specialist.options].find(o=>o.textContent.trim()===selectedStaff);
    if(opt) specialist.value=opt.value;
  }

  // Paciente recurrente: conservar referencia clínica de la última atención.
  // No se copian pagos, tratamientos ni productos porque pertenecen a una atención nueva.
  if(!isFirstTime){
    const previousDiagnoses = Array.isArray(lastAppointment.diagnoses) ? lastAppointment.diagnoses : [];
    document.querySelectorAll('#diagnosisChips .chip').forEach(b=>{
      if(previousDiagnoses.includes(b.textContent.trim())){
        b.classList.add('active');
      }
    });

    const routine=document.getElementById('appointmentRoutine');
    if(routine) routine.value=lastAppointment.routine || '';
  }
}

async function saveAppointment(estado='finalizada'){
  if (savingAppointment) return;
  if(pendingAppointment && pendingAppointment.estadoAtencion!==estado){toast('La respuesta anterior no se confirmó. Revisa el historial antes de intentar otra acción.');return;}
  if(!branchesLoaded || !paymentMethodsLoaded || !servicesCatalogLoaded || !promotionsLoaded){
    toast('Espera a que carguen los datos de la atención o pulsa Reintentar.'); return;
  }
  const p=patients.find(x=>String(x.dni)===String(selectedPatientDni));
  if(!p){toast('No se encontró al paciente.');return}

  const diagnosesSelected=getSelectedDiagnoses();
  const other=document.getElementById('appointmentOtherDiagnosis')?.value.trim() || '';
  if(other) diagnosesSelected.push(other);

  const date=document.getElementById('appointmentDate')?.value || '';
  const branch=document.getElementById('appointmentBranch')?.value || '';
  const specialistSelect=document.getElementById('appointmentSpecialist');
  const specialist=specialistSelect?.options[specialistSelect.selectedIndex]?.text || '';
  const routine=document.getElementById('appointmentRoutine')?.value.trim() || '';
  const observations=document.getElementById('appointmentObservations')?.value.trim() || '';
  const payment=document.getElementById('appointmentPayment')?.value || '';
  if(estado==='pendiente_cobro' && (products.some(x=>x.id != null) || payment || document.getElementById('discountMode').value!=='none')) {toast('Para pasar a recepción, deja los productos y el cobro sin completar.');return;}
  if(estado==='pendiente_cobro' && (!date || !branch || !specialist || !treatments.some(x=>x.id != null))) {toast('Completa fecha, sede, especialista y tratamiento.');return;}
  const descuentoDetalle = discountDetails();
  if (!Number.isFinite(descuentoDetalle.valor) || descuentoDetalle.valor < 0 ||
      (descuentoDetalle.tipo === 'porcentaje' && descuentoDetalle.valor > 100)) {
    toast('Ingresa un descuento válido.');
    return;
  }
  const calculo = calcTotal();
  const discount = calculo.discount;
  const totalText = `S/ ${calculo.total.toFixed(2)}`;
  const nextMode=document.getElementById('dateMode')?.classList.contains('active') ? 'date' : 'approx';
  const nextRecommendation=nextMode==='date'
    ? (document.getElementById('appointmentNextDate')?.value || '')
    : (document.getElementById('appointmentNextApprox')?.value.trim() || '');

  const appointment={
    id: pendingAppointment?.id || Date.now() * 1000 + Math.floor(Math.random() * 1000),
    date,
    branch,
    specialist,
    diagnoses: diagnosesSelected,
    routine,
    observations,
    treatments: treatments.filter(x=>x.id != null).map(x=>({...x})),
    products: products.filter(x=>x.id != null).map(x=>({...x})),
    payment,
    discount,
    descuentoDetalle,
    subtotal: calculo.subtotal,
    totalText,
    nextMode,
    nextRecommendation,
    estadoAtencion:estado
  };

  pendingAppointment = appointment;
  savingAppointment = true;
  const handoff=document.getElementById('sendReceptionButton'); handoff.disabled=true; handoff.textContent='Guardando…';
  try {
    const resultado = await enviarApi('guardarAtencion', { idPaciente: p.idPaciente, atencion: appointment });
    if (resultado.idAtencion) { appointment.requestId=appointment.id; appointment.id = resultado.idAtencion; }
  } catch (error) {
    toast('No se pudo confirmar el guardado. Revisa el historial antes de volver a intentar.');
    return;
  } finally {
    savingAppointment = false;
    handoff.disabled=false;handoff.textContent='Guardar y pasar a recepción';
  }
  pendingAppointment = null;
  if(!Array.isArray(p.appointments)) p.appointments=[];
  p.appointments.unshift(appointment);
  p.appointments = ordenarAtenciones(p.appointments);
  p.hasAttention=true;
  p.last=p.appointments[0].date ? formatDisplayDateShort(p.appointments[0].date) : 'Atención registrada';

  refreshPatientLists();
  renderSelectedPatientProfile();

  toast(estado==='pendiente_cobro'?'Atención enviada a recepción.':'Atención registrada correctamente.');
  setTimeout(()=>showAdmin('profile'),700);
}

function formatDisplayDateShort(iso){
  if(!iso) return '';
  return formatBirthDate(iso);
}

const monthNames=['Mes','Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
function actualizarAniosNacimiento(){
  const year = document.getElementById('birthYear');
  if (!year) return;
  const selected = year.value;
  const maxYear = hoyEnLima().getFullYear() - 18;
  let options = '<option value="">Año</option>';
  for (let y = maxYear; y >= 1940; y--) options += `<option value="${y}">${y}</option>`;
  year.innerHTML = options;
  if (selected) year.value = selected;
}

function fillBirthSelectors(){
  const day=document.getElementById('birthDay');
  const month=document.getElementById('birthMonth');
  const year=document.getElementById('birthYear');
  if(!day || !month || !year) return;

  day.innerHTML = '<option value="">Día</option>' + Array.from({length:31},(_,i)=>`<option value="${i+1}">${String(i+1).padStart(2,'0')}</option>`).join('');
  month.innerHTML = monthNames.map((m,i)=> i===0 ? '<option value="">Mes</option>' : `<option value="${i}">${m}</option>`).join('');

  actualizarAniosNacimiento();

  day.value = '';
  month.value = '';
  year.value = '';

  [day,month,year].forEach(el=>el.addEventListener('change',updateAgeFromBirth));
  updateAgeFromBirth();
}
function updateAgeFromBirth(){
  const d = +document.getElementById('birthDay')?.value;
  const m = +document.getElementById('birthMonth')?.value;
  const y = +document.getElementById('birthYear')?.value;
  const ageField = document.getElementById('ageField');
  if(!ageField) return;
  if(!d || !m || !y){
    ageField.value = '';
    return;
  }
  if(!fechaCalendarioValida(y, m, d)){ ageField.value = ''; return; }
  const today = hoyEnLima();
  let age = today.getFullYear() - y;
  const hasHadBirthday = (today.getMonth()+1 > m) || ((today.getMonth()+1 === m) && (today.getDate() >= d));
  if(!hasHadBirthday) age--;
  ageField.value = age + ' años';
}

fillBirthSelectors();

function showSettingsTab(tab, el){
  document.querySelectorAll('.settings-panel').forEach(p=>{
    p.classList.add('hidden');
    p.classList.remove('active');
  });
  const target = document.getElementById('settings-' + tab);
  if(target){
    target.classList.remove('hidden');
    target.classList.add('active');
  }
  document.querySelectorAll('.settings-tab').forEach(b=>b.classList.remove('active'));
  if(el) el.classList.add('active');
}


function getUpcomingBirthdays(list){
  const today = hoyEnLima();
  return list.map(p => {
    const birth = new Date(p.birthDate + 'T00:00:00');
    const nextBirthday = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
    if(nextBirthday < new Date(today.getFullYear(), today.getMonth(), today.getDate())){
      nextBirthday.setFullYear(today.getFullYear() + 1);
    }
    const diffMs = nextBirthday - new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const daysLeft = Math.round(diffMs / (1000*60*60*24));
    const turning = nextBirthday.getFullYear() - birth.getFullYear();
    return {...p, nextBirthday, daysLeft, turning};
  }).filter(p => p.daysLeft >= 0 && p.daysLeft <= 15)
    .sort((a,b) => a.daysLeft - b.daysLeft);
}

let mostrarTodosCumpleanos = false;
function limiteCumpleanos(){
  return window.matchMedia('(max-width: 600px)').matches ? 1 : window.matchMedia('(max-width: 1100px)').matches ? 2 : 3;
}
function alternarCumpleanos(){
  mostrarTodosCumpleanos=!mostrarTodosCumpleanos;
  renderUpcomingBirthdays();
}
function renderUpcomingBirthdays(){
  const el = document.getElementById('upcomingBirthdays');
  if(!el) return;
  const months = ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];
  const upcoming = getUpcomingBirthdays(patients);
  const limite=limiteCumpleanos();
  const toggle=document.getElementById('birthdayToggle');
  if(toggle){toggle.classList.toggle('hidden',upcoming.length<=limite);toggle.textContent=mostrarTodosCumpleanos?'Ver menos':'Ver todos';toggle.setAttribute('aria-expanded',String(mostrarTodosCumpleanos));}
  if(!upcoming.length){
    el.innerHTML = '<div class="card empty-birthday">No hay cumpleaños en los próximos 15 días.</div>';
    return;
  }
  el.innerHTML = (mostrarTodosCumpleanos ? upcoming : upcoming.slice(0,limite)).map(p => {
    const d = p.nextBirthday.getDate();
    const m = months[p.nextBirthday.getMonth()];
    const badge = p.daysLeft === 0 ? 'Hoy' : p.daysLeft === 1 ? 'Mañana' : 'En ' + p.daysLeft + ' días';
    return `
      <div class="birthday-card birthday-compact card">
        <div class="birthday-compact-date"><strong>${String(d).padStart(2,'0')}</strong> ${m}</div>
        <div class="birthday-compact-name" title="${esc(p.name)}">${esc(p.name)}</div>
        <div class="birthday-compact-badge">${badge}</div>
        <button class="btn light birthday-compact-button" type="button" onclick="viewPatient(${esc(JSON.stringify(String(p.dni)))})">Ver ficha</button>
      </div>
    `;
  }).join('');
}


let selectedStaff = null;

/*
  Especialistas:
  La fuente de verdad es Google Sheets.
  El frontend recibe los registros a través de:
  GitHub Pages → Cloudflare Worker → Apps Script → Google Sheets.
*/
let specialists = [];
let specialistsLoaded = false;
let specialistsLoadingPromise = null;

async function cargarEspecialistasDesdeApi({ force = false } = {}) {
  if (specialistsLoaded && !force) {
    return specialists;
  }

  if (specialistsLoadingPromise && !force) {
    return specialistsLoadingPromise;
  }

  specialistsLoadingPromise = (async () => {
    const resultado = await enviarApi('listarEspecialistas');

    const registros = Array.isArray(resultado?.especialistas)
      ? resultado.especialistas
      : [];

    specialists = registros.map(item => ({
      id: String(item.idEspecialista || '').trim(),
      name: String(item.nombre || '').trim(),
      specialty: String(item.especialidad || '').trim(),
      active: String(item.estado || '').trim().toLowerCase() === 'activo'
    }));

    specialistsLoaded = true;

    renderStaffOptions();
    renderAppointmentSpecialists();
    renderSpecialistsSettings();

    return specialists;
  })();

  try {
    return await specialistsLoadingPromise;
  } finally {
    specialistsLoadingPromise = null;
  }
}


let diagnostics = [
  { id: 1, name: 'Piel seca', category: 'Tipo de piel', active: true },
  { id: 2, name: 'Piel mixta', category: 'Tipo de piel', active: true },
  { id: 3, name: 'Rosácea', category: 'Condición', active: true },
  { id: 4, name: 'Manchas', category: 'Condición', active: true }
];

let treatmentsCatalog = [];
let productsCatalog = [];
let servicesCatalogLoaded = false;
let servicesCatalogPromise = null;
let promotionsLoaded = false;
let promotionsPromise = null;

function asegurarCatalogoServicios(){
  if(servicesCatalogLoaded) return Promise.resolve();
  if(!servicesCatalogPromise) servicesCatalogPromise=cargarCatalogoServicios().finally(()=>{servicesCatalogPromise=null});
  return servicesCatalogPromise;
}
function asegurarPromociones(){
  if(promotionsLoaded) return Promise.resolve();
  if(!promotionsPromise) promotionsPromise=cargarPromociones().finally(()=>{promotionsPromise=null});
  return promotionsPromise;
}
function actualizarCatalogoFicha(){
  document.querySelectorAll('#appointmentDetailContent .ficha-item').forEach(row=>{
    const select=row.querySelector('.item-name');
    const catalogo=row.dataset.tipo==='producto'?productsCatalog:treatmentsCatalog;
    catalogo.filter(x=>x.active).forEach(x=>{
      if([...select.options].some(o=>o.value===String(x.id))) return;
      const opcion=document.createElement('option'); opcion.value=String(x.id); opcion.textContent=x.name; select.appendChild(opcion);
    });
  });
}
async function cargarDatosSeccion(seccion){
  const tareas=seccion==='appointment' ? [cargarSedesDesdeApi, cargarMediosPagoDesdeApi, asegurarCatalogoServicios, asegurarPromociones] :
    seccion==='settings' ? [cargarSedesDesdeApi, cargarMediosPagoDesdeApi, cargarEstadosCitaDesdeApi, asegurarCatalogoServicios, asegurarPromociones] : [cargarEstadosCitaDesdeApi];
  const estado=seccion==='appointment' ? document.getElementById('appointmentLoadStatus') : null;
  if(estado) estado.textContent='Cargando datos para la atención…';
  const resultados=await Promise.allSettled(tareas.map(fn=>fn()));
  if(resultados.some(r=>r.status==='rejected')) {
    if(estado) estado.innerHTML='No se pudieron cargar algunos datos. <button type="button" class="btn light" onclick="cargarDatosSeccion(\'appointment\')">Reintentar</button>';
    else toast('No se pudieron cargar algunos datos. Vuelve a abrir la sección para reintentar.');
  } else if(estado) estado.textContent='';
}

async function cargarCatalogoServicios() {
  const resultado = await enviarApi('listarCatalogoServicios');
  treatmentsCatalog = resultado.catalogo.treatment;
  productsCatalog = resultado.catalogo.product;
  servicesCatalogLoaded = true;
  renderTreatmentsSettings();
  renderProductsSettings();
  renderTreatments();
  renderProducts();
}

let branchesCatalog = [];
let branchesLoaded = false;
let branchesLoadingPromise = null;

async function cargarSedesDesdeApi({ force = false } = {}) {
  if (branchesLoaded && !force) {
    return branchesCatalog;
  }

  if (branchesLoadingPromise && !force) {
    return branchesLoadingPromise;
  }

  branchesLoadingPromise = (async () => {
    const resultado = await enviarApi('listarSedes');

    if (!Array.isArray(resultado?.sedes)) throw new Error('No se pudo leer la lista de sedes.');
    const registros = resultado.sedes;

    branchesCatalog = registros.map(item => ({
      id: String(item.idSede || '').trim(),
      name: String(item.nombre || '').trim(),
      active: String(item.estado || '').trim().toLowerCase() === 'activo'
    }));

    branchesLoaded = true;

    renderPatientBranches();
    renderBranchSelectors();
    renderGeneralSettings();

    return branchesCatalog;
  })();

  try {
    return await branchesLoadingPromise;
  } finally {
    branchesLoadingPromise = null;
  }
}

function renderPatientBranches(){
  const container = document.getElementById('patientBranchChoices');
  const message = document.getElementById('patientBranchMessage');
  const retry = document.getElementById('patientBranchRetry');
  if(!container) return;
  const activeBranches = branchesCatalog.filter(s => s.active);
  container.replaceChildren();
  message.classList.toggle('hidden', activeBranches.length > 0);
  message.textContent = activeBranches.length ? '' : 'No hay sedes disponibles. Consulta al personal.';
  retry.classList.toggle('hidden', activeBranches.length > 0);
  activeBranches.forEach(s => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'patient-branch-button';
    button.textContent = s.name;
    button.setAttribute('aria-pressed', String(s.name === selectedPatientBranch));
    button.classList.toggle('selected', s.name === selectedPatientBranch);
    button.addEventListener('click', () => {
      selectedPatientBranch = s.name;
      document.getElementById('patientSaveError').classList.add('hidden');
      renderPatientBranches();
    });
    container.appendChild(button);
  });
}
async function retryPatientBranches(){
  const container = document.getElementById('patientBranchChoices');
  const message = document.getElementById('patientBranchMessage');
  const retry = document.getElementById('patientBranchRetry');
  container.textContent = 'Cargando sedes…';
  message.classList.add('hidden');
  retry.classList.add('hidden');
  try { await cargarSedesDesdeApi({ force: !branchesLoadingPromise }); }
  catch (error) {
    container.textContent = '';
    message.textContent = 'No se pudieron cargar las sedes. Revisa la conexión e inténtalo nuevamente.';
    message.classList.remove('hidden');
    retry.classList.remove('hidden');
  }
}

function renderBranchSelectors(){
  const activeBranches = branchesCatalog.filter(s => s.active);

  const appointment = document.getElementById('appointmentBranch');
  if(appointment){
    const previous = appointment.value;
    appointment.innerHTML = activeBranches
      .map(s => `<option value="${esc(s.name)}">${esc(s.name)}</option>`)
      .join('');

    if(activeBranches.some(s => s.name === previous)){
      appointment.value = previous;
    } else {
      const paciente=patients.find(p=>String(p.dni)===String(selectedPatientDni));
      if(paciente && activeBranches.some(s=>s.name===paciente.branch)) appointment.value=paciente.branch;
    }
  }

  const patientEdit = document.getElementById('editPatientBranch');
  if(patientEdit && patientEdit.tagName === 'SELECT'){
    const previous = patientEdit.value;
    patientEdit.innerHTML = activeBranches
      .map(s => `<option value="${esc(s.name)}">${esc(s.name)}</option>`)
      .join('');

    if(activeBranches.some(s => s.name === previous)){
      patientEdit.value = previous;
    }
  }
}
let paymentMethodsCatalog = [];
let paymentMethodsLoaded = false;
let paymentMethodsLoadingPromise = null;

async function cargarMediosPagoDesdeApi({ force = false } = {}) {
  if (paymentMethodsLoaded && !force) {
    return paymentMethodsCatalog;
  }

  if (paymentMethodsLoadingPromise && !force) {
    return paymentMethodsLoadingPromise;
  }

  paymentMethodsLoadingPromise = (async () => {
    const resultado = await enviarApi('listarMediosPago');

    const registros = Array.isArray(resultado?.mediosPago)
      ? resultado.mediosPago
      : [];

    paymentMethodsCatalog = registros.map(item => ({
      id: String(item.idMedioPago || '').trim(),
      name: String(item.nombre || '').trim(),
      active: String(item.estado || '').trim().toLowerCase() === 'activo'
    }));

    paymentMethodsLoaded = true;

    renderPaymentMethodsSettings();
    renderAppointmentPaymentMethods();

    return paymentMethodsCatalog;
  })();

  try {
    return await paymentMethodsLoadingPromise;
  } finally {
    paymentMethodsLoadingPromise = null;
  }
}

function renderPaymentMethodsSettings(){
  const payments = document.getElementById('paymentMethodsList');
  if(!payments) return;

  if(!paymentMethodsCatalog.length){
    payments.innerHTML =
      '<div class="empty">No hay medios de pago registrados.</div>';
    return;
  }

  payments.innerHTML = paymentMethodsCatalog.map(item => `
    <div class="settings-mini-row">
      <span>
        ${esc(item.name)}
        <small class="muted"> · ${item.active ? 'Activo' : 'Inactivo'}</small>
      </span>
      <button
        class="btn btn-inline-edit"
        type="button"
        onclick="openSimpleListModal('payment', '${String(item.id).replace(/'/g, "\'")}')">
        Editar
      </button>
    </div>
  `).join('');
}

function renderAppointmentPaymentMethods(){
  const select = document.getElementById('appointmentPayment');
  if(!select) return;

  const activeMethods = paymentMethodsCatalog.filter(item => item.active);
  const previous = select.value;

  select.innerHTML =
    '<option value="">Seleccionar</option>' +
    activeMethods
      .map(item =>
        `<option value="${esc(item.name)}">${esc(item.name)}</option>`
      )
      .join('');

  if(activeMethods.some(item => item.name === previous)){
    select.value = previous;
  }
}
let appointmentStatusesCatalog = [];
let appointmentStatusesLoaded = false;
let appointmentStatusesLoadingPromise = null;

async function cargarEstadosCitaDesdeApi({ force = false } = {}) {
  if (appointmentStatusesLoaded && !force) {
    return appointmentStatusesCatalog;
  }

  if (appointmentStatusesLoadingPromise && !force) {
    return appointmentStatusesLoadingPromise;
  }

  appointmentStatusesLoadingPromise = (async () => {
    const resultado = await enviarApi('listarEstadosCita');

    const registros = Array.isArray(resultado?.estadosCita)
      ? resultado.estadosCita
      : [];

    appointmentStatusesCatalog = registros.map(item => ({
      id: String(item.idEstadoCita || '').trim(),
      name: String(item.nombre || '').trim(),
      active: String(item.estado || '').trim().toLowerCase() === 'activo'
    }));

    appointmentStatusesLoaded = true;

    renderAppointmentStatusesSettings();
    renderAppointmentStatusOptions();

    return appointmentStatusesCatalog;
  })();

  try {
    return await appointmentStatusesLoadingPromise;
  } finally {
    appointmentStatusesLoadingPromise = null;
  }
}

function renderAppointmentStatusesSettings(){
  const statuses = document.getElementById('statusesList');
  if(!statuses) return;

  if(!appointmentStatusesCatalog.length){
    statuses.innerHTML =
      '<div class="empty">No hay estados de cita registrados.</div>';
    return;
  }

  statuses.innerHTML = appointmentStatusesCatalog.map(item => `
    <div class="settings-mini-row">
      <span>
        ${esc(item.name)}
        <small class="muted"> · ${item.active ? 'Activo' : 'Inactivo'}</small>
      </span>
      <button
        class="btn btn-inline-edit"
        type="button"
        onclick="openSimpleListModal('status', '${String(item.id).replace(/'/g, "\'")}')">
        Editar
      </button>
    </div>
  `).join('');
}

function renderAppointmentStatusOptions(){
  const activeStatuses = appointmentStatusesCatalog.filter(item => item.active);

  const possibleIds = [
    'appointmentStatus',
    'statusAppointment',
    'appointmentState'
  ];

  for(const id of possibleIds){
    const select = document.getElementById(id);
    if(!select) continue;

    const previous = select.value;

    select.innerHTML =
      '<option value="">Seleccionar</option>' +
      activeStatuses
        .map(item => `<option value="${esc(item.name)}">${esc(item.name)}</option>`)
        .join('');

    if(activeStatuses.some(item => item.name === previous)){
      select.value = previous;
    }
  }
}
let consentVersion = 'Consentimiento v1.0';
let consentText = 'He sido informado(a) sobre el procedimiento, sus posibles reacciones y cuidados posteriores. Acepto realizarme el tratamiento de forma voluntaria.';

let currentCatalogType = null;
let specialistEditId = null;
let catalogEditId = null;
let generalEditType = null;
let generalEditIndex = null;

function renderStaffOptions(){
  const box = document.getElementById('staffOptions');
  if(!box) return;

  const activeSpecialists = specialists.filter(s => s.active);

  if(!activeSpecialists.length){
    box.innerHTML = `
      <div class="muted" style="padding:12px 0">
        No hay especialistas activos disponibles.
      </div>`;
    return;
  }

  box.innerHTML = activeSpecialists.map(s =>
    `<button type="button" onclick="selectStaff('${String(s.name).replace(/'/g, "\'")}')">${esc(s.name)}</button>`
  ).join('');
}

async function showStaffSelector(){
  const modal = document.getElementById('staffSelector');
  const box = document.getElementById('staffOptions');

  modal?.classList.remove('hidden');

  if(box){
    box.innerHTML = `
      <div class="staff-loading" role="status"><span class="staff-spinner" aria-hidden="true"></span><span>Cargando especialistas…</span></div>`;
  }

  try{
    await cargarEspecialistasDesdeApi();
    renderStaffOptions();
  }catch(error){
    console.error('Error al cargar especialistas:', error);

    if(box){
      box.innerHTML = `
        <div class="staff-loading" role="status">No se pudieron cargar los especialistas.<button type="button" class="staff-retry" onclick="showStaffSelector()">Reintentar</button></div>`;
    }

    toast(
      error.message ||
      'No se pudieron cargar los especialistas.'
    );
  }
}

function closeStaffSelector(){
  document.getElementById('staffSelector')?.classList.add('hidden');
}

function selectStaff(name){
  selectedStaff = name;
  closeStaffSelector();
  showAdmin('home');
  cargarPacientesPersonal();
}

async function cargarPacientesPersonal(){
  const estado=document.getElementById('patientLoadStatus');
  if(!patientsLoaded && estado) {
    estado.textContent='Cargando pacientes…';
    const birthdays=document.getElementById('upcomingBirthdays');
    if(birthdays) birthdays.textContent='Cargando cumpleaños…';
  }
  try { await cargarPacientesDesdeApi(); if(estado) estado.innerHTML=''; }
  catch(error){
    if(estado) estado.innerHTML='No se pudieron cargar los pacientes. <button type="button" class="btn light" onclick="cargarPacientesPersonal()">Reintentar</button>';
    const birthdays=document.getElementById('upcomingBirthdays'); if(birthdays) birthdays.textContent='No se pudieron cargar los cumpleaños.';
  }
}

function renderAppointmentSpecialists(){
  const select = document.getElementById('appointmentSpecialist');
  if(!select) return;

  const activeSpecialists = specialists.filter(s => s.active);

  if(!activeSpecialists.length){
    select.innerHTML =
      '<option value="">Sin especialistas disponibles</option>';
    return;
  }

  select.innerHTML = activeSpecialists
    .map(s =>
      `<option value="${esc(s.id)}">${esc(s.name)}</option>`
    )
    .join('');
}

function renderSpecialistsSettings(){
  const list = document.getElementById('specialistsSettingsList');
  if(!list) return;

  if(!specialists.length){
    list.innerHTML =
      '<div class="empty">No hay especialistas registrados.</div>';
    return;
  }

  list.innerHTML = specialists.map(s => `
    <div class="settings-list__row">
      <div>${esc(s.name)}</div>
      <div>${esc(s.specialty || '—')}</div>
      <div><span class="status-pill">${s.active ? 'Activa' : 'Inactiva'}</span></div>
      <div>
        <button
          class="btn light"
          type="button"
          onclick="editSpecialist('${String(s.id).replace(/'/g, "\'")}')">
          Editar
        </button>
      </div>
    </div>
  `).join('');
}

function renderDiagnosticsSettings(){
  const list = document.getElementById('diagnosticsSettingsList');
  if(!list) return;
  list.innerHTML = diagnostics.map(d => `
    <div class="settings-list__row">
      <div>${d.name}</div>
      <div>${d.category}</div>
      <div><span class="status-pill">${d.active ? 'Activo' : 'Inactivo'}</span></div>
      <div><button class="btn light" type="button" onclick="openCatalogModal('diagnostic', ${d.id})">Editar</button></div>
    </div>
  `).join('');
}

function renderTreatmentsSettings(){
  const list = document.getElementById('treatmentsSettingsList');
  if(!list) return;
  list.innerHTML = treatmentsCatalog.map(t => `
    <div class="settings-list__row">
      <div>${esc(t.name)}</div>
      <div>S/${t.price}</div>
      <div><span class="status-pill">${t.active ? 'Activo' : 'Inactivo'}</span></div>
      <div><button class="btn light" type="button" onclick="openCatalogModal('treatment', ${t.id})">Editar</button></div>
    </div>
  `).join('');
}

function renderProductsSettings(){
  const list = document.getElementById('productsSettingsList');
  if(!list) return;
  list.innerHTML = productsCatalog.map(p => `
    <div class="settings-list__row">
      <div>${esc(p.name)}</div>
      <div>S/${p.price}</div>
      <div><span class="status-pill">${p.active ? 'Activo' : 'Inactivo'}</span></div>
      <div><button class="btn light" type="button" onclick="openCatalogModal('product', ${p.id})">Editar</button></div>
    </div>
  `).join('');
}

function renderAttentionDiagnostics(){
  const box = document.getElementById('attentionDiagnosticChips');
  if(!box) return;
  box.innerHTML = diagnostics
    .filter(d => d.active)
    .map(d => `<button class="chip${['Piel mixta','Manchas'].includes(d.name) ? ' active' : ''}" type="button">${d.name}</button>`)
    .join('');
}

function renderAttentionCatalogs(){
  const tSelect = document.getElementById('attentionTreatmentSelect');
  const pSelect = document.getElementById('attentionProductSelect');
  const tPrice = document.getElementById('attentionTreatmentPrice');
  const pPrice = document.getElementById('attentionProductPrice');

  if(tSelect){
    const activeT = treatmentsCatalog.filter(t => t.active);
    tSelect.innerHTML = activeT.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
    if(activeT.length && tPrice) tPrice.value = activeT[0].price;
    tSelect.onchange = function(){
      const selected = activeT.find(t => String(t.id) === this.value);
      if(selected && tPrice) tPrice.value = selected.price;
    };
  }

  if(pSelect){
    const activeP = productsCatalog.filter(p => p.active);
    pSelect.innerHTML = activeP.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    if(activeP.length && pPrice) pPrice.value = activeP[0].price;
    pSelect.onchange = function(){
      const selected = activeP.find(p => String(p.id) === this.value);
      if(selected && pPrice) pPrice.value = selected.price;
    };
  }
}

function renderGeneralSettings(){
  const branches = document.getElementById('branchesList');
  const payments = document.getElementById('paymentMethodsList');
  const statuses = document.getElementById('statusesList');
  const consentBox = document.getElementById('consentVersionBox');

  if(branches){
    branches.innerHTML = branchesCatalog.length
      ? branchesCatalog.map(item => `
          <div class="settings-mini-row">
            <span>
              ${esc(item.name)}
              <small class="muted"> · ${item.active ? 'Activa' : 'Inactiva'}</small>
            </span>
            <button
              class="btn btn-inline-edit"
              type="button"
              onclick="openSimpleListModal('branch', '${String(item.id).replace(/'/g, "\'")}')">
              Editar
            </button>
          </div>
        `).join('')
      : '<div class="empty">No hay sedes registradas.</div>';
  }

  if(payments){
    renderPaymentMethodsSettings();
  }

  if(statuses){
    renderAppointmentStatusesSettings();
  }

  if(consentBox){
    consentBox.textContent = 'Versión actual: ' + consentVersion;
  }
}

function showGeneralSaved(){
  alert('Configuración general guardada correctamente.');
}


function asegurarGeneralStatusField(){
  const modal = document.getElementById('generalItemModal');
  const input = document.getElementById('generalModalInput');

  if(!modal || !input) return null;

  let wrap = document.getElementById('generalStatusWrap');
  let select = document.getElementById('generalStatus');

  if(!wrap){
    wrap = document.createElement('div');
    wrap.id = 'generalStatusWrap';
    wrap.style.marginTop = '14px';

    const label = document.createElement('label');
    label.textContent = 'ESTADO';
    label.style.display = 'block';
    label.style.marginBottom = '8px';

    select = document.createElement('select');
    select.id = 'generalStatus';
    select.innerHTML = `
      <option value="active">Activo</option>
      <option value="inactive">Inactivo</option>
    `;
    select.style.width = '100%';

    wrap.appendChild(label);
    wrap.appendChild(select);

    // Insertarlo inmediatamente después del input, dentro del mismo modal.
    // Antes se insertaba después del contenedor padre y podía quedar fuera
    // de la tarjeta visible del modal.
    input.insertAdjacentElement('afterend', wrap);
  }

  return {
    wrap,
    select: document.getElementById('generalStatus')
  };
}

function openSimpleListModal(type, index = null){
  generalEditType = type;
  generalEditIndex = index;

  const branchItem =
    type === 'branch' && index !== null
      ? branchesCatalog.find(s => String(s.id) === String(index))
      : null;

  const paymentItem =
    type === 'payment' && index !== null
      ? paymentMethodsCatalog.find(p => String(p.id) === String(index))
      : null;

  const statusItem =
    type === 'status' && index !== null
      ? appointmentStatusesCatalog.find(s => String(s.id) === String(index))
      : null;

  const cfg = {
    branch: {
      title: index === null ? 'Nueva sede' : 'Editar sede',
      label: 'SEDE',
      placeholder: 'Ej. Sede 3'
    },
    payment: {
      title: index === null ? 'Nuevo medio de pago' : 'Editar medio de pago',
      label: 'MEDIO DE PAGO',
      placeholder: 'Ej. Transferencia'
    },
    status: {
      title: index === null ? 'Nuevo estado de cita' : 'Editar estado de cita',
      label: 'ESTADO DE CITA',
      placeholder: 'Ej. Reprogramada'
    }
  }[type];

  document.getElementById('generalModalTitle').textContent = cfg.title;
  document.getElementById('generalModalLabel').textContent = cfg.label;

  const input = document.getElementById('generalModalInput');
  input.placeholder = cfg.placeholder;

  if(type === 'branch'){
    input.value = branchItem?.name || '';
  }else if(type === 'payment'){
    input.value = paymentItem?.name || '';
  }else if(type === 'status'){
    input.value = statusItem?.name || '';
  }

  const statusField = asegurarGeneralStatusField();

  if(statusField){
    const usesStatus =
      type === 'branch' ||
      type === 'payment' ||
      type === 'status';

    statusField.wrap.style.display = usesStatus ? '' : 'none';

    if(usesStatus){
      const currentActive =
        type === 'branch'
          ? (branchItem?.active ?? true)
          : type === 'payment'
            ? (paymentItem?.active ?? true)
            : (statusItem?.active ?? true);

      statusField.select.value =
        currentActive
          ? 'active'
          : 'inactive';
    }
  }

  document.getElementById('generalItemModal').classList.remove('hidden');
  setTimeout(() => input.focus(), 0);
}

function closeSimpleListModal(){
  document.getElementById('generalItemModal')?.classList.add('hidden');
}

async function saveSimpleListItem(){
  const input = document.getElementById('generalModalInput');
  const value = String(input?.value || '').trim();

  if(!value){
    alert('Completa el dato.');
    input?.focus();
    return;
  }

  const estadoSeleccionado =
    document.getElementById('generalStatus')?.value === 'inactive'
      ? 'Inactivo'
      : 'Activo';

  if(generalEditType === 'branch'){
    const existing =
      generalEditIndex !== null && generalEditIndex !== undefined
        ? branchesCatalog.find(
            s => String(s.id) === String(generalEditIndex)
          )
        : null;

    const sedeApi = {
      idSede: existing?.id || '',
      nombre: value,
      estado: estadoSeleccionado
    };

    try{
      await enviarApi('guardarSede', { sede: sedeApi });
      await cargarSedesDesdeApi({ force: true });

      generalEditIndex = null;
      closeSimpleListModal();

      toast(
        sedeApi.idSede
          ? 'Sede actualizada correctamente.'
          : 'Sede registrada correctamente.'
      );
    }catch(error){
      console.error('Error al guardar sede:', error);
      toast(error.message || 'No se pudo guardar la sede.');
    }

    return;
  }

  if(generalEditType === 'payment'){
    const existing =
      generalEditIndex !== null && generalEditIndex !== undefined
        ? paymentMethodsCatalog.find(
            p => String(p.id) === String(generalEditIndex)
          )
        : null;

    const medioPagoApi = {
      idMedioPago: existing?.id || '',
      nombre: value,
      estado: estadoSeleccionado
    };

    try{
      await enviarApi(
        'guardarMedioPago',
        { medioPago: medioPagoApi }
      );

      await cargarMediosPagoDesdeApi({
        force: true
      });

      generalEditIndex = null;
      closeSimpleListModal();

      toast(
        medioPagoApi.idMedioPago
          ? 'Medio de pago actualizado correctamente.'
          : 'Medio de pago registrado correctamente.'
      );
    }catch(error){
      console.error(
        'Error al guardar medio de pago:',
        error
      );

      toast(
        error.message ||
        'No se pudo guardar el medio de pago.'
      );
    }

    return;
  }

  if(generalEditType === 'status'){
    const existing =
      generalEditIndex !== null && generalEditIndex !== undefined
        ? appointmentStatusesCatalog.find(
            s => String(s.id) === String(generalEditIndex)
          )
        : null;

    const estadoCitaApi = {
      idEstadoCita: existing?.id || '',
      nombre: value,
      estado: estadoSeleccionado
    };

    try{
      await enviarApi(
        'guardarEstadoCita',
        { estadoCita: estadoCitaApi }
      );

      await cargarEstadosCitaDesdeApi({
        force: true
      });

      generalEditIndex = null;
      closeSimpleListModal();

      toast(
        estadoCitaApi.idEstadoCita
          ? 'Estado de cita actualizado correctamente.'
          : 'Estado de cita registrado correctamente.'
      );
    }catch(error){
      console.error(
        'Error al guardar estado de cita:',
        error
      );

      toast(
        error.message ||
        'No se pudo guardar el estado de cita.'
      );
    }

    return;
  }
}

function openConsentModal(){
  document.getElementById('consentVersionInput').value = consentVersion;
  document.getElementById('consentTextInput').value = consentText;
  document.getElementById('consentModal').classList.remove('hidden');
}

function closeConsentModal(){
  document.getElementById('consentModal')?.classList.add('hidden');
}

async function cargarPromociones() {
  const resultado = await enviarApi('listarPromociones');
  promotions = Array.isArray(resultado.promociones) ? resultado.promociones : [];
  promotionsLoaded = true;
  renderPromotions();
}

function renderPromotions() {
  const list = document.getElementById('promotionsList');
  list.innerHTML = promotions.length ? promotions.map(p => `
    <div class="settings-mini-row"><span>${esc(p.nombre)} · ${p.tipo === 'porcentaje' ? esc(p.valor) + '%' : 'S/ ' + Number(p.valor).toFixed(2)}
    <small class="muted"> · ${p.activa ? 'Activa' : 'Inactiva'}</small></span>
    <button type="button" class="btn btn-inline-edit" onclick="openPromotionModal(${esc(JSON.stringify(String(p.id)))})">Editar</button></div>`).join('')
    : '<div class="empty">No hay promociones registradas.</div>';
  const select = document.getElementById('discountMode');
  const previous = select.value;
  select.innerHTML = '<option value="none">Sin descuento</option><option value="monto">Monto fijo</option><option value="porcentaje">Porcentaje</option>' +
    promotions.filter(p => p.activa).map(p =>
      `<option value="promo:${esc(p.id)}">${esc(p.nombre)} · ${p.tipo === 'porcentaje' ? esc(p.valor) + '%' : 'S/ ' + Number(p.valor).toFixed(2)}</option>`).join('');
  select.value = [...select.options].some(option => option.value === previous) ? previous : 'none';
  if (select.value !== previous) changeDiscountMode();
}

function openPromotionModal(id = null) {
  const promotion = promotions.find(p => String(p.id) === String(id));
  promotionRequestId = id || 'PR-' + Date.now() + '-' + Math.floor(Math.random() * 1000000);
  document.getElementById('promotionTitle').textContent = id ? 'Editar promoción' : 'Nueva promoción';
  document.getElementById('promotionName').value = promotion?.nombre || '';
  document.getElementById('promotionType').value = promotion?.tipo || 'porcentaje';
  document.getElementById('promotionValue').value = promotion?.valor ?? '';
  document.getElementById('promotionStatus').value = promotion?.activa === false ? 'inactive' : 'active';
  updatePromotionValueLabel();
  document.getElementById('promotionModal').classList.remove('hidden');
}

function closePromotionModal() {
  document.getElementById('promotionModal').classList.add('hidden');
}

function updatePromotionValueLabel() {
  document.getElementById('promotionValueLabel').textContent =
    document.getElementById('promotionType').value === 'porcentaje' ? 'DESCUENTO (%)' : 'DESCUENTO (S/)';
}

async function savePromotion() {
  const nombre = document.getElementById('promotionName').value.trim();
  const tipo = document.getElementById('promotionType').value;
  const input = document.getElementById('promotionValue').value;
  const valor = Number(input);
  if (!nombre || input === '' || !Number.isFinite(valor) || valor < 0 || (tipo === 'porcentaje' && valor > 100)) {
    toast('Ingresa un nombre y un descuento válido.');
    return;
  }
  const button = document.getElementById('savePromotionButton');
  if (button.disabled) return;
  button.disabled = true;
  try {
    await enviarApi('guardarPromocion', { promocion: {
      id: promotionRequestId, nombre, tipo, valor,
      activa: document.getElementById('promotionStatus').value === 'active'
    } });
    await cargarPromociones();
    closePromotionModal();
    toast('Promoción guardada correctamente.');
  } catch (error) {
    toast(error.message || 'No se pudo guardar la promoción.');
  } finally {
    button.disabled = false;
  }
}

function saveConsent(){
  const version = String(document.getElementById('consentVersionInput')?.value || '').trim();
  const text = String(document.getElementById('consentTextInput')?.value || '').trim();
  if(!version || !text){
    alert('Completa la versión y el texto del consentimiento.');
    return;
  }
  consentVersion = version;
  consentText = text;
  renderGeneralSettings();
  closeConsentModal();
}

let pendingCatalogId = null;

function openCatalogModal(type, id = null){
  currentCatalogType = type;
  catalogEditId = id;
  pendingCatalogId = id || Date.now() * 1000 + Math.floor(Math.random() * 1000);
  const title = document.getElementById('catalogModalTitle');
  const eyebrow = document.getElementById('catalogModalEyebrow');
  const nameLabel = document.getElementById('catalogNameLabel');
  const field2Label = document.getElementById('catalogField2Label');
  const nameInput = document.getElementById('catalogName');
  const field2Input = document.getElementById('catalogField2');
  const statusInput = document.getElementById('catalogStatus');
  const modal = document.getElementById('catalogItemModal');

  const config = {
    diagnostic: { eyebrow: 'EVALUACIÓN', title: id ? 'Editar diagnóstico' : 'Nuevo diagnóstico', label1: 'DIAGNÓSTICO', label2: 'CATEGORÍA', placeholder1: 'Ej. Acné hormonal', placeholder2: 'Ej. Condición', source: diagnostics },
    treatment: { eyebrow: 'SERVICIOS', title: id ? 'Editar tratamiento' : 'Nuevo tratamiento', label1: 'TRATAMIENTO', label2: 'PRECIO', placeholder1: 'Ej. Dermaplaning', placeholder2: 'Ej. 120', source: treatmentsCatalog },
    product: { eyebrow: 'VENTA', title: id ? 'Editar producto' : 'Nuevo producto', label1: 'PRODUCTO', label2: 'PRECIO', placeholder1: 'Ej. Gel limpiador', placeholder2: 'Ej. 55', source: productsCatalog }
  }[type];

  eyebrow.textContent = config.eyebrow;
  title.textContent = config.title;
  nameLabel.textContent = config.label1;
  field2Label.textContent = config.label2;
  nameInput.placeholder = config.placeholder1;
  field2Input.placeholder = config.placeholder2;

  if(id){
    const item = config.source.find(x => x.id === id);
    nameInput.value = item?.name || '';
    field2Input.value = type === 'diagnostic' ? (item?.category || '') : (item?.price ?? '');
    statusInput.value = item?.active ? 'active' : 'inactive';
  } else {
    nameInput.value = '';
    field2Input.value = '';
    statusInput.value = 'active';
  }

  modal.classList.remove('hidden');
  setTimeout(() => nameInput.focus(), 0);
}

function closeCatalogModal(){
  document.getElementById('catalogItemModal')?.classList.add('hidden');
}

async function saveCatalogItem(){
  const name = String(document.getElementById('catalogName')?.value || '').trim();
  const field2 = String(document.getElementById('catalogField2')?.value || '').trim();
  const active = document.getElementById('catalogStatus')?.value === 'active';

  if(!name){
    alert('Completa el nombre del registro.');
    document.getElementById('catalogName')?.focus();
    return;
  }

  if(currentCatalogType === 'treatment' || currentCatalogType === 'product'){
    if(!servicesCatalogLoaded){
      try {
        await cargarCatalogoServicios();
      } catch(error) {
        toast(error.message || 'No se pudo cargar el catálogo. Inténtalo de nuevo.');
        return;
      }
    }
    const price = Number(field2);
    if(field2 === '' || !Number.isFinite(price) || price < 0){
      alert('Ingresa un precio válido.');
      return;
    }
    const item = {
      id: pendingCatalogId,
      name, price, active,
      isNew: !catalogEditId
    };
    const button = document.querySelector('#catalogItemModal button[onclick="saveCatalogItem()"]');
    if(button?.disabled) return;
    if(button) button.disabled = true;
    try {
      await enviarApi('guardarCatalogoServicio', { tipo: currentCatalogType, item });
      await cargarCatalogoServicios();
      catalogEditId = null;
      closeCatalogModal();
      toast('Registro guardado correctamente.');
    } catch(error) {
      toast(error.message || 'No se pudo guardar el registro.');
    } finally {
      if(button) button.disabled = false;
    }
    return;
  }

  if(currentCatalogType === 'diagnostic'){
    if(catalogEditId){
      const item = diagnostics.find(x => x.id === catalogEditId);
      if(item){
        item.name = name;
        item.category = field2 || 'General';
        item.active = active;
      }
    }else{
      diagnostics.push({
        id: diagnostics.length ? Math.max(...diagnostics.map(x => x.id)) + 1 : 1,
        name,
        category: field2 || 'General',
        active
      });
    }
    renderDiagnosticsSettings();
    renderAttentionDiagnostics();
  }

  if(currentCatalogType === 'treatment'){
    const price = Number(field2 || 0);
    if(!price){
      alert('Ingresa un precio válido para el tratamiento.');
      document.getElementById('catalogField2')?.focus();
      return;
    }
    if(catalogEditId){
      const item = treatmentsCatalog.find(x => x.id === catalogEditId);
      if(item){
        item.name = name;
        item.price = price;
        item.active = active;
      }
    }else{
      treatmentsCatalog.push({
        id: treatmentsCatalog.length ? Math.max(...treatmentsCatalog.map(x => x.id)) + 1 : 1,
        name,
        price,
        active
      });
    }
    renderTreatmentsSettings();
    renderAttentionCatalogs();
  }

  if(currentCatalogType === 'product'){
    const price = Number(field2 || 0);
    if(!price){
      alert('Ingresa un precio válido para el producto.');
      document.getElementById('catalogField2')?.focus();
      return;
    }
    if(catalogEditId){
      const item = productsCatalog.find(x => x.id === catalogEditId);
      if(item){
        item.name = name;
        item.price = price;
        item.active = active;
      }
    }else{
      productsCatalog.push({
        id: productsCatalog.length ? Math.max(...productsCatalog.map(x => x.id)) + 1 : 1,
        name,
        price,
        active
      });
    }
    renderProductsSettings();
    renderAttentionCatalogs();
  }

  catalogEditId = null;
  closeCatalogModal();
}

function openAddSpecialistModal(id = null){
  specialistEditId = id;
  const modal = document.getElementById('addSpecialistModal');
  if(!modal) return;
  const nameInput = document.getElementById('newSpecialistName');
  const specInput = document.getElementById('newSpecialistSpecialty');
  const statusInput = document.getElementById('newSpecialistStatus');
  const title = modal.querySelector('h3');

  if(id){
    const item = specialists.find(s => String(s.id) === String(id));
    title.textContent = 'Editar especialista';
    nameInput.value = item?.name || '';
    specInput.value = item?.specialty || '';
    statusInput.value = item?.active ? 'active' : 'inactive';
  }else{
    title.textContent = 'Nueva especialista';
    nameInput.value = '';
    specInput.value = '';
    statusInput.value = 'active';
  }

  modal.classList.remove('hidden');
  setTimeout(() => nameInput?.focus(), 0);
}

function closeAddSpecialistModal(){
  document.getElementById('addSpecialistModal')?.classList.add('hidden');
}

async function saveSpecialist(){
  const name = String(
    document.getElementById('newSpecialistName')?.value || ''
  ).trim();

  const specialty = String(
    document.getElementById('newSpecialistSpecialty')?.value || ''
  ).trim();

  const active =
    document.getElementById('newSpecialistStatus')?.value === 'active';

  if(!name){
    alert('Ingresa el nombre de la especialista.');
    document.getElementById('newSpecialistName')?.focus();
    return;
  }

  if(!specialty){
    alert('Ingresa la especialidad.');
    document.getElementById('newSpecialistSpecialty')?.focus();
    return;
  }

  const especialistaApi = {
    idEspecialista:
      specialistEditId
        ? String(specialistEditId)
        : '',

    nombre:
      name,

    especialidad:
      specialty,

    estado:
      active
        ? 'Activo'
        : 'Inactivo'
  };

  try{
    await enviarApi(
      'guardarEspecialista',
      {
        especialista:
          especialistaApi
      }
    );

    // Google Sheets es la fuente de verdad.
    // Se recarga el catálogo completo después de crear o editar.
    await cargarEspecialistasDesdeApi({
      force: true
    });

    specialistEditId = null;

    closeAddSpecialistModal();

    toast(
      especialistaApi.idEspecialista
        ? 'Especialista actualizado correctamente.'
        : 'Especialista registrado correctamente.'
    );

  }catch(error){
    console.error(
      'Error al guardar especialista:',
      error
    );

    toast(
      error.message ||
      'No se pudo guardar la especialista.'
    );
  }
}

function editSpecialist(id){
  openAddSpecialistModal(id);
}

renderTreatments();
renderProducts();
calcTotal();
updatePatient();
renderUpcomingBirthdays();
window.matchMedia('(max-width: 600px)').addEventListener('change',renderUpcomingBirthdays);
window.matchMedia('(max-width: 1100px)').addEventListener('change',renderUpcomingBirthdays);
renderAppointmentSpecialists();
renderSpecialistsSettings();
renderDiagnosticsSettings();
renderTreatmentsSettings();
renderProductsSettings();
renderAttentionDiagnostics();
renderAttentionCatalogs();
renderGeneralSettings();
prepararCalendarios();
showAdmin('home');
goLanding();

setInterval(actualizarFechaActual, 60000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) actualizarFechaActual();
});


 window.scrollTo({top:0,left:0,behavior:'auto'});
}
function hideAll(){['landing','patient','admin'].forEach(id=>document.getElementById(id).classList.add('hidden'))}
const APP_CONFIG = Object.freeze({
  // El frontend se comunica únicamente con el proxy de Cloudflare.
  API_URL: 'https://luna-estetica-api.chateurban.workers.dev',
  API_TIMEOUT_MS: 15000
});

async function enviarApi(accion, datos = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    APP_CONFIG.API_TIMEOUT_MS
  );

  try {
    const respuesta = await fetch(APP_CONFIG.API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        accion,
        ...datos
      }),
      signal: controller.signal
    });

    let resultado = null;

    try {
      resultado = await respuesta.json();
    } catch {
      throw new Error(
        'El servidor respondió con un formato inválido.'
      );
    }

    if (!respuesta.ok || !resultado?.ok) {
      throw new Error(
        resultado?.mensaje ||
        'La operación no pudo completarse.'
      );
    }

    return resultado;

  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(
        'La comunicación con el servidor excedió el tiempo de espera.'
      );
    }

    throw error;

  } finally {
    clearTimeout(timeoutId);
  }
}

function componentesFechaLima(fecha = new Date()) {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', hourCycle: 'h23'
  }).formatToParts(fecha);
  return Object.fromEntries(partes.map(parte => [parte.type, parte.value]));
}

function hoyEnLima() {
  const partes = componentesFechaLima();
  return new Date(Number(partes.year), Number(partes.month) - 1, Number(partes.day));
}

function fechaCalendarioValida(anio, mes, dia) {
  const fecha = new Date(anio, mes - 1, dia);
  return fecha.getFullYear() === anio && fecha.getMonth() === mes - 1 && fecha.getDate() === dia;
}

function normalizarFechaApi(valor) {
  if (!valor) return '';

  const texto = String(valor);

  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return texto;
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(texto)) {
    return texto.slice(0, 10);
  }
  const fecha = new Date(texto);
  if (Number.isNaN(fecha.getTime())) return '';
  const partes = componentesFechaLima(fecha);
  return `${partes.year}-${partes.month}-${partes.day}`;
}


function calcularEdadDesdeIso(fechaIso) {
  if (!fechaIso) return '';

  const partes = fechaIso.split('-').map(Number);

  if (partes.length !== 3 || partes.some(Number.isNaN)) {
    return '';
  }

  const [anio, mes, dia] = partes;
  if (!fechaCalendarioValida(anio, mes, dia)) return '';
  const hoy = hoyEnLima();

  let edad = hoy.getFullYear() - anio;

  const cumplio =
    (hoy.getMonth() + 1 > mes) ||
    (
      hoy.getMonth() + 1 === mes &&
      hoy.getDate() >= dia
    );

  if (!cumplio) edad--;

  return edad >= 0 ? `${edad} años` : '';
}


function formatearCelularUI(valor) {
  const celular = String(valor || '').replace(/\D/g, '');

  if (celular.length !== 9) {
    return String(valor || '');
  }

  return `${celular.slice(0, 3)} ${celular.slice(3, 6)} ${celular.slice(6)}`;
}


function mapearPacienteApi(item) {
  const fechaNacimiento =
    normalizarFechaApi(item.fechaNacimiento);
  const atenciones = ordenarAtenciones(item.atenciones);

  return {
    idPaciente:
      String(item.idPaciente || '').trim(),

    revisionEdicion:
      String(item.revisionEdicion || ''),

    datosEditables: {
      nombre: String(item.nombre || '').trim(),
      apellido: String(item.apellido || '').trim(),
      dni: String(item.dni || '').trim(),
      celular: String(item.celular || '').trim(),
      distrito: String(item.distrito || '').trim(),
      ocupacion: String(item.ocupacion || '').trim(),
      sede: String(item.sede || '').trim(),
      comoNosConocio: String(item.comoNosConocio || '').trim(),
      alergiasEnfermedades: String(item.alergiasEnfermedades || '').trim()
    },

    name:
      `${item.nombre || ''} ${item.apellido || ''}`.trim(),

    firstName:
      String(item.nombre || '').trim(),

    lastName:
      String(item.apellido || '').trim(),

    dni:
      String(item.dni || '').trim(),

    cell:
      formatearCelularUI(item.celular),

    age:
      calcularEdadDesdeIso(fechaNacimiento),

    last:
      atenciones.length ? (atenciones[0].date ? formatDisplayDateShort(atenciones[0].date) : 'Atención registrada') : 'Sin atenciones',

    birthDate:
      fechaNacimiento,

    district:
      String(item.distrito || '').trim() || 'No indicado',

    occupation:
      String(item.ocupacion || '').trim() || 'No indicado',

    branch:
      String(item.sede || '').trim() || 'No indicada',

    referral:
      String(item.comoNosConocio || '').trim() || 'No indicado',

    allergy:
      String(item.alergiasEnfermedades || '').trim() ||
      'Sin información registrada.',

    previousFaceProcedure:
      String(item.intervencionPrevia || '').trim() || 'No indicado',

    previousFaceProcedureDetails:
      String(item.detalleIntervencion || '').trim(),

    firstFacialCleaning:
      String(item.primeraLimpiezaFacial || '').trim() || 'No indicado',

    consentAccepted:
      item.consentimientoAceptado === true,

    consentVersion:
      String(item.versionConsentimiento || '').trim(),

    fechaRegistro:
      item.fechaRegistro || null,

    estado:
      String(item.estado || '').trim(),

    hasAttention:
      atenciones.length > 0,

    appointments:
      atenciones
  };
}


async function cargarPacientesDesdeApi({ force = false } = {}) {
  if (patientsLoaded && !force) {
    return patients;
  }

  if (patientsLoadingPromise && !force) {
    return patientsLoadingPromise;
  }

  patientsLoadingPromise = (async () => {
    const version = patientsDataVersion;
    const resultado = await enviarApi('listarPacientes');
    if (version !== patientsDataVersion) return patients;

    const registros = Array.isArray(resultado?.pacientes)
      ? resultado.pacientes
      : [];

    patients = registros
      .filter(item =>
        String(item.estado || '').trim().toLowerCase() !== 'inactivo'
      )
      .map(mapearPacienteApi)
      .sort((a, b) => {
        const fa = new Date(a.fechaRegistro || 0).getTime();
        const fb = new Date(b.fechaRegistro || 0).getTime();
        return fb - fa;
      });

    patientsLoaded = true;
    refreshPatientLists();

    return patients;
  })();

  try {
    return await patientsLoadingPromise;
  } finally {
    patientsLoadingPromise = null;
  }
}

let selectedPatientBranch = '';

function showPatient(branch=''){
 selectedPatientBranch = branch || '';

 resetPatientForm();
 hideAll();
 document.getElementById('patient').classList.remove('hidden');
 if(branchesLoaded) renderPatientBranches();
 else retryPatientBranches();
 window.scrollTo({top:0,left:0,behavior:'auto'});
}

function resetPatientForm(){
  pStep = 1;
  const saveError = document.getElementById('patientSaveError');
  saveError.textContent = '';
  saveError.classList.add('hidden');

  ['patientName','patientLastName','dni','cel','patientOccupation','patientAllergy'].forEach(id=>{
    const el=document.getElementById(id);
    if(el) el.value='';
  });

  ['patientDistrict','birthDay','birthMonth','birthYear'].forEach(id=>{
    const el=document.getElementById(id);
    if(el) el.value='';
  });

  document.getElementById('ageField').value='';
  document.getElementById('consent').checked=false;

  const otherDistrictWrap=document.getElementById('otherDistrictWrap');
  const otherDistrict=document.getElementById('otherDistrict');
  if(otherDistrictWrap) otherDistrictWrap.classList.add('hidden');
  if(otherDistrict) otherDistrict.value='';

  [...document.querySelectorAll('#referralChips .chip')].forEach(b=>b.classList.remove('active'));

  const prevGroup=document.querySelector('.binary-options[data-group="previousFaceProcedure"]');
  if(prevGroup){
    prevGroup.querySelectorAll('.binary-option').forEach(b=>b.classList.toggle('active', b.dataset.value==='No'));
  }
  const previousWrap=document.getElementById('previousFaceProcedureDetailsWrap');
  const previousInput=document.getElementById('previousFaceProcedureDetails');
  if(previousWrap){
    previousWrap.classList.add('hidden');
    previousWrap.style.display='none';
  }
  if(previousInput) previousInput.value='';

  const firstGroup=document.querySelector('.binary-options[data-group="firstFacialCleaning"]');
  if(firstGroup){
    firstGroup.querySelectorAll('.binary-option').forEach(b=>b.classList.toggle('active', b.dataset.value==='Sí'));
  }
  const other=document.getElementById('otherReferral');
  if(other){
    other.classList.add('hidden');
    const otherInput=other.querySelector('input');
    if(otherInput) otherInput.value='';
  }

  updatePatient();
}
function selectBinaryOption(button){
  const group=button.closest('.binary-options');
  if(!group) return;
  group.querySelectorAll('.binary-option').forEach(b=>b.classList.remove('active'));
  button.classList.add('active');

  const groupName = group.dataset.group;
  if(groupName === 'previousFaceProcedure'){
    const wrap = document.getElementById('previousFaceProcedureDetailsWrap');
    const input = document.getElementById('previousFaceProcedureDetails');
    const isYes = button.dataset.value === 'Sí';

    if(wrap){
      if(isYes){
        wrap.classList.remove('hidden');
        wrap.style.display = '';
      } else {
        wrap.classList.add('hidden');
        wrap.style.display = 'none';
      }
    }
    if(!isYes && input) input.value = '';
    if(isYes) setTimeout(()=>input?.focus(), 0);
  }
}

function getBinaryValue(groupName){
  return document.querySelector(`.binary-options[data-group="${groupName}"] .binary-option.active`)?.dataset.value || '';
}

function toggleOtherDistrict(){
  const select=document.getElementById('patientDistrict');
  const wrap=document.getElementById('otherDistrictWrap');
  const input=document.getElementById('otherDistrict');
  const isOther=select?.value==='Otros';
  if(wrap) wrap.classList.toggle('hidden', !isOther);
  if(!isOther && input) input.value='';
  if(isOther) setTimeout(()=>input?.focus(),0);
}

function toggleTabletMenu(){
  const nav=document.querySelector('.sidebar .nav');
  const btn=document.getElementById('tabletMenuBtn');
  if(!nav || !btn) return;
  const open=nav.classList.toggle('tablet-open');
  btn.classList.toggle('open',open);
  btn.setAttribute('aria-expanded',open ? 'true' : 'false');
}

function closeTabletMenu(){
  const nav=document.querySelector('.sidebar .nav');
  const btn=document.getElementById('tabletMenuBtn');
  if(nav) nav.classList.remove('tablet-open');
  if(btn){
    btn.classList.remove('open');
    btn.setAttribute('aria-expanded','false');
  }
}

function openMobileMore(){
  const menu=document.getElementById('mobileMoreMenu');
  if(!menu) return;
  menu.classList.remove('hidden');
  menu.setAttribute('aria-hidden','false');
  document.body.style.overflow='hidden';
}
function closeMobileMore(){
  const menu=document.getElementById('mobileMoreMenu');
  if(!menu) return;
  menu.classList.add('hidden');
  menu.setAttribute('aria-hidden','true');
  document.body.style.overflow='';
}

let fechaActualMostrada = '';

function actualizarFechaActual() {
  const ahora = new Date();
  const fecha = new Intl.DateTimeFormat('es-PE', {
    timeZone: 'America/Lima', weekday: 'long', day: 'numeric', month: 'long'
  }).format(ahora);
  const fechaVisible = fecha.charAt(0).toLocaleUpperCase('es-PE') + fecha.slice(1);
  const hora = Number(componentesFechaLima(ahora).hour);
  const saludo = hora >= 5 && hora < 12 ? 'Buenos días' :
    hora >= 12 && hora < 19 ? 'Buenas tardes' : 'Buenas noches';
  document.getElementById('homeGreeting').textContent = saludo;
  document.getElementById('homeCurrentDate').textContent = fechaVisible;
  document.getElementById('agendaCurrentDate').textContent = fechaVisible;
  const partes = componentesFechaLima(ahora);
  const fechaActual = `${partes.year}-${partes.month}-${partes.day}`;
  if (fechaActualMostrada && fechaActualMostrada !== fechaActual) {
    if (fechaActualMostrada.slice(0, 4) !== partes.year) actualizarAniosNacimiento();
    patients.forEach(p => { p.age = calcularEdadDesdeIso(p.birthDate); });
    refreshPatientLists();
    if (!document.getElementById('profile').classList.contains('hidden')) renderSelectedPatientProfile();
  }
  fechaActualMostrada = fechaActual;
}

function showAdmin(page='home'){
 actualizarFechaActual();
 if(page === 'profile' && !patients.some(p => String(p.dni) === String(selectedPatientDni))) page = 'home';
 closeTabletMenu();
 hideAll();
 document.getElementById('admin').classList.remove('hidden');
 window.scrollTo({top:0,left:0,behavior:'auto'});
 document.querySelectorAll('.admin-page').forEach(e=>e.classList.add('hidden'));
 const id = page==='profile' ? 'profile'
          : page==='appointment' ? 'appointment'
          : page==='agenda' ? 'agenda'
          : page==='settings' ? 'settings'
          : 'adminHome';
 document.getElementById(id).classList.remove('hidden');
 if(page==='profile') renderSelectedPatientProfile();
 if(page==='appointment'){
   const p = patients.find(x => String(x.dni) === String(selectedPatientDni));
   const crumb = document.querySelector('#appointment .admin-top .muted');
   if(p && crumb) crumb.textContent = `${p.name} / Nueva atención`;
   resetAppointmentForm();
   cargarDatosSeccion('appointment');
 }
 if(page==='agenda' || page==='settings') cargarDatosSeccion(page);
 document.querySelectorAll('.nav button').forEach(b=>b.classList.remove('active'));
 const key = page==='profile' ? 'patients'
           : page==='appointment' ? 'appointments'
           : page==='agenda' ? 'agenda'
           : page==='settings' ? 'settings'
           : 'home';
 const active=document.querySelector(`.nav button[data-page="${key}"]`);
 if(active)active.classList.add('active');
 if((page==='agenda'||page==='settings') && window.matchMedia('(max-width:700px)').matches){
   const more=document.querySelector('.nav .mobile-more-btn');
   if(more) more.classList.add('active');
 }
 closeMobileMore();
}
let pStep=1;
let patientRegistrationSaving = false;
function setPatientRegistrationSaving(saving){
  patientRegistrationSaving = saving;
  document.getElementById('patientSaveStatus').classList.toggle('hidden', !saving);
  document.getElementById('patientForm').setAttribute('aria-busy', String(saving));
  ['nextBtn', 'backBtn', 'patientExitBtn'].forEach(id => { document.getElementById(id).disabled = saving; });
  document.getElementById('nextBtn').textContent = saving ? 'Guardando…' : (pStep===2 ? 'Finalizar registro' : 'Continuar');
}
function updatePatient(){
 document.querySelectorAll('.step').forEach(e=>e.classList.toggle('active',+e.dataset.step===pStep));
 document.getElementById('progressLabel').textContent=`PASO ${pStep} DE 3`;
 document.getElementById('progressBar').style.width=(pStep*(100/3))+'%';
 document.getElementById('backBtn').classList.toggle('hidden',pStep===1||pStep===3);
 document.getElementById('nextBtn').textContent=pStep===2?'Finalizar registro':'Continuar';
 document.getElementById('nextBtn').classList.toggle('hidden',pStep===3);
}
async function patientNext(){
  if(patientRegistrationSaving) return;
  if(pStep===1){
    if(!selectedPatientBranch){toast('Selecciona tu sede para continuar.');return}
    const name=document.getElementById('patientName').value.trim();
    const lastName=document.getElementById('patientLastName').value.trim();
    const dni=document.getElementById('dni').value.replace(/\D/g,'');
    const cel=document.getElementById('cel').value.replace(/\D/g,'');
    const birthDay=document.getElementById('birthDay')?.value;
    const birthMonth=document.getElementById('birthMonth')?.value;
    const birthYear=document.getElementById('birthYear')?.value;
    const district=document.getElementById('patientDistrict')?.value;

    if(!name){toast('Ingresa tu nombre.');return}
    if(!lastName){toast('Ingresa tu apellido.');return}
    if(dni.length!==8){toast('Ingresa un DNI válido de 8 dígitos.');return}
    if(cel.length!==9 || !cel.startsWith('9')){toast('Ingresa un celular válido de 9 dígitos que comience con 9.');return}
    if(!birthDay || !birthMonth || !birthYear){toast('Selecciona tu fecha de nacimiento.');return}
    if(!district){toast('Selecciona tu distrito.');return}
    if(district==='Otros' && !document.getElementById('otherDistrict')?.value.trim()){
      toast('Escribe tu distrito.');
      return;
    }

    if(!fechaCalendarioValida(+birthYear, +birthMonth, +birthDay)){toast('Ingresa una fecha de nacimiento válida.');return}
    const birth = new Date(+birthYear, +birthMonth - 1, +birthDay);
    const today = hoyEnLima();
    let age = today.getFullYear() - birth.getFullYear();
    const beforeBirthday = (today.getMonth() < birth.getMonth()) ||
      (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate());
    if(beforeBirthday) age--;
    if(age < 18){toast('Debes tener 18 años o más para registrarte.');return}
  }

  if(pStep===2){
    if(!document.getElementById('consent').checked){
      toast('Debes leer y aceptar el consentimiento para continuar.');
      return;
    }

    const errorBox = document.getElementById('patientSaveError');
    errorBox.classList.add('hidden');
    errorBox.textContent = '';
    setPatientRegistrationSaving(true);
    let registrado;
    try { registrado = await registerPatientFromForm(); }
    finally { setPatientRegistrationSaving(false); }
    if(!registrado) return;
  }

  if(pStep<3){
    pStep++;
    updatePatient();
    if(pStep===3) window.scrollTo({top:0,left:0,behavior:'auto'});
  }
}
function patientPrev(){if(!patientRegistrationSaving && pStep>1){pStep--;document.getElementById('patientSaveError').classList.add('hidden');updatePatient()}}

async function registerPatientFromForm(){
  try{
    if(!selectedPatientBranch){
      throw new Error('Selecciona una sede para continuar.');
    }

    try { await cargarSedesDesdeApi(); }
    catch (error) { throw new Error('No se pudieron comprobar las sedes. Revisa la conexión y vuelve a intentarlo.'); }
    const sedeActiva = branchesCatalog.find(
      s => s.active && s.name === selectedPatientBranch
    );

    if(!sedeActiva){
      throw new Error('La sede seleccionada no está disponible.');
    }

    const nombre = document.getElementById('patientName')?.value.trim() || '';
    const apellido = document.getElementById('patientLastName')?.value.trim() || '';
    const dni = document.getElementById('dni')?.value.replace(/\D/g,'') || '';
    const celular = document.getElementById('cel')?.value.replace(/\D/g,'') || '';
    const dia = Number(document.getElementById('birthDay')?.value);
    const mes = Number(document.getElementById('birthMonth')?.value);
    const anio = Number(document.getElementById('birthYear')?.value);
    const fechaNacimiento = `${anio}-${String(mes).padStart(2,'0')}-${String(dia).padStart(2,'0')}`;

    const distritoSeleccionado = document.getElementById('patientDistrict')?.value || '';
    const distrito = distritoSeleccionado === 'Otros'
      ? document.getElementById('otherDistrict')?.value.trim() || 'Otros'
      : distritoSeleccionado;

    const referralButton = document.querySelector('#referralChips .chip.active');
    let comoNosConocio = referralButton ? referralButton.textContent.trim() : '';
    if(comoNosConocio === 'Otros'){
      comoNosConocio = document.querySelector('#otherReferral input')?.value.trim() || 'Otros';
    }

    const pacienteApi = {
      sede: selectedPatientBranch,
      nombre,
      apellido,
      dni,
      celular,
      fechaNacimiento,
      distrito,
      ocupacion: document.getElementById('patientOccupation')?.value.trim() || '',
      intervencionPrevia: getBinaryValue('previousFaceProcedure'),
      detalleIntervencion: document.getElementById('previousFaceProcedureDetails')?.value.trim() || '',
      primeraLimpiezaFacial: getBinaryValue('firstFacialCleaning'),
      alergiasEnfermedades: document.getElementById('patientAllergy')?.value.trim() || '',
      comoNosConocio,
      consentimientoAceptado: document.getElementById('consent')?.checked === true
    };

    await enviarApi('registrarPaciente', { paciente: pacienteApi });

    // El registro ya fue confirmado; un fallo al refrescar no debe presentarse como fallo al guardar.
    cargarPacientesDesdeApi({ force: true }).catch(error => console.error('No se pudo actualizar la lista de pacientes:', error));

    const successText = document.querySelector('.step[data-step="3"] .success .muted');
    if(successText){
      successText.textContent = `${nombre} ${apellido}, tus datos se guardaron correctamente.`;
    }

    return true;
  }catch(error){
    console.error('Error al registrar paciente:', error);
    const errorBox = document.getElementById('patientSaveError');
    errorBox.textContent = `${error.message || 'No se pudo confirmar el registro.'} Consulta al personal antes de volver a intentarlo.`;
    errorBox.classList.remove('hidden');
    return false;
  }
}

function refreshPatientLists(){
  const recent = document.getElementById('recentPatients');
  if(recent) recent.innerHTML = patients.map(patientHtml).join('');

  const q = document.getElementById('searchInput')?.value.trim();
  if(q) renderSearch();

  renderUpcomingBirthdays();
}

function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.remove('hidden');setTimeout(()=>t.classList.add('hidden'),2500)}

const refs=['TikTok','Instagram','Facebook','Google Maps','Recomendación','Otros'];
const refEl=document.getElementById('referralChips');
refs.forEach(r=>{
  const b=document.createElement('button');
  b.className='chip';
  b.type='button';
  b.textContent=r;
  b.onclick=()=>{
    [...refEl.children].forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    document.getElementById('otherReferral').classList.toggle('hidden',r!=='Otros');
  };
  refEl.appendChild(b);
});

let selectedPatientDni = '';

function patientHtml(p){
  return `<div class="patient-row card">
    <div class="avatar">${esc((p.name||'?')[0])}</div>
    <div><strong>${esc(p.name)}</strong><div class="meta">DNI ${esc(p.dni)} &nbsp;·&nbsp; ${esc(p.cell)} &nbsp;·&nbsp; ${esc(p.age)}</div></div>
    <div><div class="eyebrow">ÚLTIMA ATENCIÓN</div><strong>${esc(p.last)}</strong></div>
    <button class="btn light" type="button" onclick="viewPatient(${esc(JSON.stringify(String(p.dni)))})">Ver ficha</button>
  </div>`;
}

function viewPatient(dni){
  selectedPatientDni = String(dni);
  closeAllPatientsModal();
  renderSelectedPatientProfile();
  showAdmin('profile');
}

function ordenarAtenciones(atenciones) {
  return Array.isArray(atenciones) ? [...atenciones].sort((a, b) => {
    const fechaA = /^\d{4}-\d{2}-\d{2}$/.test(a.date || '') ? a.date : '';
    const fechaB = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : '';
    return fechaB.localeCompare(fechaA);
  }) : [];
}

function formatBirthDate(iso){
  if(!iso) return 'No indicada';
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
  if(!partes) return 'Fecha no válida';
  const [y,m,d] = partes.slice(1).map(Number);
  if(!fechaCalendarioValida(y,m,d)) return 'Fecha no válida';
  const months = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  return `${String(d).padStart(2,'0')} ${months[m-1]} ${y}`;
}

function renderSelectedPatientProfile(){
  const p = patients.find(x => String(x.dni) === String(selectedPatientDni));
  if(!p) return;

  const parts = (p.name || '').trim().split(/\s+/);
  const firstName = p.firstName || parts.shift() || '';
  const lastName = p.lastName || parts.join(' ') || '';
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || 'P';

  const setText = (id,val) => {
    const el = document.getElementById(id);
    if(el) el.textContent = val;
  };

  setText('profileBreadcrumbName', p.name);
  setText('profileAvatar', initials);
  setText('profileFullName', p.name);
  setText('profileMeta', `DNI ${p.dni} · ${p.cell} · Edad: ${p.age}`);
  setText('profileLastAttention', p.hasAttention ? p.last : 'Sin atenciones');
  setText('profilePatientCode', `PAC-${String(p.dni).slice(-6).padStart(6,'0')}`);
  setText('profileName', firstName);
  setText('profileLastName', lastName);
  setText('profileDni', p.dni);
  setText('profileCell', p.cell);
  setText('profileBirthDate', formatBirthDate(p.birthDate));
  setText('profileAge', p.age);
  setText('profileDistrict', p.district || 'No indicado');
  setText('profileOccupation', p.occupation || 'No indicado');
  setText('profileBranch', p.branch || 'No indicada');
  setText('profileReferral', p.referral || 'No indicado');
  setText('profileAllergy', p.allergy || 'Sin información registrada.');
  setText('profilePreviousProcedure', p.previousFaceProcedure || 'No indicado');
  setText('profileFirstFacialCleaning', p.firstFacialCleaning || 'No indicado');
  setText('profileConsent', p.consentAccepted === true ? 'He leído y acepto' : (p.consentAccepted === false ? 'No aceptado' : 'No indicado'));

  const procedureDetailsItem = document.getElementById('profilePreviousProcedureDetailsItem');
  const hasProcedureDetails = (p.previousFaceProcedure === 'Sí') && String(p.previousFaceProcedureDetails || '').trim();
  if(procedureDetailsItem){
    procedureDetailsItem.classList.toggle('hidden', !hasProcedureDetails);
  }
  setText('profilePreviousProcedureDetails', hasProcedureDetails ? p.previousFaceProcedureDetails : 'No indicado');

  const evolution = document.getElementById('profileEvolution');
  const diagnosisContent = document.getElementById('profileDiagnosisContent');
  const recommendationsContent = document.getElementById('profileRecommendationsContent');
  const historyContent = document.getElementById('profileHistoryContent');

  const appts = Array.isArray(p.appointments) ? p.appointments : [];

  if(appts.length){
    renderPatientAppointments(p, appts, evolution, diagnosisContent, recommendationsContent, historyContent);
  }else{
    if(evolution) evolution.innerHTML = `
      <div class="panel card">
        <h3>Historial de atenciones</h3>
        <div class="empty">Este paciente todavía no tiene atenciones registradas.</div>
      </div>`;
    if(diagnosisContent) diagnosisContent.innerHTML = `<div class="panel card"><h3>Histórico de diagnósticos</h3><div class="empty">Sin diagnósticos registrados.</div></div>`;
    if(recommendationsContent) recommendationsContent.innerHTML = `<div class="panel card"><h3>Recomendaciones</h3><div class="empty">Sin recomendaciones registradas.</div></div>`;
    if(historyContent) historyContent.innerHTML = `<div class="panel card"><h3>Historial de atenciones</h3><div class="empty">Sin atenciones registradas.</div></div>`;
  }
}

function renderPatientAppointments(p, appts, evolution, diagnosisContent, recommendationsContent, historyContent){
  const dateLabel = iso => formatBirthDate(iso);

  if(evolution){
    evolution.innerHTML = `
      <div class="panel card">
        <h3>Evolución reciente</h3>
        <p class="muted">Diagnósticos registrados por atención</p>
        ${appts.slice(0,4).map(a=>`
          <div class="timeline-item">
            <div class="eyebrow">${esc(dateLabel(a.date)).toUpperCase()}</div>
            ${a.diagnoses?.length
              ? `<div class="chips" style="margin-top:10px">${a.diagnoses.map(d=>`<span class="chip">${esc(d)}</span>`).join('')}</div>`
              : `<div class="muted" style="margin-top:8px">Sin diagnósticos registrados.</div>`}
          </div>`).join('')}
      </div>
      <div class="panel card">
        <h3>Últimas atenciones</h3>
        ${appts.slice(0,4).map(a=>{
          const treatmentNames=(a.treatments||[]).map(t=>t.name).filter(Boolean);
          return `<div class="timeline-item">
            <strong>${esc(treatmentNames.join(', ') || 'Atención')}</strong>
            <div class="muted">${esc(dateLabel(a.date))} · ${esc(a.totalText || 'S/ 0.00')} · ${esc(a.specialist || '')}</div>
          </div>`;
        }).join('')}
      </div>`;
  }

  if(diagnosisContent){
    diagnosisContent.innerHTML = `
      <div class="panel card">
        <h3>Histórico de diagnósticos</h3>
        <p class="muted">Cada diagnóstico permanece asociado a su atención.</p>
        ${appts.map(a=>`
          <div class="timeline-item">
            <strong>${esc(dateLabel(a.date))}</strong>
            ${a.diagnoses?.length
              ? `<div class="chips" style="margin-top:10px">${a.diagnoses.map(d=>`<span class="chip">${esc(d)}</span>`).join('')}</div>`
              : `<div class="muted" style="margin-top:8px">Sin diagnósticos registrados.</div>`}
          </div>`).join('')}
      </div>`;
  }

  if(recommendationsContent){
    recommendationsContent.innerHTML = `
      <div class="panel card">
        <h3>Recomendaciones</h3>
        ${appts.map(a=>`
          <div class="timeline-item">
            <div class="eyebrow">${esc(dateLabel(a.date)).toUpperCase()}</div>
            ${a.recommendation ? `<strong>Recomendación</strong><p>${esc(a.recommendation)}</p>` : ''}
            ${a.routine ? `<strong>Rutina / indicaciones</strong><p>${esc(a.routine)}</p>` : ''}
            ${!a.recommendation && !a.routine ? `<div class="muted">Sin recomendaciones registradas.</div>` : ''}
          </div>`).join('')}
      </div>`;
  }

  if(historyContent){
    historyContent.innerHTML = `
      <div class="panel card">
        <h3>Historial de atenciones</h3>
        <div class="history-row head"><div>FECHA</div><div>TRATAMIENTO</div><div>ESPECIALISTA</div><div>MONTO</div><div>DETALLE</div></div>
        ${appts.map(a=>{
          const treatmentNames=(a.treatments||[]).map(t=>t.name).filter(Boolean).join(', ') || 'Atención';
          return `<div class="history-row">
            <div>${esc(dateLabel(a.date))}</div>
            <div><strong>${esc(treatmentNames)}</strong>${a.estadoAtencion==='pendiente_cobro' ? '<div class="pending-badge">Pendiente de cobro</div>' : ''}</div>
            <div>${esc(a.specialist || '—')}</div>
            <div>${esc(a.totalText || 'S/ 0.00')}</div>
            <button class="btn history-detail-btn" type="button" onclick="showAppointmentDetail(${esc(JSON.stringify(String(a.id)))})">Ver detalle</button>
          </div>`;
        }).join('')}
        <div class="mobile-history">
          ${appts.map(a=>{
            const treatmentNames=(a.treatments||[]).map(t=>t.name).filter(Boolean).join(', ') || 'Atención';
            return `<div class="card" style="padding:18px">
              <div class="eyebrow">${esc(dateLabel(a.date)).toUpperCase()}</div>
              <h3>${esc(treatmentNames)}</h3>${a.estadoAtencion==='pendiente_cobro' ? '<div class="pending-badge">Pendiente de cobro</div>' : ''}
              <div class="muted">${esc(a.specialist || '—')} · Total ${esc(a.totalText || 'S/ 0.00')}</div>
              <button class="btn history-detail-btn" type="button" onclick="showAppointmentDetail(${esc(JSON.stringify(String(a.id)))})">Ver detalle</button>
            </div>`;
          }).join('')}
        </div>
      </div>`;
  }
}

function showAppointmentDetailAnterior(id){
  const p=patients.find(x=>String(x.dni)===String(selectedPatientDni));
  let a=p?.appointments?.find(x=>String(x.id)===String(id));

  if(!a){
    toast('No se encontró el detalle de esta atención.');
    return;
  }

  const treatments=(a.treatments||[]).map(t=>`${esc(t.name)}${t.price!=null ? ` · S/ ${Number(t.price).toFixed(2)}` : ''}`).join('<br>') || 'Sin tratamientos';
  const products=(a.products||[]).map(x=>`${esc(x.name)}${x.qty ? ` x${x.qty}` : ''}`).join('<br>') || 'Sin productos';
  const diagnoses=(a.diagnoses||[]).map(esc).join(', ') || 'Sin diagnósticos';
  const next=a.nextRecommendation
    ? esc(a.nextMode === 'date' ? formatBirthDate(a.nextRecommendation) : a.nextRecommendation)
    : 'No registrada';

  const content=document.getElementById('appointmentDetailContent');
  if(content){
    content.innerHTML=`
      <div class="prototype-detail-grid">
        <div class="prototype-detail-item"><div class="k">FECHA</div><div class="v">${esc(formatBirthDate(a.date))}</div></div>
        <div class="prototype-detail-item"><div class="k">ESPECIALISTA</div><div class="v">${esc(a.specialist || '—')}</div></div>
        <div class="prototype-detail-item"><div class="k">SEDE</div><div class="v">${esc(a.branch || '—')}</div></div>
        <div class="prototype-detail-item"><div class="k">MEDIO DE PAGO</div><div class="v">${esc(a.payment || '—')}</div></div>
        <div class="prototype-detail-item prototype-detail-item--wide"><div class="k">DIAGNÓSTICOS</div><div class="v">${diagnoses}</div></div>
        <div class="prototype-detail-item prototype-detail-item--wide"><div class="k">RECOMENDACIONES</div><div class="v">${esc(a.recommendation || 'Sin recomendaciones')}</div></div>
        <div class="prototype-detail-item prototype-detail-item--wide"><div class="k">RUTINA / INDICACIONES</div><div class="v">${esc(a.routine || 'Sin indicaciones')}</div></div>
        <div class="prototype-detail-item prototype-detail-item--wide"><div class="k">OBSERVACIONES</div><div class="v">${esc(a.observations || 'Sin observaciones')}</div></div>
        <div class="prototype-detail-item"><div class="k">TRATAMIENTOS</div><div class="v">${treatments}</div></div>
        <div class="prototype-detail-item"><div class="k">PRODUCTOS</div><div class="v">${products}</div></div>
        <div class="prototype-detail-item"><div class="k">DESCUENTO</div><div class="v">${a.descuentoDetalle?.nombre ? esc(a.descuentoDetalle.nombre) + ' · ' : ''}${a.descuentoDetalle?.tipo === 'porcentaje' ? esc(a.descuentoDetalle.valor) + '% · ' : ''}S/ ${Number(a.discount || 0).toFixed(2)}</div></div>
        <div class="prototype-detail-item"><div class="k">TOTAL</div><div class="v">${esc(a.totalText || 'S/ 0.00')}</div></div>
        <div class="prototype-detail-item"><div class="k">PRÓXIMA CITA</div><div class="v">${next}</div></div>
      </div>`;
  }

  document.getElementById('appointmentDetailModal')?.classList.remove('hidden');
  document.body.style.overflow='hidden';
}

let detalleAtencionActual = null;
let fichaGuardadaTimer = null;
function mostrarAvisoFichaGuardada() {
  const aviso=document.getElementById('fichaGuardadaAviso');
  if(!aviso) return;
  clearTimeout(fichaGuardadaTimer);
  aviso.classList.remove('hidden');
  fichaGuardadaTimer=setTimeout(()=>aviso.classList.add('hidden'),4000);
}
function campoFicha(label, id, value, type='text', options='') {
  return `<label class="ficha-field"><span>${esc(label)}</span><input id="${id}" type="${type}" value="${esc(value ?? '')}" ${options}></label>`;
}
function fechaCalendarioLarga(valor){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(valor || '')) return '';
  const fecha=new Date(valor+'T12:00:00Z');
  if(Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0,10)!==valor) return '';
  const texto=new Intl.DateTimeFormat('es-PE',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(fecha);
  return texto.charAt(0).toUpperCase()+texto.slice(1);
}
function actualizarResumenCalendario(input){
  const bloque=input.closest('.calendario-luna'); if(!bloque) return;
  const resumen=bloque.querySelector('.calendario-luna-fecha');
  if(resumen) resumen.textContent=fechaCalendarioLarga(input.value);
}
function prepararCalendarios(raiz=document){
  raiz.querySelectorAll('input[type="date"]').forEach(input=>{
    if(input.closest('.calendario-luna')) return;
    const recomendado=['appointmentNextDate','fichaProxima'].includes(input.id);
    if(!recomendado) return;
    const bloque=document.createElement('div');bloque.className='calendario-luna'+(recomendado?' calendario-luna-recomendado':'');
    const linea=document.createElement('div');linea.className='calendario-luna-linea';
    const icono=document.createElement('span');icono.className='calendario-luna-icono';icono.setAttribute('aria-hidden','true');icono.textContent='▦';
    input.parentNode.insertBefore(bloque,input);bloque.appendChild(linea);linea.append(icono,input);
    const resumen=document.createElement('div');resumen.className='calendario-luna-fecha';resumen.setAttribute('aria-live','polite');bloque.appendChild(resumen);
    if(recomendado){const nota=document.createElement('div');nota.className='calendario-luna-nota';nota.textContent='Fecha recomendada · Aún no es una cita confirmada';bloque.appendChild(nota);}
    input.addEventListener('input',()=>actualizarResumenCalendario(input));
    input.addEventListener('change',()=>actualizarResumenCalendario(input));
    actualizarResumenCalendario(input);
  });
}
function filaFichaItem(item, tipo) {
  const producto = tipo === 'producto';
  const catalogo = producto ? productsCatalog : treatmentsCatalog;
  const nombre = String(item.name || '');
  const opciones = catalogo.filter(x => x.active).map(x => `<option value="${esc(String(x.id))}">${esc(x.name)}</option>`).join('');
  return `<div class="ficha-item" data-tipo="${tipo}" data-original-name="${esc(item.name || '')}" data-id="${esc(item.id ?? '')}">
    <select class="item-name" aria-label="${producto ? 'Producto' : 'Tratamiento'}" onchange="seleccionarItemFicha(this)">${nombre ? `<option value="__original" selected>${esc(nombre)} (registrado)</option>` : `<option value="" selected>Seleccionar ${tipo}</option>`}${opciones}</select>
    ${producto ? `<input class="item-qty" aria-label="Cantidad" type="number" min="1" step="1" value="${esc(item.qty ?? 1)}">` : ''}
    <input class="item-price" aria-label="Precio unitario" type="number" min="0" step="0.01" value="${esc(item.price ?? 0)}">
    <button type="button" class="btn light ficha-remove" onclick="confirmarQuitarItemFicha(this)" aria-label="Quitar ${tipo}" title="Quitar ${tipo}">🗑</button></div>`;
}
function confirmarQuitarItemFicha(boton){
  const fila=boton.closest('.ficha-item');
  const tipo=fila.dataset.tipo==='producto'?'producto':'tratamiento';
  const dialogo=document.getElementById('confirmarQuitarFicha');
  const seleccion=fila.querySelector('.item-name');
  const nombre=seleccion.value ? seleccion.options[seleccion.selectedIndex].textContent.replace(/ \(registrado\)$/, '') : '';
  document.getElementById('tituloQuitarFicha').textContent=`¿Quitar ${tipo}?`;
  document.getElementById('textoQuitarFicha').textContent=nombre ? `¿Deseas quitar ${nombre} de esta atención?` : `¿Deseas quitar este ${tipo} de la atención?`;
  dialogo.returnValue='cancelar';
  dialogo.onclose=()=>{if(dialogo.returnValue==='quitar' && fila.isConnected){fila.remove();actualizarTotalFicha();} else if(boton.isConnected) boton.focus();};
  dialogo.showModal();
}
function diagnosticosFichaHtml(anteriores){
  const lista=[...new Set([...diagnoses,...anteriores])];
  return lista.map(nombre=>`<button type="button" class="chip ficha-diagnostico ${anteriores.includes(nombre)?'active':''}" aria-pressed="${anteriores.includes(nombre)}" data-diagnostico="${esc(nombre)}" onclick="alternarDiagnosticoFicha(this)">${esc(nombre)}</button>`).join('');
}
function alternarDiagnosticoFicha(boton){
  boton.classList.toggle('active');boton.setAttribute('aria-pressed',String(boton.classList.contains('active')));
  detalleAtencionActual.diagnosticosEditados=true;
}
function obtenerDiagnosticosFicha(estado){
  const nuevos=document.getElementById('fichaOtrosDiagnosticos').value.trim();
  if(!estado.diagnosticosEditados && !nuevos) return estado.original.diagnoses || [];
  const seleccionados=[...document.querySelectorAll('#fichaDiagnosticos .ficha-diagnostico.active')].map(b=>b.dataset.diagnostico);
  const anteriores=(estado.original.diagnoses || []).filter(x=>seleccionados.includes(x));
  return [...new Set([...anteriores,...seleccionados,...nuevos.split(',').map(x=>x.trim()).filter(Boolean)])];
}
function combinarRutinaRecomendaciones(atencion){
  const rutina=String(atencion.routine || '').replace(/\r\n?/g,'\n');
  const recomendacion=String(atencion.recommendation || '').replace(/\r\n?/g,'\n');
  if(!rutina.trim()) return recomendacion;
  if(!recomendacion.trim() || rutina.trim()===recomendacion.trim()) return rutina;
  return rutina+'\n\n'+recomendacion;
}
function seleccionarItemFicha(select) {
  const row=select.closest('.ficha-item');
  const catalogo=row.dataset.tipo==='producto'?productsCatalog:treatmentsCatalog;
  const item=catalogo.find(x=>String(x.id)===select.value);
  if(item) row.querySelector('.item-price').value=Number(item.price || 0);
  actualizarTotalFicha();
}
function agregarItemFicha(tipo) {
  document.getElementById(tipo === 'producto' ? 'fichaProductos' : 'fichaTratamientos').insertAdjacentHTML('beforeend', filaFichaItem({qty:1, price:0}, tipo));
}
function showAppointmentDetail(id){
  asegurarCatalogoServicios().then(actualizarCatalogoFicha).catch(()=>toast('No se pudo cargar el catálogo. Vuelve a abrir la ficha para reintentar.'));
  const p=patients.find(x=>String(x.dni)===String(selectedPatientDni));
  const a=p?.appointments?.find(x=>String(x.id)===String(id));
  if(!a){toast('No se encontró la atención.');return}
  detalleAtencionActual = { pacienteId:p.idPaciente, id:String(a.id), revision:JSON.stringify(a), original:JSON.parse(JSON.stringify(a)) };
  document.getElementById('fichaEstadoGuardado').classList.toggle('hidden',a.estadoAtencion!=='pendiente_cobro');
  const d = a.descuentoDetalle || {tipo:'monto', valor:Number(a.discount || 0)};
  const tipoDescuento = ['none','monto','porcentaje'].includes(d.tipo) ? d.tipo : 'monto';
  const content=document.getElementById('appointmentDetailContent');
  content.innerHTML = `<div id="fichaA4" class="ficha-a4">
    <div class="ficha-brand">LUNA ESTÉTICA</div><h2>Detalle de la atención</h2>${a.estadoAtencion==='pendiente_cobro' ? '<div class="pending-badge ficha-pending">Pendiente de cobro · Completa el pago para finalizar</div>' : ''}
    <div class="ficha-grid ficha-grid-3">${campoFicha('Fecha de atención','fichaFecha',a.date || '', 'date')}${campoFicha('Especialista','fichaEspecialista',a.specialist || '')}${campoFicha('Sede','fichaSede',a.branch || '')}</div>
    <h3>Datos generales</h3><div class="ficha-grid ficha-grid-2 ficha-personal-grid">
      ${campoFicha('Nombre','fichaNombre',p.firstName || '')}${campoFicha('Apellido','fichaApellido',p.lastName || '')}${campoFicha('DNI','fichaDni',p.dni || '', 'text','inputmode="numeric" maxlength="8"')}${campoFicha('Celular','fichaCelular',p.datosEditables.celular || '', 'text','inputmode="numeric" maxlength="9"')}${campoFicha('Nacimiento','fichaNacimiento',p.birthDate || '', 'date')}${campoFicha('Distrito','fichaDistrito',p.datosEditables.distrito || '')}${campoFicha('Ocupación','fichaOcupacion',p.datosEditables.ocupacion || '')}${campoFicha('Alergias / enfermedades','fichaAlergias',p.datosEditables.alergiasEnfermedades || '')}<label class="ficha-field"><span>Intervención previa</span><select id="fichaIntervencion"><option value="" ${!['Sí','No'].includes(p.previousFaceProcedure)?'selected':''}>No indicado</option><option value="Sí" ${p.previousFaceProcedure==='Sí'?'selected':''}>Sí</option><option value="No" ${p.previousFaceProcedure==='No'?'selected':''}>No</option></select></label>${campoFicha('Detalle de intervención','fichaIntervencionDetalle',p.previousFaceProcedureDetails || '')}
    </div>
    <h3>Evaluación</h3><div class="ficha-grid">
      <div class="ficha-field"><span>Diagnósticos</span><div id="fichaDiagnosticos" class="chips ficha-diagnosticos">${diagnosticosFichaHtml(a.diagnoses || [])}</div></div>
      <label class="ficha-field"><span>Otros diagnósticos</span><input id="fichaOtrosDiagnosticos" placeholder="Agregar diagnóstico (separados por coma)"></label>
      <label class="ficha-field"><span>Rutina y recomendaciones</span><textarea id="fichaRutinaUnificada" rows="3">${esc(combinarRutinaRecomendaciones(a))}</textarea></label>
      <label class="ficha-field"><span>Observaciones</span><textarea id="fichaObservaciones" rows="2">${esc(a.observations || '')}</textarea></label></div>
    <h3>Tratamientos</h3><div class="ficha-items-head"><span>Nombre</span><span>Precio (S/)</span></div><div id="fichaTratamientos">${(a.treatments || []).map(x=>filaFichaItem(x,'tratamiento')).join('')}</div><button class="btn light no-print ficha-add" type="button" onclick="agregarItemFicha('tratamiento')">+ Agregar tratamiento</button>
    <h3>Productos</h3><div class="ficha-items-head ficha-products-head"><span>Nombre</span><span>Cantidad</span><span>Precio unitario (S/)</span></div><div id="fichaProductos">${(a.products || []).map(x=>filaFichaItem(x,'producto')).join('')}</div><button class="btn light no-print ficha-add" type="button" onclick="agregarItemFicha('producto')">+ Agregar producto</button>
    <h3>Pago y seguimiento</h3><div class="ficha-grid ficha-grid-2"><label class="ficha-field"><span>Medio de pago</span><select id="fichaPago"></select></label><label class="ficha-field"><span>Tipo de descuento</span><select id="fichaDescuentoTipo" onchange="cambiarDescuentoFicha()"><option value="none" ${tipoDescuento==='none'?'selected':''}>Sin descuento</option><option value="monto" ${tipoDescuento==='monto'?'selected':''}>Monto (S/)</option><option value="porcentaje" ${tipoDescuento==='porcentaje'?'selected':''}>Porcentaje (%)</option></select></label>${campoFicha('Descuento','fichaDescuento',tipoDescuento==='porcentaje'?d.valor:(a.discount || 0),'number','min="0" step="0.01" oninput="actualizarTotalFicha()"')}${campoFicha('Total (S/)','fichaTotal',a.totalText || 'S/ 0.00','text','readonly')}<div class="ficha-proxima"><label class="ficha-field"><span>Próxima cita</span><input id="fichaProxima" type="date" value="${esc(fechaProximaEditable(a))}"></label>${a.nextRecommendation && !fechaProximaEditable(a) ? `<p class="ficha-note">Indicación anterior: ${esc(a.nextRecommendation)}. Se conservará si no eliges una fecha.</p><label class="ficha-note"><input id="fichaQuitarProximaAnterior" type="checkbox"> Quitar indicación anterior</label>` : ''}</div></div>
    <div id="fichaError" class="ficha-error hidden" role="alert"></div>
  </div>`;
  content.oninput = actualizarTotalFicha;
  prepararCalendarios(content);
  renderPagoFicha(a.payment || '');
  cargarMediosPagoDesdeApi().then(()=>renderPagoFicha()).catch(()=>{});
  document.getElementById('fichaDescuento').disabled = tipoDescuento==='none';
  document.getElementById('appointmentDetailModal').classList.remove('hidden');
  document.body.style.overflow='hidden';
}
function renderPagoFicha(valorInicial) {
  const select=document.getElementById('fichaPago'); if(!select) return;
  const actual=valorInicial===undefined ? select.value : valorInicial;
  const activos=paymentMethodsCatalog.filter(x=>x.active && x.name);
  select.innerHTML='<option value="">Seleccionar medio de pago</option>'+
    (actual && !activos.some(x=>x.name===actual) ? `<option value="${esc(actual)}">${esc(actual)} (registrado)</option>` : '')+
    activos.map(x=>`<option value="${esc(x.name)}">${esc(x.name)}</option>`).join('');
  select.value=actual;
}
function cambiarDescuentoFicha(){
  document.getElementById('fichaDescuento').disabled=document.getElementById('fichaDescuentoTipo').value==='none';
  actualizarTotalFicha();
}
function itemsFicha(selector, originales) {
  return [...document.querySelectorAll(selector+' .ficha-item')].map((row, i) => {
    const select=row.querySelector('.item-name');
    const catalogo=row.dataset.tipo==='producto'?productsCatalog:treatmentsCatalog;
    const seleccionado=catalogo.find(x=>String(x.id)===select.value);
    const name=select.value==='__original' ? row.dataset.originalName : (seleccionado ? String(seleccionado.name).trim() : '');
    const price=Number(row.querySelector('.item-price').value);
    const old=(originales || []).find(x=>String(x.id ?? '')===row.dataset.id && x.name===row.dataset.originalName) || {};
    const item={...old,name,price};
    if (select.value !== '__original') { delete item.id; if (seleccionado) item.id=seleccionado.id; }
    if(row.dataset.tipo==='producto') item.qty=Number(row.querySelector('.item-qty').value);
    return item;
  });
}
function actualizarTotalFicha(){
  const total=document.getElementById('fichaTotal'); if(!total) return;
  const rows=[...document.querySelectorAll('#fichaTratamientos .ficha-item, #fichaProductos .ficha-item')];
  const subtotal=rows.reduce((sum,row)=>sum+(Number(row.querySelector('.item-price').value)||0)*(row.dataset.tipo==='producto'?(Number(row.querySelector('.item-qty').value)||0):1),0);
  const type=document.getElementById('fichaDescuentoTipo').value;
  const value=Number(document.getElementById('fichaDescuento').value)||0;
  const discount=type==='porcentaje'?subtotal*value/100:type==='monto'?value:0;
  total.value='S/ '+Math.max(0,subtotal-discount).toFixed(2);
}
function fechaProximaEditable(a){
  const valor=String(a.nextRecommendation || '');
  if(a.nextMode!=='date' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return '';
  const fecha=new Date(valor+'T00:00:00Z');
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0,10)===valor ? valor : '';
}
async function guardarDetalleAtencion(){
  const estado=detalleAtencionActual; if(!estado) return;
  const button=document.getElementById('saveAppointmentDetailButton'); if(button.disabled) return;
  const get=id=>document.getElementById(id).value.trim();
  const treatments=itemsFicha('#fichaTratamientos',estado.original.treatments);
  const products=itemsFicha('#fichaProductos',estado.original.products);
  const type=get('fichaDescuentoTipo'), value=Number(get('fichaDescuento'));
  const error=document.getElementById('fichaError'); error.classList.add('hidden');
  const finalizar=estado.original.estadoAtencion==='pendiente_cobro' && !!get('fichaPago');
  if(!get('fichaFecha') || !Number.isFinite(value) || value<0 || (type==='porcentaje' && value>100) || [...treatments,...products].some(x=>!x.name || !Number.isFinite(x.price) || x.price<0) || products.some(x=>!Number.isInteger(x.qty)||x.qty<1)) {error.textContent='Revisa la fecha, los productos, precios y descuento.';error.classList.remove('hidden');return;}
  const subtotal=treatments.reduce((s,x)=>s+x.price,0)+products.reduce((s,x)=>s+x.price*x.qty,0);
  if(type==='monto' && value>Math.round(subtotal*100)/100){error.textContent='El descuento no puede ser mayor que el subtotal.';error.classList.remove('hidden');return;}
  const oldDiscount=estado.original.descuentoDetalle || {};
  const unchanged=oldDiscount.tipo===type && Number(oldDiscount.valor)===value;
  const changes={date:get('fichaFecha'),branch:get('fichaSede'),specialist:get('fichaEspecialista'),diagnoses:obtenerDiagnosticosFicha(estado),observations:get('fichaObservaciones'),treatments,products,payment:get('fichaPago'),discount:type==='monto'?value:0,descuentoDetalle:{tipo:type,valor:type==='none'?0:value,nombre:unchanged?oldDiscount.nombre || '':'',promocionId:unchanged?oldDiscount.promocionId || '':''}};
  const fechaProxima=get('fichaProxima');
  const quitarProxima=document.getElementById('fichaQuitarProximaAnterior')?.checked;
  if(quitarProxima && fechaProxima){error.textContent='Elige una fecha o marca quitar la indicación anterior, pero no ambas opciones.';error.classList.remove('hidden');return;}
  if(fechaProxima!==fechaProximaEditable(estado.original) || quitarProxima) {
    changes.nextMode='date'; changes.nextRecommendation=fechaProxima;
  }
  const rutinaUnificada=document.getElementById('fichaRutinaUnificada').value.replace(/\r\n?/g,'\n');
  if(rutinaUnificada!==combinarRutinaRecomendaciones(estado.original)) {
    changes.routine=rutinaUnificada;
    changes.recommendation='';
  }
  if(finalizar) changes.estadoAtencion='finalizada';
  const itemsIguales=(a,b,producto)=>a.length===b.length && a.every((x,i)=>x.name===String(b[i].name || '') && Number(x.price)===Number(b[i].price || 0) && (!producto || Number(x.qty)===Number(b[i].qty)));
  const originalTipo=oldDiscount.tipo || 'monto';
  const originalValor=originalTipo==='porcentaje'?Number(oldDiscount.valor || 0):Number(estado.original.discount || 0);
  const cambioCobro=!itemsIguales(treatments,estado.original.treatments || [],false) || !itemsIguales(products,estado.original.products || [],true) || type!==originalTipo || (type!=='none' && value!==originalValor);
  if(!cambioCobro) ['treatments','products','discount','descuentoDetalle'].forEach(k=>delete changes[k]);
  if(get('fichaPago')===String(estado.original.payment || '')) delete changes.payment;
  const p=patients.find(x=>String(x.idPaciente)===String(estado.pacienteId));
  if(!p || !p.revisionEdicion){error.textContent='Recarga la ficha antes de editar.';error.classList.remove('hidden');return;}
  const personal={...p.datosEditables,idPaciente:p.idPaciente,revisionEdicion:p.revisionEdicion,nombre:get('fichaNombre'),apellido:get('fichaApellido'),dni:get('fichaDni'),celular:get('fichaCelular'),distrito:get('fichaDistrito'),ocupacion:get('fichaOcupacion'),alergiasEnfermedades:get('fichaAlergias')};
  const nacimiento=get('fichaNacimiento'), intervencion=get('fichaIntervencion'), detalle=get('fichaIntervencionDetalle');
  if(nacimiento!==String(p.birthDate || '')) personal.fechaNacimiento=nacimiento;
  if(intervencion!==String(['Sí','No'].includes(p.previousFaceProcedure)?p.previousFaceProcedure:'') || detalle!==String(p.previousFaceProcedureDetails || '')) { personal.intervencionPrevia=intervencion; personal.detalleIntervencion=detalle; }
  if(!personal.nombre || !personal.apellido || !/^\d{8}$/.test(personal.dni) || !/^9\d{8}$/.test(personal.celular) || (personal.fechaNacimiento!==undefined && !personal.fechaNacimiento) || (personal.intervencionPrevia!==undefined && (!['Sí','No'].includes(intervencion) || (intervencion==='Sí' && !detalle)))) {error.textContent='Revisa los datos personales y la intervención previa.';error.classList.remove('hidden');return;}
  const camposPersonales=['nombre','apellido','dni','celular','distrito','ocupacion','alergiasEnfermedades'];
  const cambioPersonal=camposPersonales.some(k=>personal[k]!==String(p.datosEditables[k] || '')) || personal.fechaNacimiento!==undefined || personal.intervencionPrevia!==undefined;
  button.disabled=true; button.textContent='Guardando…';
  let personalGuardado=false;
  try {
    try { await enviarApi('guardarAtencion', { verificarEdicionAtencion: true }); }
    catch (e) { throw new Error('No se pudo comprobar que el servidor de atenciones esté actualizado. Verifica la conexión y la implementación antes de guardar.'); }
    if(cambioPersonal){
      const resultadoPaciente=await enviarApi('actualizarPaciente',{paciente:personal});
      personalGuardado=true;
      if(resultadoPaciente.versionEdicion!==2) throw new Error('Actualiza el servidor de pacientes antes de continuar; revisa los datos básicos guardados.');
      p.revisionEdicion=resultadoPaciente.revisionEdicion;
      p.datosEditables={nombre:personal.nombre,apellido:personal.apellido,dni:personal.dni,celular:personal.celular,distrito:personal.distrito,ocupacion:personal.ocupacion,sede:personal.sede,comoNosConocio:personal.comoNosConocio,alergiasEnfermedades:personal.alergiasEnfermedades};
      p.firstName=personal.nombre;p.lastName=personal.apellido;p.name=personal.nombre+' '+personal.apellido;
      p.dni=personal.dni;p.cell=formatearCelularUI(personal.celular);p.district=personal.distrito || 'No indicado';p.occupation=personal.ocupacion || 'No indicado';p.allergy=personal.alergiasEnfermedades || 'Sin información registrada.';
      if(personal.fechaNacimiento!==undefined){p.birthDate=nacimiento;p.age=calcularEdadDesdeIso(nacimiento);}
      if(personal.intervencionPrevia!==undefined){p.previousFaceProcedure=intervencion;p.previousFaceProcedureDetails=detalle;}
      selectedPatientDni=personal.dni;patientsDataVersion++;refreshPatientLists();renderSelectedPatientProfile();
    }
    const result=await enviarApi('guardarAtencion',{idPaciente:estado.pacienteId,edicionAtencion:{id:estado.id,revision:estado.revision,cambios:changes}});
    if(!result.atencion || String(result.atencion.id)!==estado.id) throw new Error('No se pudo confirmar la edición. Actualiza el servidor.');
    patientsDataVersion++;
    const idx=p?.appointments?.findIndex(x=>String(x.id)===estado.id);
    if(idx>=0){p.appointments[idx]=result.atencion;p.appointments=ordenarAtenciones(p.appointments);p.last=formatDisplayDateShort(p.appointments[0].date);renderSelectedPatientProfile();}
    showAppointmentDetail(estado.id);mostrarAvisoFichaGuardada();
  } catch(e){error.textContent=(personalGuardado ? 'Los datos personales se guardaron, pero la atención no se pudo guardar. ' : '')+(e.message || 'No se pudieron guardar los cambios.');error.classList.remove('hidden');}
  finally{button.disabled=false;button.textContent='Guardar cambios';}
}
function imprimirDetalleAtencion(){
  const ficha=document.getElementById('fichaA4'); if(!ficha) return;
  ficha.querySelectorAll('.print-value').forEach(el=>el.remove());
  ficha.querySelectorAll('input,textarea,select').forEach(control=>{
    const valor=control.tagName==='SELECT' ? control.options[control.selectedIndex]?.textContent : control.type==='date' && control.value ? formatBirthDate(control.value) : control.value;
    const span=document.createElement('span'); span.className='print-value'; span.textContent=valor || '—';
    control.insertAdjacentElement('afterend',span);
  });
  window.print();
}
function closeAppointmentDetailModal(){
  if(document.getElementById('saveAppointmentDetailButton')?.disabled) return;
  clearTimeout(fichaGuardadaTimer);
  document.getElementById('fichaGuardadaAviso')?.classList.add('hidden');
  detalleAtencionActual=null;
  document.getElementById('appointmentDetailModal')?.classList.add('hidden');
  document.body.style.overflow='';
}

document.getElementById('recentPatients').innerHTML=patients.map(patientHtml).join('');
function openPatientEditModal(){
  const p=patients.find(x=>String(x.dni)===String(selectedPatientDni));
  if(!p){toast('No se encontró al paciente.');return}

  const datos = p.datosEditables;
  document.getElementById('editPatientFirstName').value=datos.nombre;
  document.getElementById('editPatientLastName').value=datos.apellido;
  document.getElementById('editPatientDni').value=datos.dni;
  document.getElementById('editPatientCell').value=datos.celular;
  document.getElementById('editPatientDistrict').value=datos.distrito;
  document.getElementById('editPatientOccupation').value=datos.ocupacion;
  document.getElementById('editPatientBranch').value=datos.sede;
  document.getElementById('editPatientReferral').value=datos.comoNosConocio;
  document.getElementById('editPatientAllergy').value=datos.alergiasEnfermedades;

  document.getElementById('patientEditModal')?.classList.remove('hidden');
  document.body.style.overflow='hidden';
}

function closePatientEditModal(){
  document.getElementById('patientEditModal')?.classList.add('hidden');
  document.body.style.overflow='';
}

async function savePatientEdit(){
  const p=patients.find(x=>String(x.dni)===String(selectedPatientDni));
  if(!p){toast('No se encontró al paciente.');return}
  if(!p.revisionEdicion){toast('Actualiza el servidor y recarga la página antes de editar.');return}

  const firstName=document.getElementById('editPatientFirstName').value.trim();
  const lastName=document.getElementById('editPatientLastName').value.trim();
  const dni=document.getElementById('editPatientDni').value.replace(/\D/g,'');
  const cell=document.getElementById('editPatientCell').value.replace(/\D/g,'');

  if(!firstName || !lastName){toast('Completa nombre y apellido.');return}
  if(dni.length!==8){toast('El DNI debe tener 8 dígitos.');return}
  if(cell.length!==9 || !cell.startsWith('9')){toast('El celular debe tener 9 dígitos y comenzar con 9.');return}

  const duplicate=patients.find(x=>x!==p && String(x.dni)===dni);
  if(duplicate){toast('Ya existe otro paciente con ese DNI.');return}

  const dniAnterior = String(p.dni);
  const datos = {
    idPaciente: p.idPaciente, revisionEdicion: p.revisionEdicion,
    nombre: firstName, apellido: lastName, dni, celular: cell,
    distrito: document.getElementById('editPatientDistrict').value.trim(),
    ocupacion: document.getElementById('editPatientOccupation').value.trim(),
    sede: document.getElementById('editPatientBranch').value.trim(),
    comoNosConocio: document.getElementById('editPatientReferral').value.trim(),
    alergiasEnfermedades: document.getElementById('editPatientAllergy').value.trim()
  };
  const button = document.getElementById('savePatientEditButton');
  if (button.disabled) return;
  button.disabled = true;
  try {
    const resultado = await enviarApi('actualizarPaciente', { paciente: datos });
    patientsDataVersion++;
    const actualizado = patients.find(item => item.idPaciente === p.idPaciente);
    if (actualizado) {
      actualizado.revisionEdicion = resultado.revisionEdicion;
      actualizado.datosEditables = datos;
      actualizado.firstName = firstName;
      actualizado.lastName = lastName;
      actualizado.name = `${firstName} ${lastName}`;
      actualizado.dni = dni;
      actualizado.cell = formatearCelularUI(cell);
      actualizado.district = datos.distrito || 'No indicado';
      actualizado.occupation = datos.ocupacion || 'No indicado';
      actualizado.branch = datos.sede || 'No indicada';
      actualizado.referral = datos.comoNosConocio || 'No indicado';
      actualizado.allergy = datos.alergiasEnfermedades || 'Sin información registrada.';
    }
    const mismaFicha = String(selectedPatientDni) === dniAnterior;
    if (mismaFicha) selectedPatientDni = dni;
    refreshPatientLists();
    if (mismaFicha) {
      renderSelectedPatientProfile();
      closePatientEditModal();
    }
    toast('Datos del paciente actualizados.');
  } catch(error) {
    toast(error.message || 'No se pudieron guardar los cambios.');
  } finally {
    button.disabled = false;
  }
}

function openAllPatientsModal(){
  if(!patientsLoaded){toast('La lista de pacientes aún no está disponible.');return;}
  const el=document.getElementById('allPatientsList');
  if(el){
    el.innerHTML=patients.map(patientHtml).join('');
  }
  document.getElementById('allPatientsModal')?.classList.remove('hidden');
  document.body.style.overflow='hidden';
}

function closeAllPatientsModal(){
  document.getElementById('allPatientsModal')?.classList.add('hidden');
  document.body.style.overflow='';
}

function renderSearch(){
 const q=document.getElementById('searchInput').value.toLowerCase().trim();
 const el=document.getElementById('searchResults'); if(!q){el.innerHTML='';return}
 if(!patientsLoaded){el.innerHTML='<div class="empty">La lista de pacientes aún no está disponible.</div>';return}
 const norm=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 const nq=norm(q);
 const found=patients.filter(p=>norm(`${p.name} ${p.dni} ${p.cell}`).includes(nq));
 el.innerHTML=found.length?found.map(patientHtml).join(''):'<div class="empty">No encontramos pacientes con esa búsqueda.</div>';
}
function tab(id,btn){document.querySelectorAll('.tab-pane').forEach(e=>e.classList.remove('active'));document.getElementById(id).classList.add('active');document.querySelectorAll('.tabs button').forEach(e=>e.classList.remove('active'));btn.classList.add('active')}

const diagnoses=['Piel normal','Piel seca','Piel grasa','Piel mixta','Piel acneica','Secuelas de acné','Piel sensible','Melasma','Rosácea','Manchas','Inflamación','Poros abiertos','Puntos negros','Deshidratada','Comedogénico','Arrugas','Embarazo','Acné hormonal'];
const diagEl=document.getElementById('diagnosisChips');
diagnoses.forEach(d=>{
  const b=document.createElement('button');
  b.className='chip';
  b.type='button';
  b.textContent=d;
  b.onclick=()=>b.classList.toggle('active');
  diagEl.appendChild(b);
});

let treatments=[], products=[];
function renderTreatments(){
  document.getElementById('treatments').innerHTML = treatments.map((item, index) => `
    <div class="line-item">
      <div><label>TRATAMIENTO</label><select onchange="selectTreatment(${index}, this.value)">
        <option value="" ${item.id == null ? 'selected' : ''}>Seleccionar tratamiento</option>
        ${treatmentsCatalog.filter(t => t.active || String(t.id) === String(item.id)).map(t =>
          `<option value="${esc(t.id)}" ${String(t.id) === String(item.id) ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
      </select></div>
      <div><label>PRECIO</label><input type="number" min="0" value="${item.price}" ${item.id == null ? 'disabled' : ''} oninput="treatments[${index}].price=+this.value;calcTotal()"/></div>
      <button class="remove" onclick="treatments.splice(${index},1);renderTreatments();calcTotal()">×</button>
    </div>`).join('');
}
function selectTreatment(index, id){
  if (!id) { treatments[index] = { id: null, name: '', price: 0 }; renderTreatments(); calcTotal(); return; }
  const item = treatmentsCatalog.find(t => String(t.id) === id);
  if (!item) return;
  treatments[index] = { id: item.id, name: item.name, price: item.price };
  renderTreatments();
  calcTotal();
}
function addTreatment(){
  const item = treatmentsCatalog.find(t => t.active);
  if (!item) { toast('No hay tratamientos disponibles.'); return; }
  treatments.push({ id: null, name: '', price: 0 });
  renderTreatments(); calcTotal();
}
function renderProducts(){
  document.getElementById('products').innerHTML = products.map((item, index) => `
    <div class="product-item">
      <div><label>PRODUCTO</label><select onchange="selectProduct(${index}, this.value)">
        <option value="" ${item.id == null ? 'selected' : ''}>Seleccionar producto</option>
        ${productsCatalog.filter(p => p.active || String(p.id) === String(item.id)).map(p =>
          `<option value="${esc(p.id)}" ${String(p.id) === String(item.id) ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
      </select></div>
      <div><label>CANT.</label><input type="number" min="1" value="${item.qty}" ${item.id == null ? 'disabled' : ''} oninput="products[${index}].qty=+this.value;calcTotal()"/></div>
      <div><label>P. UNIT.</label><input type="number" min="0" value="${item.price}" ${item.id == null ? 'disabled' : ''} oninput="products[${index}].price=+this.value;calcTotal()"/></div>
      <div><label>SUBTOTAL</label><input disabled value="S/ ${(item.qty * item.price).toFixed(2)}"/></div>
      <button class="remove" onclick="products.splice(${index},1);renderProducts();calcTotal()">×</button>
    </div>`).join('');
}
function selectProduct(index, id){
  if (!id) { products[index] = { id: null, name: '', price: 0, qty: 1 }; calcTotal(); return; }
  const item = productsCatalog.find(p => String(p.id) === id);
  if (!item) return;
  products[index] = { id: item.id, name: item.name, price: item.price, qty: products[index].qty };
  calcTotal();
}
function addProduct(){
  const item = productsCatalog.find(p => p.active);
  if (!item) { toast('No hay productos disponibles.'); return; }
  products.push({ id: null, name: '', price: 0, qty: 1 });
  calcTotal();
}
function discountDetails(){
  const mode = document.getElementById('discountMode').value;
  const promotion = mode.startsWith('promo:') ? promotions.find(p => String(p.id) === mode.slice(6)) : null;
  const type = promotion ? promotion.tipo : mode;
  const value = type === 'none' ? 0 : Number(document.getElementById('discount').value);
  return { tipo: type, valor: value, nombre: promotion?.nombre || '', promocionId: promotion?.id || '' };
}
function calcTotal(){
  const treatmentsTotal = treatments.reduce((sum, item) => sum + (+item.price || 0), 0);
  const productsTotal = products.reduce((sum, item) => sum + (+item.qty || 0) * (+item.price || 0), 0);
  const subtotal = Math.round((treatmentsTotal + productsTotal) * 100) / 100;
  const details = discountDetails();
  const value = Number.isFinite(details.valor) ? Math.max(0, details.valor) : 0;
  const rawDiscount = details.tipo === 'porcentaje' ? subtotal * Math.min(value, 100) / 100 : details.tipo === 'monto' ? value : 0;
  const discount = Math.min(subtotal, Math.round(rawDiscount * 100) / 100);
  document.getElementById('sumTreat').textContent = `S/ ${treatmentsTotal.toFixed(2)}`;
  document.getElementById('sumProd').textContent = `S/ ${productsTotal.toFixed(2)}`;
  document.getElementById('sumDisc').textContent = `- S/ ${discount.toFixed(2)}`;
  document.getElementById('grandTotal').textContent = `S/ ${(subtotal - discount).toFixed(2)}`;
  renderProducts();
  return { subtotal, discount, total: Math.round((subtotal - discount) * 100) / 100 };
}
function changeDiscountMode(){
  const mode = document.getElementById('discountMode').value;
  const promotion = mode.startsWith('promo:') ? promotions.find(p => String(p.id) === mode.slice(6)) : null;
  const type = promotion ? promotion.tipo : mode;
  document.getElementById('discountValueWrap').classList.toggle('hidden', type === 'none');
  document.getElementById('discountValueLabel').textContent = type === 'porcentaje' ? 'DESCUENTO (%)' : 'DESCUENTO (S/)';
  document.getElementById('discount').value = promotion ? promotion.valor : 0;
  calcTotal();
}
function setNextMode(m){document.getElementById('dateMode').classList.toggle('active',m==='date');document.getElementById('approxMode').classList.toggle('active',m==='approx');document.getElementById('nextDate').classList.toggle('hidden',m!=='date');document.getElementById('nextApprox').classList.toggle('hidden',m!=='approx')}
function esc(v){
  return String(v ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'
  }[c]));
}

function getSelectedDiagnoses(){
  return [...document.querySelectorAll('#diagnosisChips .chip.active')]
    .map(b=>b.textContent.trim());
}

let pendingAppointment = null;
let savingAppointment = false;

function resetAppointmentForm(){
  pendingAppointment = null;
  const appointmentDate = document.getElementById('appointmentDate');
  if (appointmentDate) {
    const today = hoyEnLima();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    appointmentDate.value = `${year}-${month}-${day}`;
    actualizarResumenCalendario(appointmentDate);
  }
  const p=patients.find(x=>String(x.dni)===String(selectedPatientDni));
  const lastAppointment = Array.isArray(p?.appointments) && p.appointments.length ? p.appointments[0] : null;
  const isFirstTime = !lastAppointment;

  const contextNote=document.getElementById('appointmentContextNote');
  if(contextNote){
    contextNote.textContent = isFirstTime
      ? 'Paciente primerizo: la atención inicia completamente limpia.'
      : 'Paciente con historial: se muestran como referencia el último diagnóstico, recomendación y rutina. Puedes modificarlos para esta nueva atención.';
  }

  // Limpiar siempre los datos propios de la nueva atención/transacción.
  document.querySelectorAll('#diagnosisChips .chip').forEach(b=>b.classList.remove('active'));

  ['appointmentOtherDiagnosis','appointmentRoutine',
   'appointmentObservations','appointmentNextDate','appointmentNextApprox'].forEach(id=>{
    const el=document.getElementById(id);
    if(el) {el.value='';if(el.type==='date') actualizarResumenCalendario(el);}
  });

  const payment=document.getElementById('appointmentPayment');
  if(payment) payment.value='';

  const discount=document.getElementById('discount');
  if(discount) discount.value='0';
  document.getElementById('discountMode').value = 'none';
  document.getElementById('discountValueWrap').classList.add('hidden');

  treatments=[{ id: null, name: '', price: 0 }];
  products=[{ id: null, name: '', price: 0, qty: 1 }];
  renderTreatments();
  renderProducts();
  calcTotal();
  setNextMode('date');

  // Datos operativos que sí pueden heredarse del paciente.
  const branch=document.getElementById('appointmentBranch');
  if(branch && p?.branch && [...branch.options].some(o=>o.value===p.branch)){
    branch.value=p.branch;
  }

  const specialist=document.getElementById('appointmentSpecialist');
  if(specialist && selectedStaff){
    const opt=[...specialist.options].find(o=>o.textContent.trim()===selectedStaff);
    if(opt) specialist.value=opt.value;
  }

  // Paciente recurrente: conservar referencia clínica de la última atención.
  // No se copian pagos, tratamientos ni productos porque pertenecen a una atención nueva.
  if(!isFirstTime){
    const previousDiagnoses = Array.isArray(lastAppointment.diagnoses) ? lastAppointment.diagnoses : [];
    document.querySelectorAll('#diagnosisChips .chip').forEach(b=>{
      if(previousDiagnoses.includes(b.textContent.trim())){
        b.classList.add('active');
      }
    });

    const routine=document.getElementById('appointmentRoutine');
    if(routine) routine.value=lastAppointment.routine || '';
  }
}

async function saveAppointment(estado='finalizada'){
  if (savingAppointment) return;
  if(pendingAppointment && pendingAppointment.estadoAtencion!==estado){toast('La respuesta anterior no se confirmó. Revisa el historial antes de intentar otra acción.');return;}
  if(!branchesLoaded || !paymentMethodsLoaded || !servicesCatalogLoaded || !promotionsLoaded){
    toast('Espera a que carguen los datos de la atención o pulsa Reintentar.'); return;
  }
  const p=patients.find(x=>String(x.dni)===String(selectedPatientDni));
  if(!p){toast('No se encontró al paciente.');return}

  const diagnosesSelected=getSelectedDiagnoses();
  const other=document.getElementById('appointmentOtherDiagnosis')?.value.trim() || '';
  if(other) diagnosesSelected.push(other);

  const date=document.getElementById('appointmentDate')?.value || '';
  const branch=document.getElementById('appointmentBranch')?.value || '';
  const specialistSelect=document.getElementById('appointmentSpecialist');
  const specialist=specialistSelect?.options[specialistSelect.selectedIndex]?.text || '';
  const routine=document.getElementById('appointmentRoutine')?.value.trim() || '';
  const observations=document.getElementById('appointmentObservations')?.value.trim() || '';
  const payment=document.getElementById('appointmentPayment')?.value || '';
  if(estado==='pendiente_cobro' && (products.some(x=>x.id != null) || payment || document.getElementById('discountMode').value!=='none')) {toast('Para pasar a recepción, deja los productos y el cobro sin completar.');return;}
  if(estado==='pendiente_cobro' && (!date || !branch || !specialist || !treatments.some(x=>x.id != null))) {toast('Completa fecha, sede, especialista y tratamiento.');return;}
  const descuentoDetalle = discountDetails();
  if (!Number.isFinite(descuentoDetalle.valor) || descuentoDetalle.valor < 0 ||
      (descuentoDetalle.tipo === 'porcentaje' && descuentoDetalle.valor > 100)) {
    toast('Ingresa un descuento válido.');
    return;
  }
  const calculo = calcTotal();
  const discount = calculo.discount;
  const totalText = `S/ ${calculo.total.toFixed(2)}`;
  const nextMode=document.getElementById('dateMode')?.classList.contains('active') ? 'date' : 'approx';
  const nextRecommendation=nextMode==='date'
    ? (document.getElementById('appointmentNextDate')?.value || '')
    : (document.getElementById('appointmentNextApprox')?.value.trim() || '');

  const appointment={
    id: pendingAppointment?.id || Date.now() * 1000 + Math.floor(Math.random() * 1000),
    date,
    branch,
    specialist,
    diagnoses: diagnosesSelected,
    routine,
    observations,
    treatments: treatments.filter(x=>x.id != null).map(x=>({...x})),
    products: products.filter(x=>x.id != null).map(x=>({...x})),
    payment,
    discount,
    descuentoDetalle,
    subtotal: calculo.subtotal,
    totalText,
    nextMode,
    nextRecommendation,
    estadoAtencion:estado
  };

  pendingAppointment = appointment;
  savingAppointment = true;
  const handoff=document.getElementById('sendReceptionButton'); handoff.disabled=true; handoff.textContent='Guardando…';
  try {
    const resultado = await enviarApi('guardarAtencion', { idPaciente: p.idPaciente, atencion: appointment });
    if (resultado.idAtencion) { appointment.requestId=appointment.id; appointment.id = resultado.idAtencion; }
  } catch (error) {
    toast('No se pudo confirmar el guardado. Revisa el historial antes de volver a intentar.');
    return;
  } finally {
    savingAppointment = false;
    handoff.disabled=false;handoff.textContent='Guardar y pasar a recepción';
  }
  pendingAppointment = null;
  if(!Array.isArray(p.appointments)) p.appointments=[];
  p.appointments.unshift(appointment);
  p.appointments = ordenarAtenciones(p.appointments);
  p.hasAttention=true;
  p.last=p.appointments[0].date ? formatDisplayDateShort(p.appointments[0].date) : 'Atención registrada';

  refreshPatientLists();
  renderSelectedPatientProfile();

  toast(estado==='pendiente_cobro'?'Atención enviada a recepción.':'Atención registrada correctamente.');
  setTimeout(()=>showAdmin('profile'),700);
}

function formatDisplayDateShort(iso){
  if(!iso) return '';
  return formatBirthDate(iso);
}

const monthNames=['Mes','Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
function actualizarAniosNacimiento(){
  const year = document.getElementById('birthYear');
  if (!year) return;
  const selected = year.value;
  const maxYear = hoyEnLima().getFullYear() - 18;
  let options = '<option value="">Año</option>';
  for (let y = maxYear; y >= 1940; y--) options += `<option value="${y}">${y}</option>`;
  year.innerHTML = options;
  if (selected) year.value = selected;
}

function fillBirthSelectors(){
  const day=document.getElementById('birthDay');
  const month=document.getElementById('birthMonth');
  const year=document.getElementById('birthYear');
  if(!day || !month || !year) return;

  day.innerHTML = '<option value="">Día</option>' + Array.from({length:31},(_,i)=>`<option value="${i+1}">${String(i+1).padStart(2,'0')}</option>`).join('');
  month.innerHTML = monthNames.map((m,i)=> i===0 ? '<option value="">Mes</option>' : `<option value="${i}">${m}</option>`).join('');

  actualizarAniosNacimiento();

  day.value = '';
  month.value = '';
  year.value = '';

  [day,month,year].forEach(el=>el.addEventListener('change',updateAgeFromBirth));
  updateAgeFromBirth();
}
function updateAgeFromBirth(){
  const d = +document.getElementById('birthDay')?.value;
  const m = +document.getElementById('birthMonth')?.value;
  const y = +document.getElementById('birthYear')?.value;
  const ageField = document.getElementById('ageField');
  if(!ageField) return;
  if(!d || !m || !y){
    ageField.value = '';
    return;
  }
  if(!fechaCalendarioValida(y, m, d)){ ageField.value = ''; return; }
  const today = hoyEnLima();
  let age = today.getFullYear() - y;
  const hasHadBirthday = (today.getMonth()+1 > m) || ((today.getMonth()+1 === m) && (today.getDate() >= d));
  if(!hasHadBirthday) age--;
  ageField.value = age + ' años';
}

fillBirthSelectors();

function showSettingsTab(tab, el){
  document.querySelectorAll('.settings-panel').forEach(p=>{
    p.classList.add('hidden');
    p.classList.remove('active');
  });
  const target = document.getElementById('settings-' + tab);
  if(target){
    target.classList.remove('hidden');
    target.classList.add('active');
  }
  document.querySelectorAll('.settings-tab').forEach(b=>b.classList.remove('active'));
  if(el) el.classList.add('active');
}


function getUpcomingBirthdays(list){
  const today = hoyEnLima();
  return list.map(p => {
    const birth = new Date(p.birthDate + 'T00:00:00');
    const nextBirthday = new Date(today.getFullYear(), birth.getMonth(), birth.getDate());
    if(nextBirthday < new Date(today.getFullYear(), today.getMonth(), today.getDate())){
      nextBirthday.setFullYear(today.getFullYear() + 1);
    }
    const diffMs = nextBirthday - new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const daysLeft = Math.round(diffMs / (1000*60*60*24));
    const turning = nextBirthday.getFullYear() - birth.getFullYear();
    return {...p, nextBirthday, daysLeft, turning};
  }).filter(p => p.daysLeft >= 0 && p.daysLeft <= 15)
    .sort((a,b) => a.daysLeft - b.daysLeft);
}

let mostrarTodosCumpleanos = false;
function alternarCumpleanos(){
  mostrarTodosCumpleanos=!mostrarTodosCumpleanos;
  renderUpcomingBirthdays();
}
function renderUpcomingBirthdays(){
  const el = document.getElementById('upcomingBirthdays');
  if(!el) return;
  const months = ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];
  const upcoming = getUpcomingBirthdays(patients);
  const toggle=document.getElementById('birthdayToggle');
  if(toggle){toggle.classList.toggle('hidden',upcoming.length<=3);toggle.textContent=mostrarTodosCumpleanos?'Ver menos':'Ver todos';toggle.setAttribute('aria-expanded',String(mostrarTodosCumpleanos));}
  if(!upcoming.length){
    el.innerHTML = '<div class="card empty-birthday">No hay cumpleaños en los próximos 15 días.</div>';
    return;
  }
  el.innerHTML = (mostrarTodosCumpleanos ? upcoming : upcoming.slice(0,3)).map(p => {
    const d = p.nextBirthday.getDate();
    const m = months[p.nextBirthday.getMonth()];
    const badge = p.daysLeft === 0 ? 'Hoy' : p.daysLeft === 1 ? 'Mañana' : 'En ' + p.daysLeft + ' días';
    return `
      <div class="birthday-card birthday-compact card">
        <div class="birthday-compact-date"><strong>${String(d).padStart(2,'0')}</strong> ${m}</div>
        <div class="birthday-compact-name">${esc(p.name)}</div>
        <div class="birthday-compact-badge">${badge}</div>
        <button class="btn light birthday-compact-button" type="button" onclick="viewPatient(${esc(JSON.stringify(String(p.dni)))})">Ver ficha</button>
      </div>
    `;
  }).join('');
}


let selectedStaff = null;

/*
  Especialistas:
  La fuente de verdad es Google Sheets.
  El frontend recibe los registros a través de:
  GitHub Pages → Cloudflare Worker → Apps Script → Google Sheets.
*/
let specialists = [];
let specialistsLoaded = false;
let specialistsLoadingPromise = null;

async function cargarEspecialistasDesdeApi({ force = false } = {}) {
  if (specialistsLoaded && !force) {
    return specialists;
  }

  if (specialistsLoadingPromise && !force) {
    return specialistsLoadingPromise;
  }

  specialistsLoadingPromise = (async () => {
    const resultado = await enviarApi('listarEspecialistas');

    const registros = Array.isArray(resultado?.especialistas)
      ? resultado.especialistas
      : [];

    specialists = registros.map(item => ({
      id: String(item.idEspecialista || '').trim(),
      name: String(item.nombre || '').trim(),
      specialty: String(item.especialidad || '').trim(),
      active: String(item.estado || '').trim().toLowerCase() === 'activo'
    }));

    specialistsLoaded = true;

    renderStaffOptions();
    renderAppointmentSpecialists();
    renderSpecialistsSettings();

    return specialists;
  })();

  try {
    return await specialistsLoadingPromise;
  } finally {
    specialistsLoadingPromise = null;
  }
}


let diagnostics = [
  { id: 1, name: 'Piel seca', category: 'Tipo de piel', active: true },
  { id: 2, name: 'Piel mixta', category: 'Tipo de piel', active: true },
  { id: 3, name: 'Rosácea', category: 'Condición', active: true },
  { id: 4, name: 'Manchas', category: 'Condición', active: true }
];

let treatmentsCatalog = [];
let productsCatalog = [];
let servicesCatalogLoaded = false;
let servicesCatalogPromise = null;
let promotionsLoaded = false;
let promotionsPromise = null;

function asegurarCatalogoServicios(){
  if(servicesCatalogLoaded) return Promise.resolve();
  if(!servicesCatalogPromise) servicesCatalogPromise=cargarCatalogoServicios().finally(()=>{servicesCatalogPromise=null});
  return servicesCatalogPromise;
}
function asegurarPromociones(){
  if(promotionsLoaded) return Promise.resolve();
  if(!promotionsPromise) promotionsPromise=cargarPromociones().finally(()=>{promotionsPromise=null});
  return promotionsPromise;
}
function actualizarCatalogoFicha(){
  document.querySelectorAll('#appointmentDetailContent .ficha-item').forEach(row=>{
    const select=row.querySelector('.item-name');
    const catalogo=row.dataset.tipo==='producto'?productsCatalog:treatmentsCatalog;
    catalogo.filter(x=>x.active).forEach(x=>{
      if([...select.options].some(o=>o.value===String(x.id))) return;
      const opcion=document.createElement('option'); opcion.value=String(x.id); opcion.textContent=x.name; select.appendChild(opcion);
    });
  });
}
async function cargarDatosSeccion(seccion){
  const tareas=seccion==='appointment' ? [cargarSedesDesdeApi, cargarMediosPagoDesdeApi, asegurarCatalogoServicios, asegurarPromociones] :
    seccion==='settings' ? [cargarSedesDesdeApi, cargarMediosPagoDesdeApi, cargarEstadosCitaDesdeApi, asegurarCatalogoServicios, asegurarPromociones] : [cargarEstadosCitaDesdeApi];
  const estado=seccion==='appointment' ? document.getElementById('appointmentLoadStatus') : null;
  if(estado) estado.textContent='Cargando datos para la atención…';
  const resultados=await Promise.allSettled(tareas.map(fn=>fn()));
  if(resultados.some(r=>r.status==='rejected')) {
    if(estado) estado.innerHTML='No se pudieron cargar algunos datos. <button type="button" class="btn light" onclick="cargarDatosSeccion(\'appointment\')">Reintentar</button>';
    else toast('No se pudieron cargar algunos datos. Vuelve a abrir la sección para reintentar.');
  } else if(estado) estado.textContent='';
}

async function cargarCatalogoServicios() {
  const resultado = await enviarApi('listarCatalogoServicios');
  treatmentsCatalog = resultado.catalogo.treatment;
  productsCatalog = resultado.catalogo.product;
  servicesCatalogLoaded = true;
  renderTreatmentsSettings();
  renderProductsSettings();
  renderTreatments();
  renderProducts();
}

let branchesCatalog = [];
let branchesLoaded = false;
let branchesLoadingPromise = null;

async function cargarSedesDesdeApi({ force = false } = {}) {
  if (branchesLoaded && !force) {
    return branchesCatalog;
  }

  if (branchesLoadingPromise && !force) {
    return branchesLoadingPromise;
  }

  branchesLoadingPromise = (async () => {
    const resultado = await enviarApi('listarSedes');

    if (!Array.isArray(resultado?.sedes)) throw new Error('No se pudo leer la lista de sedes.');
    const registros = resultado.sedes;

    branchesCatalog = registros.map(item => ({
      id: String(item.idSede || '').trim(),
      name: String(item.nombre || '').trim(),
      active: String(item.estado || '').trim().toLowerCase() === 'activo'
    }));

    branchesLoaded = true;

    renderPatientBranches();
    renderBranchSelectors();
    renderGeneralSettings();

    return branchesCatalog;
  })();

  try {
    return await branchesLoadingPromise;
  } finally {
    branchesLoadingPromise = null;
  }
}

function renderPatientBranches(){
  const container = document.getElementById('patientBranchChoices');
  const message = document.getElementById('patientBranchMessage');
  const retry = document.getElementById('patientBranchRetry');
  if(!container) return;
  const activeBranches = branchesCatalog.filter(s => s.active);
  container.replaceChildren();
  message.classList.toggle('hidden', activeBranches.length > 0);
  message.textContent = activeBranches.length ? '' : 'No hay sedes disponibles. Consulta al personal.';
  retry.classList.toggle('hidden', activeBranches.length > 0);
  activeBranches.forEach(s => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'patient-branch-button';
    button.textContent = s.name;
    button.setAttribute('aria-pressed', String(s.name === selectedPatientBranch));
    button.classList.toggle('selected', s.name === selectedPatientBranch);
    button.addEventListener('click', () => {
      selectedPatientBranch = s.name;
      document.getElementById('patientSaveError').classList.add('hidden');
      renderPatientBranches();
    });
    container.appendChild(button);
  });
}
async function retryPatientBranches(){
  const container = document.getElementById('patientBranchChoices');
  const message = document.getElementById('patientBranchMessage');
  const retry = document.getElementById('patientBranchRetry');
  container.textContent = 'Cargando sedes…';
  message.classList.add('hidden');
  retry.classList.add('hidden');
  try { await cargarSedesDesdeApi({ force: !branchesLoadingPromise }); }
  catch (error) {
    container.textContent = '';
    message.textContent = 'No se pudieron cargar las sedes. Revisa la conexión e inténtalo nuevamente.';
    message.classList.remove('hidden');
    retry.classList.remove('hidden');
  }
}

function renderBranchSelectors(){
  const activeBranches = branchesCatalog.filter(s => s.active);

  const appointment = document.getElementById('appointmentBranch');
  if(appointment){
    const previous = appointment.value;
    appointment.innerHTML = activeBranches
      .map(s => `<option value="${esc(s.name)}">${esc(s.name)}</option>`)
      .join('');

    if(activeBranches.some(s => s.name === previous)){
      appointment.value = previous;
    } else {
      const paciente=patients.find(p=>String(p.dni)===String(selectedPatientDni));
      if(paciente && activeBranches.some(s=>s.name===paciente.branch)) appointment.value=paciente.branch;
    }
  }

  const patientEdit = document.getElementById('editPatientBranch');
  if(patientEdit && patientEdit.tagName === 'SELECT'){
    const previous = patientEdit.value;
    patientEdit.innerHTML = activeBranches
      .map(s => `<option value="${esc(s.name)}">${esc(s.name)}</option>`)
      .join('');

    if(activeBranches.some(s => s.name === previous)){
      patientEdit.value = previous;
    }
  }
}
let paymentMethodsCatalog = [];
let paymentMethodsLoaded = false;
let paymentMethodsLoadingPromise = null;

async function cargarMediosPagoDesdeApi({ force = false } = {}) {
  if (paymentMethodsLoaded && !force) {
    return paymentMethodsCatalog;
  }

  if (paymentMethodsLoadingPromise && !force) {
    return paymentMethodsLoadingPromise;
  }

  paymentMethodsLoadingPromise = (async () => {
    const resultado = await enviarApi('listarMediosPago');

    const registros = Array.isArray(resultado?.mediosPago)
      ? resultado.mediosPago
      : [];

    paymentMethodsCatalog = registros.map(item => ({
      id: String(item.idMedioPago || '').trim(),
      name: String(item.nombre || '').trim(),
      active: String(item.estado || '').trim().toLowerCase() === 'activo'
    }));

    paymentMethodsLoaded = true;

    renderPaymentMethodsSettings();
    renderAppointmentPaymentMethods();

    return paymentMethodsCatalog;
  })();

  try {
    return await paymentMethodsLoadingPromise;
  } finally {
    paymentMethodsLoadingPromise = null;
  }
}

function renderPaymentMethodsSettings(){
  const payments = document.getElementById('paymentMethodsList');
  if(!payments) return;

  if(!paymentMethodsCatalog.length){
    payments.innerHTML =
      '<div class="empty">No hay medios de pago registrados.</div>';
    return;
  }

  payments.innerHTML = paymentMethodsCatalog.map(item => `
    <div class="settings-mini-row">
      <span>
        ${esc(item.name)}
        <small class="muted"> · ${item.active ? 'Activo' : 'Inactivo'}</small>
      </span>
      <button
        class="btn btn-inline-edit"
        type="button"
        onclick="openSimpleListModal('payment', '${String(item.id).replace(/'/g, "\'")}')">
        Editar
      </button>
    </div>
  `).join('');
}

function renderAppointmentPaymentMethods(){
  const select = document.getElementById('appointmentPayment');
  if(!select) return;

  const activeMethods = paymentMethodsCatalog.filter(item => item.active);
  const previous = select.value;

  select.innerHTML =
    '<option value="">Seleccionar</option>' +
    activeMethods
      .map(item =>
        `<option value="${esc(item.name)}">${esc(item.name)}</option>`
      )
      .join('');

  if(activeMethods.some(item => item.name === previous)){
    select.value = previous;
  }
}
let appointmentStatusesCatalog = [];
let appointmentStatusesLoaded = false;
let appointmentStatusesLoadingPromise = null;

async function cargarEstadosCitaDesdeApi({ force = false } = {}) {
  if (appointmentStatusesLoaded && !force) {
    return appointmentStatusesCatalog;
  }

  if (appointmentStatusesLoadingPromise && !force) {
    return appointmentStatusesLoadingPromise;
  }

  appointmentStatusesLoadingPromise = (async () => {
    const resultado = await enviarApi('listarEstadosCita');

    const registros = Array.isArray(resultado?.estadosCita)
      ? resultado.estadosCita
      : [];

    appointmentStatusesCatalog = registros.map(item => ({
      id: String(item.idEstadoCita || '').trim(),
      name: String(item.nombre || '').trim(),
      active: String(item.estado || '').trim().toLowerCase() === 'activo'
    }));

    appointmentStatusesLoaded = true;

    renderAppointmentStatusesSettings();
    renderAppointmentStatusOptions();

    return appointmentStatusesCatalog;
  })();

  try {
    return await appointmentStatusesLoadingPromise;
  } finally {
    appointmentStatusesLoadingPromise = null;
  }
}

function renderAppointmentStatusesSettings(){
  const statuses = document.getElementById('statusesList');
  if(!statuses) return;

  if(!appointmentStatusesCatalog.length){
    statuses.innerHTML =
      '<div class="empty">No hay estados de cita registrados.</div>';
    return;
  }

  statuses.innerHTML = appointmentStatusesCatalog.map(item => `
    <div class="settings-mini-row">
      <span>
        ${esc(item.name)}
        <small class="muted"> · ${item.active ? 'Activo' : 'Inactivo'}</small>
      </span>
      <button
        class="btn btn-inline-edit"
        type="button"
        onclick="openSimpleListModal('status', '${String(item.id).replace(/'/g, "\'")}')">
        Editar
      </button>
    </div>
  `).join('');
}

function renderAppointmentStatusOptions(){
  const activeStatuses = appointmentStatusesCatalog.filter(item => item.active);

  const possibleIds = [
    'appointmentStatus',
    'statusAppointment',
    'appointmentState'
  ];

  for(const id of possibleIds){
    const select = document.getElementById(id);
    if(!select) continue;

    const previous = select.value;

    select.innerHTML =
      '<option value="">Seleccionar</option>' +
      activeStatuses
        .map(item => `<option value="${esc(item.name)}">${esc(item.name)}</option>`)
        .join('');

    if(activeStatuses.some(item => item.name === previous)){
      select.value = previous;
    }
  }
}
let consentVersion = 'Consentimiento v1.0';
let consentText = 'He sido informado(a) sobre el procedimiento, sus posibles reacciones y cuidados posteriores. Acepto realizarme el tratamiento de forma voluntaria.';

let currentCatalogType = null;
let specialistEditId = null;
let catalogEditId = null;
let generalEditType = null;
let generalEditIndex = null;

function renderStaffOptions(){
  const box = document.getElementById('staffOptions');
  if(!box) return;

  const activeSpecialists = specialists.filter(s => s.active);

  if(!activeSpecialists.length){
    box.innerHTML = `
      <div class="muted" style="padding:12px 0">
        No hay especialistas activos disponibles.
      </div>`;
    return;
  }

  box.innerHTML = activeSpecialists.map(s =>
    `<button type="button" onclick="selectStaff('${String(s.name).replace(/'/g, "\'")}')">${esc(s.name)}</button>`
  ).join('');
}

async function showStaffSelector(){
  const modal = document.getElementById('staffSelector');
  const box = document.getElementById('staffOptions');

  modal?.classList.remove('hidden');

  if(box){
    box.innerHTML = `
      <div class="staff-loading" role="status"><span class="staff-spinner" aria-hidden="true"></span><span>Cargando especialistas…</span></div>`;
  }

  try{
    await cargarEspecialistasDesdeApi();
    renderStaffOptions();
  }catch(error){
    console.error('Error al cargar especialistas:', error);

    if(box){
      box.innerHTML = `
        <div class="staff-loading" role="status">No se pudieron cargar los especialistas.<button type="button" class="staff-retry" onclick="showStaffSelector()">Reintentar</button></div>`;
    }

    toast(
      error.message ||
      'No se pudieron cargar los especialistas.'
    );
  }
}

function closeStaffSelector(){
  document.getElementById('staffSelector')?.classList.add('hidden');
}

function selectStaff(name){
  selectedStaff = name;
  closeStaffSelector();
  showAdmin('home');
  cargarPacientesPersonal();
}

async function cargarPacientesPersonal(){
  const estado=document.getElementById('patientLoadStatus');
  if(!patientsLoaded && estado) {
    estado.textContent='Cargando pacientes…';
    const birthdays=document.getElementById('upcomingBirthdays');
    if(birthdays) birthdays.textContent='Cargando cumpleaños…';
  }
  try { await cargarPacientesDesdeApi(); if(estado) estado.innerHTML=''; }
  catch(error){
    if(estado) estado.innerHTML='No se pudieron cargar los pacientes. <button type="button" class="btn light" onclick="cargarPacientesPersonal()">Reintentar</button>';
    const birthdays=document.getElementById('upcomingBirthdays'); if(birthdays) birthdays.textContent='No se pudieron cargar los cumpleaños.';
  }
}

function renderAppointmentSpecialists(){
  const select = document.getElementById('appointmentSpecialist');
  if(!select) return;

  const activeSpecialists = specialists.filter(s => s.active);

  if(!activeSpecialists.length){
    select.innerHTML =
      '<option value="">Sin especialistas disponibles</option>';
    return;
  }

  select.innerHTML = activeSpecialists
    .map(s =>
      `<option value="${esc(s.id)}">${esc(s.name)}</option>`
    )
    .join('');
}

function renderSpecialistsSettings(){
  const list = document.getElementById('specialistsSettingsList');
  if(!list) return;

  if(!specialists.length){
    list.innerHTML =
      '<div class="empty">No hay especialistas registrados.</div>';
    return;
  }

  list.innerHTML = specialists.map(s => `
    <div class="settings-list__row">
      <div>${esc(s.name)}</div>
      <div>${esc(s.specialty || '—')}</div>
      <div><span class="status-pill">${s.active ? 'Activa' : 'Inactiva'}</span></div>
      <div>
        <button
          class="btn light"
          type="button"
          onclick="editSpecialist('${String(s.id).replace(/'/g, "\'")}')">
          Editar
        </button>
      </div>
    </div>
  `).join('');
}

function renderDiagnosticsSettings(){
  const list = document.getElementById('diagnosticsSettingsList');
  if(!list) return;
  list.innerHTML = diagnostics.map(d => `
    <div class="settings-list__row">
      <div>${d.name}</div>
      <div>${d.category}</div>
      <div><span class="status-pill">${d.active ? 'Activo' : 'Inactivo'}</span></div>
      <div><button class="btn light" type="button" onclick="openCatalogModal('diagnostic', ${d.id})">Editar</button></div>
    </div>
  `).join('');
}

function renderTreatmentsSettings(){
  const list = document.getElementById('treatmentsSettingsList');
  if(!list) return;
  list.innerHTML = treatmentsCatalog.map(t => `
    <div class="settings-list__row">
      <div>${esc(t.name)}</div>
      <div>S/${t.price}</div>
      <div><span class="status-pill">${t.active ? 'Activo' : 'Inactivo'}</span></div>
      <div><button class="btn light" type="button" onclick="openCatalogModal('treatment', ${t.id})">Editar</button></div>
    </div>
  `).join('');
}

function renderProductsSettings(){
  const list = document.getElementById('productsSettingsList');
  if(!list) return;
  list.innerHTML = productsCatalog.map(p => `
    <div class="settings-list__row">
      <div>${esc(p.name)}</div>
      <div>S/${p.price}</div>
      <div><span class="status-pill">${p.active ? 'Activo' : 'Inactivo'}</span></div>
      <div><button class="btn light" type="button" onclick="openCatalogModal('product', ${p.id})">Editar</button></div>
    </div>
  `).join('');
}

function renderAttentionDiagnostics(){
  const box = document.getElementById('attentionDiagnosticChips');
  if(!box) return;
  box.innerHTML = diagnostics
    .filter(d => d.active)
    .map(d => `<button class="chip${['Piel mixta','Manchas'].includes(d.name) ? ' active' : ''}" type="button">${d.name}</button>`)
    .join('');
}

function renderAttentionCatalogs(){
  const tSelect = document.getElementById('attentionTreatmentSelect');
  const pSelect = document.getElementById('attentionProductSelect');
  const tPrice = document.getElementById('attentionTreatmentPrice');
  const pPrice = document.getElementById('attentionProductPrice');

  if(tSelect){
    const activeT = treatmentsCatalog.filter(t => t.active);
    tSelect.innerHTML = activeT.map(t => `<option value="${t.id}">${t.name}</option>`).join('');
    if(activeT.length && tPrice) tPrice.value = activeT[0].price;
    tSelect.onchange = function(){
      const selected = activeT.find(t => String(t.id) === this.value);
      if(selected && tPrice) tPrice.value = selected.price;
    };
  }

  if(pSelect){
    const activeP = productsCatalog.filter(p => p.active);
    pSelect.innerHTML = activeP.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    if(activeP.length && pPrice) pPrice.value = activeP[0].price;
    pSelect.onchange = function(){
      const selected = activeP.find(p => String(p.id) === this.value);
      if(selected && pPrice) pPrice.value = selected.price;
    };
  }
}

function renderGeneralSettings(){
  const branches = document.getElementById('branchesList');
  const payments = document.getElementById('paymentMethodsList');
  const statuses = document.getElementById('statusesList');
  const consentBox = document.getElementById('consentVersionBox');

  if(branches){
    branches.innerHTML = branchesCatalog.length
      ? branchesCatalog.map(item => `
          <div class="settings-mini-row">
            <span>
              ${esc(item.name)}
              <small class="muted"> · ${item.active ? 'Activa' : 'Inactiva'}</small>
            </span>
            <button
              class="btn btn-inline-edit"
              type="button"
              onclick="openSimpleListModal('branch', '${String(item.id).replace(/'/g, "\'")}')">
              Editar
            </button>
          </div>
        `).join('')
      : '<div class="empty">No hay sedes registradas.</div>';
  }

  if(payments){
    renderPaymentMethodsSettings();
  }

  if(statuses){
    renderAppointmentStatusesSettings();
  }

  if(consentBox){
    consentBox.textContent = 'Versión actual: ' + consentVersion;
  }
}

function showGeneralSaved(){
  alert('Configuración general guardada correctamente.');
}


function asegurarGeneralStatusField(){
  const modal = document.getElementById('generalItemModal');
  const input = document.getElementById('generalModalInput');

  if(!modal || !input) return null;

  let wrap = document.getElementById('generalStatusWrap');
  let select = document.getElementById('generalStatus');

  if(!wrap){
    wrap = document.createElement('div');
    wrap.id = 'generalStatusWrap';
    wrap.style.marginTop = '14px';

    const label = document.createElement('label');
    label.textContent = 'ESTADO';
    label.style.display = 'block';
    label.style.marginBottom = '8px';

    select = document.createElement('select');
    select.id = 'generalStatus';
    select.innerHTML = `
      <option value="active">Activo</option>
      <option value="inactive">Inactivo</option>
    `;
    select.style.width = '100%';

    wrap.appendChild(label);
    wrap.appendChild(select);

    // Insertarlo inmediatamente después del input, dentro del mismo modal.
    // Antes se insertaba después del contenedor padre y podía quedar fuera
    // de la tarjeta visible del modal.
    input.insertAdjacentElement('afterend', wrap);
  }

  return {
    wrap,
    select: document.getElementById('generalStatus')
  };
}

function openSimpleListModal(type, index = null){
  generalEditType = type;
  generalEditIndex = index;

  const branchItem =
    type === 'branch' && index !== null
      ? branchesCatalog.find(s => String(s.id) === String(index))
      : null;

  const paymentItem =
    type === 'payment' && index !== null
      ? paymentMethodsCatalog.find(p => String(p.id) === String(index))
      : null;

  const statusItem =
    type === 'status' && index !== null
      ? appointmentStatusesCatalog.find(s => String(s.id) === String(index))
      : null;

  const cfg = {
    branch: {
      title: index === null ? 'Nueva sede' : 'Editar sede',
      label: 'SEDE',
      placeholder: 'Ej. Sede 3'
    },
    payment: {
      title: index === null ? 'Nuevo medio de pago' : 'Editar medio de pago',
      label: 'MEDIO DE PAGO',
      placeholder: 'Ej. Transferencia'
    },
    status: {
      title: index === null ? 'Nuevo estado de cita' : 'Editar estado de cita',
      label: 'ESTADO DE CITA',
      placeholder: 'Ej. Reprogramada'
    }
  }[type];

  document.getElementById('generalModalTitle').textContent = cfg.title;
  document.getElementById('generalModalLabel').textContent = cfg.label;

  const input = document.getElementById('generalModalInput');
  input.placeholder = cfg.placeholder;

  if(type === 'branch'){
    input.value = branchItem?.name || '';
  }else if(type === 'payment'){
    input.value = paymentItem?.name || '';
  }else if(type === 'status'){
    input.value = statusItem?.name || '';
  }

  const statusField = asegurarGeneralStatusField();

  if(statusField){
    const usesStatus =
      type === 'branch' ||
      type === 'payment' ||
      type === 'status';

    statusField.wrap.style.display = usesStatus ? '' : 'none';

    if(usesStatus){
      const currentActive =
        type === 'branch'
          ? (branchItem?.active ?? true)
          : type === 'payment'
            ? (paymentItem?.active ?? true)
            : (statusItem?.active ?? true);

      statusField.select.value =
        currentActive
          ? 'active'
          : 'inactive';
    }
  }

  document.getElementById('generalItemModal').classList.remove('hidden');
  setTimeout(() => input.focus(), 0);
}

function closeSimpleListModal(){
  document.getElementById('generalItemModal')?.classList.add('hidden');
}

async function saveSimpleListItem(){
  const input = document.getElementById('generalModalInput');
  const value = String(input?.value || '').trim();

  if(!value){
    alert('Completa el dato.');
    input?.focus();
    return;
  }

  const estadoSeleccionado =
    document.getElementById('generalStatus')?.value === 'inactive'
      ? 'Inactivo'
      : 'Activo';

  if(generalEditType === 'branch'){
    const existing =
      generalEditIndex !== null && generalEditIndex !== undefined
        ? branchesCatalog.find(
            s => String(s.id) === String(generalEditIndex)
          )
        : null;

    const sedeApi = {
      idSede: existing?.id || '',
      nombre: value,
      estado: estadoSeleccionado
    };

    try{
      await enviarApi('guardarSede', { sede: sedeApi });
      await cargarSedesDesdeApi({ force: true });

      generalEditIndex = null;
      closeSimpleListModal();

      toast(
        sedeApi.idSede
          ? 'Sede actualizada correctamente.'
          : 'Sede registrada correctamente.'
      );
    }catch(error){
      console.error('Error al guardar sede:', error);
      toast(error.message || 'No se pudo guardar la sede.');
    }

    return;
  }

  if(generalEditType === 'payment'){
    const existing =
      generalEditIndex !== null && generalEditIndex !== undefined
        ? paymentMethodsCatalog.find(
            p => String(p.id) === String(generalEditIndex)
          )
        : null;

    const medioPagoApi = {
      idMedioPago: existing?.id || '',
      nombre: value,
      estado: estadoSeleccionado
    };

    try{
      await enviarApi(
        'guardarMedioPago',
        { medioPago: medioPagoApi }
      );

      await cargarMediosPagoDesdeApi({
        force: true
      });

      generalEditIndex = null;
      closeSimpleListModal();

      toast(
        medioPagoApi.idMedioPago
          ? 'Medio de pago actualizado correctamente.'
          : 'Medio de pago registrado correctamente.'
      );
    }catch(error){
      console.error(
        'Error al guardar medio de pago:',
        error
      );

      toast(
        error.message ||
        'No se pudo guardar el medio de pago.'
      );
    }

    return;
  }

  if(generalEditType === 'status'){
    const existing =
      generalEditIndex !== null && generalEditIndex !== undefined
        ? appointmentStatusesCatalog.find(
            s => String(s.id) === String(generalEditIndex)
          )
        : null;

    const estadoCitaApi = {
      idEstadoCita: existing?.id || '',
      nombre: value,
      estado: estadoSeleccionado
    };

    try{
      await enviarApi(
        'guardarEstadoCita',
        { estadoCita: estadoCitaApi }
      );

      await cargarEstadosCitaDesdeApi({
        force: true
      });

      generalEditIndex = null;
      closeSimpleListModal();

      toast(
        estadoCitaApi.idEstadoCita
          ? 'Estado de cita actualizado correctamente.'
          : 'Estado de cita registrado correctamente.'
      );
    }catch(error){
      console.error(
        'Error al guardar estado de cita:',
        error
      );

      toast(
        error.message ||
        'No se pudo guardar el estado de cita.'
      );
    }

    return;
  }
}

function openConsentModal(){
  document.getElementById('consentVersionInput').value = consentVersion;
  document.getElementById('consentTextInput').value = consentText;
  document.getElementById('consentModal').classList.remove('hidden');
}

function closeConsentModal(){
  document.getElementById('consentModal')?.classList.add('hidden');
}

async function cargarPromociones() {
  const resultado = await enviarApi('listarPromociones');
  promotions = Array.isArray(resultado.promociones) ? resultado.promociones : [];
  promotionsLoaded = true;
  renderPromotions();
}

function renderPromotions() {
  const list = document.getElementById('promotionsList');
  list.innerHTML = promotions.length ? promotions.map(p => `
    <div class="settings-mini-row"><span>${esc(p.nombre)} · ${p.tipo === 'porcentaje' ? esc(p.valor) + '%' : 'S/ ' + Number(p.valor).toFixed(2)}
    <small class="muted"> · ${p.activa ? 'Activa' : 'Inactiva'}</small></span>
    <button type="button" class="btn btn-inline-edit" onclick="openPromotionModal(${esc(JSON.stringify(String(p.id)))})">Editar</button></div>`).join('')
    : '<div class="empty">No hay promociones registradas.</div>';
  const select = document.getElementById('discountMode');
  const previous = select.value;
  select.innerHTML = '<option value="none">Sin descuento</option><option value="monto">Monto fijo</option><option value="porcentaje">Porcentaje</option>' +
    promotions.filter(p => p.activa).map(p =>
      `<option value="promo:${esc(p.id)}">${esc(p.nombre)} · ${p.tipo === 'porcentaje' ? esc(p.valor) + '%' : 'S/ ' + Number(p.valor).toFixed(2)}</option>`).join('');
  select.value = [...select.options].some(option => option.value === previous) ? previous : 'none';
  if (select.value !== previous) changeDiscountMode();
}

function openPromotionModal(id = null) {
  const promotion = promotions.find(p => String(p.id) === String(id));
  promotionRequestId = id || 'PR-' + Date.now() + '-' + Math.floor(Math.random() * 1000000);
  document.getElementById('promotionTitle').textContent = id ? 'Editar promoción' : 'Nueva promoción';
  document.getElementById('promotionName').value = promotion?.nombre || '';
  document.getElementById('promotionType').value = promotion?.tipo || 'porcentaje';
  document.getElementById('promotionValue').value = promotion?.valor ?? '';
  document.getElementById('promotionStatus').value = promotion?.activa === false ? 'inactive' : 'active';
  updatePromotionValueLabel();
  document.getElementById('promotionModal').classList.remove('hidden');
}

function closePromotionModal() {
  document.getElementById('promotionModal').classList.add('hidden');
}

function updatePromotionValueLabel() {
  document.getElementById('promotionValueLabel').textContent =
    document.getElementById('promotionType').value === 'porcentaje' ? 'DESCUENTO (%)' : 'DESCUENTO (S/)';
}

async function savePromotion() {
  const nombre = document.getElementById('promotionName').value.trim();
  const tipo = document.getElementById('promotionType').value;
  const input = document.getElementById('promotionValue').value;
  const valor = Number(input);
  if (!nombre || input === '' || !Number.isFinite(valor) || valor < 0 || (tipo === 'porcentaje' && valor > 100)) {
    toast('Ingresa un nombre y un descuento válido.');
    return;
  }
  const button = document.getElementById('savePromotionButton');
  if (button.disabled) return;
  button.disabled = true;
  try {
    await enviarApi('guardarPromocion', { promocion: {
      id: promotionRequestId, nombre, tipo, valor,
      activa: document.getElementById('promotionStatus').value === 'active'
    } });
    await cargarPromociones();
    closePromotionModal();
    toast('Promoción guardada correctamente.');
  } catch (error) {
    toast(error.message || 'No se pudo guardar la promoción.');
  } finally {
    button.disabled = false;
  }
}

function saveConsent(){
  const version = String(document.getElementById('consentVersionInput')?.value || '').trim();
  const text = String(document.getElementById('consentTextInput')?.value || '').trim();
  if(!version || !text){
    alert('Completa la versión y el texto del consentimiento.');
    return;
  }
  consentVersion = version;
  consentText = text;
  renderGeneralSettings();
  closeConsentModal();
}

let pendingCatalogId = null;

function openCatalogModal(type, id = null){
  currentCatalogType = type;
  catalogEditId = id;
  pendingCatalogId = id || Date.now() * 1000 + Math.floor(Math.random() * 1000);
  const title = document.getElementById('catalogModalTitle');
  const eyebrow = document.getElementById('catalogModalEyebrow');
  const nameLabel = document.getElementById('catalogNameLabel');
  const field2Label = document.getElementById('catalogField2Label');
  const nameInput = document.getElementById('catalogName');
  const field2Input = document.getElementById('catalogField2');
  const statusInput = document.getElementById('catalogStatus');
  const modal = document.getElementById('catalogItemModal');

  const config = {
    diagnostic: { eyebrow: 'EVALUACIÓN', title: id ? 'Editar diagnóstico' : 'Nuevo diagnóstico', label1: 'DIAGNÓSTICO', label2: 'CATEGORÍA', placeholder1: 'Ej. Acné hormonal', placeholder2: 'Ej. Condición', source: diagnostics },
    treatment: { eyebrow: 'SERVICIOS', title: id ? 'Editar tratamiento' : 'Nuevo tratamiento', label1: 'TRATAMIENTO', label2: 'PRECIO', placeholder1: 'Ej. Dermaplaning', placeholder2: 'Ej. 120', source: treatmentsCatalog },
    product: { eyebrow: 'VENTA', title: id ? 'Editar producto' : 'Nuevo producto', label1: 'PRODUCTO', label2: 'PRECIO', placeholder1: 'Ej. Gel limpiador', placeholder2: 'Ej. 55', source: productsCatalog }
  }[type];

  eyebrow.textContent = config.eyebrow;
  title.textContent = config.title;
  nameLabel.textContent = config.label1;
  field2Label.textContent = config.label2;
  nameInput.placeholder = config.placeholder1;
  field2Input.placeholder = config.placeholder2;

  if(id){
    const item = config.source.find(x => x.id === id);
    nameInput.value = item?.name || '';
    field2Input.value = type === 'diagnostic' ? (item?.category || '') : (item?.price ?? '');
    statusInput.value = item?.active ? 'active' : 'inactive';
  } else {
    nameInput.value = '';
    field2Input.value = '';
    statusInput.value = 'active';
  }

  modal.classList.remove('hidden');
  setTimeout(() => nameInput.focus(), 0);
}

function closeCatalogModal(){
  document.getElementById('catalogItemModal')?.classList.add('hidden');
}

async function saveCatalogItem(){
  const name = String(document.getElementById('catalogName')?.value || '').trim();
  const field2 = String(document.getElementById('catalogField2')?.value || '').trim();
  const active = document.getElementById('catalogStatus')?.value === 'active';

  if(!name){
    alert('Completa el nombre del registro.');
    document.getElementById('catalogName')?.focus();
    return;
  }

  if(currentCatalogType === 'treatment' || currentCatalogType === 'product'){
    if(!servicesCatalogLoaded){
      try {
        await cargarCatalogoServicios();
      } catch(error) {
        toast(error.message || 'No se pudo cargar el catálogo. Inténtalo de nuevo.');
        return;
      }
    }
    const price = Number(field2);
    if(field2 === '' || !Number.isFinite(price) || price < 0){
      alert('Ingresa un precio válido.');
      return;
    }
    const item = {
      id: pendingCatalogId,
      name, price, active,
      isNew: !catalogEditId
    };
    const button = document.querySelector('#catalogItemModal button[onclick="saveCatalogItem()"]');
    if(button?.disabled) return;
    if(button) button.disabled = true;
    try {
      await enviarApi('guardarCatalogoServicio', { tipo: currentCatalogType, item });
      await cargarCatalogoServicios();
      catalogEditId = null;
      closeCatalogModal();
      toast('Registro guardado correctamente.');
    } catch(error) {
      toast(error.message || 'No se pudo guardar el registro.');
    } finally {
      if(button) button.disabled = false;
    }
    return;
  }

  if(currentCatalogType === 'diagnostic'){
    if(catalogEditId){
      const item = diagnostics.find(x => x.id === catalogEditId);
      if(item){
        item.name = name;
        item.category = field2 || 'General';
        item.active = active;
      }
    }else{
      diagnostics.push({
        id: diagnostics.length ? Math.max(...diagnostics.map(x => x.id)) + 1 : 1,
        name,
        category: field2 || 'General',
        active
      });
    }
    renderDiagnosticsSettings();
    renderAttentionDiagnostics();
  }

  if(currentCatalogType === 'treatment'){
    const price = Number(field2 || 0);
    if(!price){
      alert('Ingresa un precio válido para el tratamiento.');
      document.getElementById('catalogField2')?.focus();
      return;
    }
    if(catalogEditId){
      const item = treatmentsCatalog.find(x => x.id === catalogEditId);
      if(item){
        item.name = name;
        item.price = price;
        item.active = active;
      }
    }else{
      treatmentsCatalog.push({
        id: treatmentsCatalog.length ? Math.max(...treatmentsCatalog.map(x => x.id)) + 1 : 1,
        name,
        price,
        active
      });
    }
    renderTreatmentsSettings();
    renderAttentionCatalogs();
  }

  if(currentCatalogType === 'product'){
    const price = Number(field2 || 0);
    if(!price){
      alert('Ingresa un precio válido para el producto.');
      document.getElementById('catalogField2')?.focus();
      return;
    }
    if(catalogEditId){
      const item = productsCatalog.find(x => x.id === catalogEditId);
      if(item){
        item.name = name;
        item.price = price;
        item.active = active;
      }
    }else{
      productsCatalog.push({
        id: productsCatalog.length ? Math.max(...productsCatalog.map(x => x.id)) + 1 : 1,
        name,
        price,
        active
      });
    }
    renderProductsSettings();
    renderAttentionCatalogs();
  }

  catalogEditId = null;
  closeCatalogModal();
}

function openAddSpecialistModal(id = null){
  specialistEditId = id;
  const modal = document.getElementById('addSpecialistModal');
  if(!modal) return;
  const nameInput = document.getElementById('newSpecialistName');
  const specInput = document.getElementById('newSpecialistSpecialty');
  const statusInput = document.getElementById('newSpecialistStatus');
  const title = modal.querySelector('h3');

  if(id){
    const item = specialists.find(s => String(s.id) === String(id));
    title.textContent = 'Editar especialista';
    nameInput.value = item?.name || '';
    specInput.value = item?.specialty || '';
    statusInput.value = item?.active ? 'active' : 'inactive';
  }else{
    title.textContent = 'Nueva especialista';
    nameInput.value = '';
    specInput.value = '';
    statusInput.value = 'active';
  }

  modal.classList.remove('hidden');
  setTimeout(() => nameInput?.focus(), 0);
}

function closeAddSpecialistModal(){
  document.getElementById('addSpecialistModal')?.classList.add('hidden');
}

async function saveSpecialist(){
  const name = String(
    document.getElementById('newSpecialistName')?.value || ''
  ).trim();

  const specialty = String(
    document.getElementById('newSpecialistSpecialty')?.value || ''
  ).trim();

  const active =
    document.getElementById('newSpecialistStatus')?.value === 'active';

  if(!name){
    alert('Ingresa el nombre de la especialista.');
    document.getElementById('newSpecialistName')?.focus();
    return;
  }

  if(!specialty){
    alert('Ingresa la especialidad.');
    document.getElementById('newSpecialistSpecialty')?.focus();
    return;
  }

  const especialistaApi = {
    idEspecialista:
      specialistEditId
        ? String(specialistEditId)
        : '',

    nombre:
      name,

    especialidad:
      specialty,

    estado:
      active
        ? 'Activo'
        : 'Inactivo'
  };

  try{
    await enviarApi(
      'guardarEspecialista',
      {
        especialista:
          especialistaApi
      }
    );

    // Google Sheets es la fuente de verdad.
    // Se recarga el catálogo completo después de crear o editar.
    await cargarEspecialistasDesdeApi({
      force: true
    });

    specialistEditId = null;

    closeAddSpecialistModal();

    toast(
      especialistaApi.idEspecialista
        ? 'Especialista actualizado correctamente.'
        : 'Especialista registrado correctamente.'
    );

  }catch(error){
    console.error(
      'Error al guardar especialista:',
      error
    );

    toast(
      error.message ||
      'No se pudo guardar la especialista.'
    );
  }
}

function editSpecialist(id){
  openAddSpecialistModal(id);
}

renderTreatments();
renderProducts();
calcTotal();
updatePatient();
renderUpcomingBirthdays();
renderAppointmentSpecialists();
renderSpecialistsSettings();
renderDiagnosticsSettings();
renderTreatmentsSettings();
renderProductsSettings();
renderAttentionDiagnostics();
renderAttentionCatalogs();
renderGeneralSettings();
prepararCalendarios();
showAdmin('home');
goLanding();

setInterval(actualizarFechaActual, 60000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) actualizarFechaActual();
});

