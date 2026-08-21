function setStudentName(name) {
  const clean = (name || "").trim();
  localStorage.setItem("studentName", clean || "Estudante");
}

function getStudentName() {
  return localStorage.getItem("studentName") || "Estudante";
}

function go(url) {
  window.location.href = url;
}

/* ===========================
   PERFIL - EDIÇÃO OCULTA
   =========================== */
const PROFILE_PREFIX = "ls_profile_";
const EDIT_HOLD_MS = 1200;

function saveProfileValue(key, value) {
  localStorage.setItem(PROFILE_PREFIX + key, value);
}

function loadProfileValue(key) {
  return localStorage.getItem(PROFILE_PREFIX + key);
}

function applySavedEditableValues() {
  document.querySelectorAll(".editable[data-key]").forEach((el) => {
    const key = el.dataset.key;
    const saved = loadProfileValue(key);
    if (saved !== null && saved !== undefined && saved !== "") {
      el.textContent = saved;
    }
  });
}

function setEditMode(enabled) {
  const body = document.body;
  body.classList.toggle("edit-mode", enabled);

  document.querySelectorAll(".editable[data-key]").forEach((el) => {
    el.setAttribute("contenteditable", enabled ? "true" : "false");
    el.classList.toggle("editing", enabled);
  });

  // botãozinho discreto
  const fabTop = document.getElementById("editFabTop");
  const fabDetails = document.getElementById("editFabDetails");
  if (fabTop) fabTop.textContent = enabled ? "Fechar" : "Editar";
  if (fabDetails) fabDetails.textContent = enabled ? "Fechar" : "Editar";

  // ao sair, salva tudo
  if (!enabled) {
    document.querySelectorAll(".editable[data-key]").forEach((el) => {
      const key = el.dataset.key;
      const value = (el.textContent || "").trim();
      saveProfileValue(key, value);
    });
    refreshValidationQr();
  }
}

function bindEditableAutosave() {
  // salva ao "desfocar" também (bom pra mobile)
  document.querySelectorAll(".editable[data-key]").forEach((el) => {
    el.addEventListener("blur", () => {
      const key = el.dataset.key;
      const value = (el.textContent || "").trim();
      saveProfileValue(key, value);
      refreshValidationQr();
    });
  });
}

function setupLongPressToggle(targetEl) {
  if (!targetEl) return;

  let timer = null;
  let started = false;

  const start = () => {
    started = true;
    timer = setTimeout(() => {
      const enabled = !document.body.classList.contains("edit-mode");
      setEditMode(enabled);
      // vibração leve no mobile (se suportar)
      try { navigator.vibrate && navigator.vibrate(30); } catch {}
    }, EDIT_HOLD_MS);
  };

  const cancel = () => {
    if (!started) return;
    started = false;
    if (timer) clearTimeout(timer);
    timer = null;
  };

  // mouse
  targetEl.addEventListener("mousedown", start);
  targetEl.addEventListener("mouseup", cancel);
  targetEl.addEventListener("mouseleave", cancel);

  // touch
  targetEl.addEventListener("touchstart", start, { passive: true });
  targetEl.addEventListener("touchend", cancel);
  targetEl.addEventListener("touchcancel", cancel);
}



/* ===========================
   QR CODE DA CARTEIRA
   =========================== */
function getProfileData() {
  const get = (key, fallback) => loadProfileValue(key) || fallback;
  return {
    fullName: get("fullName", getStudentName()),
    curso: get("curso", "Ciências Contabeis"),
    matricula: get("matricula", "2025 0838 7409"),
    validade: get("validade", "Jun 2026"),
    cpf: get("cpf", "094.595.733-55"),
    instituicao: get("instituicao", "Leonardo School"),
    campus: get("campus", "Unidade Recife - Afogados"),
    emissao: get("emissao", "02/03/2026"),
    code: "LS-7409-CC-26"
  };
}

function buildValidationUrl(data) {
  const url = new URL("validacao.html", window.location.href);
  const payload = {
    nome: data.fullName,
    curso: data.curso,
    matricula: data.matricula,
    validade: data.validade,
    cpf: data.cpf,
    instituicao: data.instituicao,
    campus: data.campus,
    emissao: data.emissao,
    codigo: data.code
  };

  Object.entries(payload).forEach(([key, value]) => {
    url.searchParams.set(key, value || "");
  });

  return url.toString();
}

function refreshValidationQr() {
  const qr = document.querySelector(".qr-img");
  if (!qr) return;

  const validationUrl = buildValidationUrl(getProfileData());
  // Serviço apenas para gerar a imagem do QR durante a simulação.
  // Em produção, o ideal é usar um gerador local + token assinado no backend.
  qr.src = "https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=" + encodeURIComponent(validationUrl);
  qr.dataset.validationUrl = validationUrl;
}

/* ===========================
   VALIDAÇÃO - LEITURA DO QR
   =========================== */
const VALIDATION_PREFIX = "ls_validation_";
const VALIDATION_HOLD_MS = 1200;

function getValidationParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

function validationFallback(key, fallback) {
  const fromUrl = getValidationParam(key);
  if (fromUrl !== null && fromUrl !== "") return fromUrl;

  const saved = localStorage.getItem(VALIDATION_PREFIX + key);
  return saved || fallback;
}

function validationData() {
  return {
    fullName: validationFallback("nome", "Estudante"),
    curso: validationFallback("curso", "Ciências Contabeis"),
    matricula: validationFallback("matricula", "2025 0838 7409"),
    validade: validationFallback("validade", "Jun 2026"),
    cpf: validationFallback("cpf", "094.595.733-55"),
    instituicao: validationFallback("instituicao", "Leonardo School"),
    campus: validationFallback("campus", "Unidade Recife - Afogados"),
    emissao: validationFallback("emissao", "02/03/2026"),
    code: validationFallback("codigo", "LS-7409-CC-26")
  };
}

function initials(name) {
  const parts = (name || "LS").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "LS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function fillValidationPage() {
  const data = validationData();
  const map = {
    vFullName: data.fullName,
    vCourse: data.curso,
    vMatricula: data.matricula,
    vCpf: data.cpf,
    vInstituicao: data.instituicao,
    vCampus: data.campus,
    vEmissao: data.emissao,
    vValidade: data.validade,
    vCode: data.code
  };

  Object.entries(map).forEach(([id, value]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  });

  const avatar = document.getElementById("validationAvatar");
  if (avatar) avatar.textContent = initials(data.fullName);

  const timestamp = document.getElementById("vTimestamp");
  if (timestamp) {
    timestamp.textContent = new Intl.DateTimeFormat("pt-BR", {
      dateStyle: "short",
      timeStyle: "short"
    }).format(new Date());
  }
}

function saveValidationEditableValues() {
  const map = {
    vFullName: "nome",
    vCourse: "curso",
    vMatricula: "matricula",
    vCpf: "cpf",
    vInstituicao: "instituicao",
    vCampus: "campus",
    vEmissao: "emissao",
    vValidade: "validade"
  };

  Object.entries(map).forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (el) localStorage.setItem(VALIDATION_PREFIX + key, (el.textContent || "").trim());
  });
}

function setValidationEditMode(enabled) {
  document.body.classList.toggle("validation-edit-mode", enabled);

  const editableIds = [
    "vFullName", "vCourse", "vMatricula", "vCpf",
    "vInstituicao", "vCampus", "vEmissao", "vValidade"
  ];

  editableIds.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.setAttribute("contenteditable", enabled ? "true" : "false");
  });

  if (!enabled) saveValidationEditableValues();
}

function setupValidationLongPress() {
  const target = document.getElementById("validationCard");
  if (!target) return;

  let timer = null;
  let active = false;

  const start = () => {
    if (active) return;
    active = true;
    timer = setTimeout(() => {
      const enabled = !document.body.classList.contains("validation-edit-mode");
      setValidationEditMode(enabled);
      try { navigator.vibrate && navigator.vibrate([20, 30, 20]); } catch {}
    }, VALIDATION_HOLD_MS);
  };

  const cancel = () => {
    active = false;
    if (timer) clearTimeout(timer);
    timer = null;
  };

  target.addEventListener("mousedown", start);
  target.addEventListener("mouseup", cancel);
  target.addEventListener("mouseleave", cancel);
  target.addEventListener("touchstart", start, { passive: true });
  target.addEventListener("touchend", cancel);
  target.addEventListener("touchcancel", cancel);
}

function bindValidationAutosave() {
  const editableIds = [
    "vFullName", "vCourse", "vMatricula", "vCpf",
    "vInstituicao", "vCampus", "vEmissao", "vValidade"
  ];

  editableIds.forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("blur", saveValidationEditableValues);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;

  // LOGIN: digitou qualquer coisa -> entra
  if (page === "login") {
    const nameInput = document.getElementById("studentName");
    const passInput = document.getElementById("studentPass");
    const btn = document.getElementById("btnEnter");

    let redirected = false;

    const enterNow = () => {
      if (redirected) return;
      redirected = true;
      setStudentName(nameInput.value);
      go("menu.html");
    };

    const onType = () => {
      if ((nameInput.value && nameInput.value.length > 0) || (passInput.value && passInput.value.length > 0)) {
        enterNow();
      }
    };

    nameInput.addEventListener("input", onType);
    passInput.addEventListener("input", onType);

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      enterNow();
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Enter") enterNow();
    });
  }

  // MENU: nome no header
  if (page === "menu") {
    const el = document.getElementById("helloName");
    if (el) el.textContent = `Olá, ${getStudentName()}`;
  }

  // PERFIL
  if (page === "perfil") {
    // nome no topo
    const nameEl = document.getElementById("profileName");
    if (nameEl) nameEl.textContent = getStudentName();

    // aplica valores salvos (se já editaram antes)
    applySavedEditableValues();
    bindEditableAutosave();
    refreshValidationQr();

    // botão expandir detalhes
    const btnExpand = document.getElementById("btnExpand");
    const details = document.getElementById("cardDetails");
    if (btnExpand && details) {
      btnExpand.addEventListener("click", () => {
        const open = details.classList.toggle("open");
        btnExpand.textContent = open ? "Ocultar detalhes" : "Expandir (ver detalhes)";
      });
    }

    // long press: ativa modo edição (discreto)
    const cardTop = document.getElementById("carteira");
    const cardDetails = document.getElementById("cardDetails");
    setupLongPressToggle(cardTop);
    setupLongPressToggle(cardDetails);

    // clique no botão discreto (quando aparecer)
    const fabTop = document.getElementById("editFabTop");
    const fabDetails = document.getElementById("editFabDetails");
    const toggle = () => setEditMode(!document.body.classList.contains("edit-mode"));
    if (fabTop) fabTop.addEventListener("click", toggle);
    if (fabDetails) fabDetails.addEventListener("click", toggle);

    // DICA: sair do modo edição ao apertar ESC (desktop)
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.body.classList.contains("edit-mode")) {
        setEditMode(false);
      }
    });
  }

  // VALIDAÇÃO: página pública aberta pelo QR Code
  if (page === "validacao") {
    fillValidationPage();
    bindValidationAutosave();
    setupValidationLongPress();

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && document.body.classList.contains("validation-edit-mode")) {
        setValidationEditMode(false);
        fillValidationPage();
      }
    });
  }
});
