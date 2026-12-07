const STORAGE_KEY = 'antero_consultoria_agendamentos_v1';
const LOGO_KEY = 'antero_consultoria_logo_data_url';
const ADMIN_PASS_HASH_KEY = 'antero_admin_pass_hash_v1';
const ADMIN_SESSION_KEY = 'antero_admin_session_active';
const WHATSAPP_CONSULTORIA = '558592550496';

let appointments = [];

async function hashPassword(plainText) {
  const normalized = String(plainText || '');
  if (window.crypto && window.crypto.subtle && window.TextEncoder) {
    const data = new TextEncoder().encode(normalized);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return `fb_${hash.toString(16)}_${normalized.length}`;
}

function hasConfiguredPassword() {
  return Boolean(localStorage.getItem(ADMIN_PASS_HASH_KEY));
}

function isAdminAuthenticated() {
  return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'true';
}

function loadAppointments() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    appointments = raw ? JSON.parse(raw) : [];
  } catch (err) {
    appointments = [];
  }
}

function saveAppointments() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appointments));
  } catch (err) {
    showToast('Nao foi possivel salvar no armazenamento local.', 'error');
  }
  updateCounters();
}

function updateCounters() {
  const total = appointments.length;
  const agendado = appointments.filter((a) => a.status === 'Agendado').length;
  const confirmado = appointments.filter((a) => a.status === 'Confirmado').length;
  const concluido = appointments.filter((a) => a.status === 'Concluido' || a.status === 'Concluído').length;

  const badge = document.getElementById('header-badge-count');
  if (badge) badge.textContent = String(total);

  const elTotal = document.getElementById('stat-total');
  const elAg = document.getElementById('stat-agendado');
  const elConf = document.getElementById('stat-confirmado');
  const elConc = document.getElementById('stat-concluido');

  if (elTotal) elTotal.textContent = String(total);
  if (elAg) elAg.textContent = String(agendado);
  if (elConf) elConf.textContent = String(confirmado);
  if (elConc) elConc.textContent = String(concluido);
}

function switchView(view) {
  const viewSite = document.getElementById('view-site');
  const viewCrm = document.getElementById('view-crm');
  const label = document.getElementById('crm-btn-label');
  const mobileLabel = document.getElementById('mobile-crm-label');

  if (!viewSite || !viewCrm) return;

  if (view === 'crm') {
    if (!isAdminAuthenticated()) {
      openLoginModal();
      return;
    }
    viewSite.classList.add('hidden');
    viewCrm.classList.remove('hidden');
    if (label) label.textContent = 'Ver Site';
    if (mobileLabel) mobileLabel.textContent = 'Voltar para o Site';
    renderCRM();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    viewCrm.classList.add('hidden');
    viewSite.classList.remove('hidden');
    if (label) label.textContent = 'Aba Agendamentos';
    if (mobileLabel) mobileLabel.textContent = 'Aba de Agendamentos (Admin)';
  }
}

function requestAdminAccess() {
  if (isAdminAuthenticated()) {
    const viewCrm = document.getElementById('view-crm');
    const isCrmVisible = viewCrm && !viewCrm.classList.contains('hidden');
    switchView(isCrmVisible ? 'site' : 'crm');
    return;
  }
  openLoginModal();
}

function openLoginModal() {
  const modal = document.getElementById('admin-login-modal');
  const errorEl = document.getElementById('login-error');
  const passInput = document.getElementById('login-password');
  const subtitleEl = document.getElementById('login-modal-subtitle');

  if (errorEl) errorEl.classList.add('hidden');
  if (passInput) passInput.value = '';
  if (subtitleEl) {
    subtitleEl.textContent = hasConfiguredPassword()
      ? 'Digite sua senha de administrador para abrir a aba de agendamentos.'
      : 'Nenhuma senha configurada ainda. Crie sua senha de administrador para liberar o acesso.';
  }
  if (modal) modal.classList.remove('hidden');
  if (passInput) setTimeout(() => passInput.focus(), 50);
  if (window.lucide) window.lucide.createIcons();
}

function closeLoginModal() {
  const modal = document.getElementById('admin-login-modal');
  if (modal) modal.classList.add('hidden');
}

function logoutAdmin() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  switchView('site');
  showToast('Sessao administrativa encerrada.', 'info');
}

function openPasswordModal() {
  if (!isAdminAuthenticated()) {
    openLoginModal();
    return;
  }
  const modal = document.getElementById('password-settings-modal');
  const currentGroup = document.getElementById('current-password-group');
  const currentInput = document.getElementById('current-admin-password');
  const newInput = document.getElementById('new-admin-password');
  const confirmInput = document.getElementById('confirm-admin-password');
  const feedbackEl = document.getElementById('password-feedback');

  if (currentInput) currentInput.value = '';
  if (newInput) newInput.value = '';
  if (confirmInput) confirmInput.value = '';
  if (feedbackEl) feedbackEl.classList.add('hidden');

  if (currentGroup) {
    if (hasConfiguredPassword()) {
      currentGroup.classList.remove('hidden');
    } else {
      currentGroup.classList.add('hidden');
    }
  }

  if (modal) modal.classList.remove('hidden');
  if (window.lucide) window.lucide.createIcons();
}

function closePasswordModal() {
  const modal = document.getElementById('password-settings-modal');
  if (modal) modal.classList.add('hidden');
}

function showPasswordFeedback(message, isError) {
  const feedbackEl = document.getElementById('password-feedback');
  if (!feedbackEl) return;
  feedbackEl.textContent = message;
  feedbackEl.className = isError
    ? 'text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2'
    : 'text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2';
  feedbackEl.classList.remove('hidden');
}

function formatPhoneMask(value) {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function formatDateBR(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function escapeHTML(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  const toneClass =
    type === 'success'
      ? 'bg-emerald-700 text-white border-emerald-500'
      : type === 'error'
      ? 'bg-rose-700 text-white border-rose-500'
      : 'bg-antero-dark text-white border-antero-teal';

  toast.className = `px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium shadow-xl transition-all ${toneClass}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 250);
  }, 3200);
}

function handleLogoError(imgEl, fallbackId) {
  const saved = localStorage.getItem(LOGO_KEY);
  if (saved && !imgEl.dataset.triedSaved) {
    imgEl.dataset.triedSaved = 'true';
    imgEl.src = saved;
    return;
  }
  imgEl.classList.add('hidden');
  const fb = document.getElementById(fallbackId);
  if (fb) fb.classList.remove('hidden');
}

function applySavedLogo() {
  const saved = localStorage.getItem(LOGO_KEY);
  if (!saved) return;
  ['brand-logo-header', 'brand-logo-footer'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.remove('hidden');
      el.src = saved;
    }
  });
}

function uploadCustomLogo(event) {
  if (!isAdminAuthenticated()) {
    openLoginModal();
    return;
  }
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (e) {
    const dataUrl = e.target && e.target.result;
    if (typeof dataUrl === 'string') {
      try {
        localStorage.setItem(LOGO_KEY, dataUrl);
      } catch (err) {
        // Ignora limite de quota se imagem for grande
      }
      applySavedLogo();
      showToast('Logo atualizada na visualizacao atual.', 'success');
    }
  };
  reader.readAsDataURL(file);
}

function buildWhatsAppConfirmUrl(item) {
  const text = `Ola! Meu nome e ${item.name} (${item.company}). Agendei a 1a cessao gratuita (${item.service}) para ${formatDateBR(item.date)} as ${item.time}.`;
  return `https://wa.me/${WHATSAPP_CONSULTORIA}?text=${encodeURIComponent(text)}`;
}

function sendClientReminder(id, channel) {
  if (!isAdminAuthenticated()) return;
  const item = appointments.find((a) => a.id === id);
  if (!item) return;

  const dateFormatted = formatDateBR(item.date);
  const message = `Ola ${item.name}, lembrete da sua 1a cessao gratuita com a Antero Consultoria (${item.service}) em ${dateFormatted} as ${item.time}.`;

  if (channel === 'whatsapp') {
    const digits = item.whatsapp.replace(/\D/g, '');
    const fullPhone = digits.length <= 11 ? `55${digits}` : digits;
    window.open(`https://wa.me/${fullPhone}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    showToast(`Lembrete via WhatsApp preparado para ${item.name}.`, 'success');
  } else {
    const subject = `Lembrete de Consultoria - Antero (${dateFormatted} as ${item.time})`;
    window.location.href = `mailto:${encodeURIComponent(item.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    showToast(`Lembrete por e-mail aberto para ${item.email}.`, 'success');
  }
}

function updateStatus(id, newStatus) {
  if (!isAdminAuthenticated()) return;
  const item = appointments.find((a) => a.id === id);
  if (!item) return;
  item.status = newStatus;
  saveAppointments();
  renderCRM();
  showToast(`Status de ${item.name} atualizado para "${newStatus}".`, 'success');
}

function deleteAppointment(id) {
  if (!isAdminAuthenticated()) return;
  appointments = appointments.filter((a) => a.id !== id);
  saveAppointments();
  renderCRM();
  showToast('Agendamento removido da base.', 'info');
}

function exportToCSV() {
  if (!isAdminAuthenticated()) {
    openLoginModal();
    return;
  }
  if (!appointments.length) {
    showToast('Nao ha agendamentos para exportar.', 'info');
    return;
  }

  const headers = ['ID', 'Nome', 'Empresa/Marca', 'WhatsApp', 'E-mail', 'Objetivo', 'Data', 'Horario', 'Status', 'Observacoes'];
  const rows = appointments.map((a) => [
    a.id,
    a.name,
    a.company,
    a.whatsapp,
    a.email,
    a.service,
    formatDateBR(a.date),
    a.time,
    a.status,
    (a.notes || '').replace(/\r?\n/g, ' '),
  ]);

  const csvContent =
    'data:text/csv;charset=utf-8,' +
    [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';'))
      .join('\n');

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', 'agendamentos-antero-consultoria.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('Base exportada em CSV.', 'success');
}

function renderCRM() {
  if (!isAdminAuthenticated()) return;

  const tbody = document.getElementById('crm-table-body');
  const emptyState = document.getElementById('crm-empty-state');
  const searchInput = document.getElementById('crm-search');
  const statusSelect = document.getElementById('crm-filter-status');

  if (!tbody) return;

  const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
  const statusFilter = statusSelect ? statusSelect.value : 'TODOS';

  const filtered = appointments.filter((item) => {
    const matchesStatus = statusFilter === 'TODOS' || item.status === statusFilter;
    const hay = `${item.name} ${item.company} ${item.whatsapp} ${item.email} ${item.service}`.toLowerCase();
    const matchesQuery = !query || hay.includes(query);
    return matchesStatus && matchesQuery;
  });

  tbody.innerHTML = '';

  if (!filtered.length) {
    if (emptyState) emptyState.classList.remove('hidden');
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  if (emptyState) emptyState.classList.add('hidden');

  filtered.forEach((item) => {
    const tr = document.createElement('tr');
    tr.className = 'hover:bg-slate-50/80 transition-colors';

    tr.innerHTML = `
      <td class="py-4 px-5 align-top">
        <p class="font-bold text-antero-dark">${escapeHTML(item.name)}</p>
        <p class="text-xs text-slate-500">${escapeHTML(item.company)}</p>
        ${item.notes ? `<p class="text-xs text-slate-600 mt-1 italic">"${escapeHTML(item.notes)}"</p>` : ''}
      </td>
      <td class="py-4 px-5 align-top">
        <p class="text-xs font-medium text-slate-700">${escapeHTML(item.whatsapp)}</p>
        <p class="text-xs text-slate-500">${escapeHTML(item.email)}</p>
      </td>
      <td class="py-4 px-5 align-top">
        <p class="text-xs font-semibold text-antero-teal">${escapeHTML(item.service)}</p>
        <p class="text-xs text-slate-600 mt-0.5">${escapeHTML(formatDateBR(item.date))} as ${escapeHTML(item.time)}</p>
      </td>
      <td class="py-4 px-5 align-top">
        <select
          onchange="updateStatus('${escapeHTML(item.id)}', this.value)"
          class="text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:border-antero-teal outline-none"
        >
          <option value="Agendado" ${item.status === 'Agendado' ? 'selected' : ''}>Agendado</option>
          <option value="Confirmado" ${item.status === 'Confirmado' ? 'selected' : ''}>Confirmado</option>
          <option value="Concluido" ${item.status === 'Concluido' || item.status === 'Concluído' ? 'selected' : ''}>Concluido</option>
          <option value="Cancelado" ${item.status === 'Cancelado' ? 'selected' : ''}>Cancelado</option>
        </select>
      </td>
      <td class="py-4 px-5 align-top text-right">
        <div class="inline-flex items-center justify-end gap-2">
          <button
            type="button"
            onclick="sendClientReminder('${escapeHTML(item.id)}', 'whatsapp')"
            class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors"
            title="Enviar lembrete no WhatsApp"
          >WhatsApp</button>
          <button
            type="button"
            onclick="sendClientReminder('${escapeHTML(item.id)}', 'email')"
            class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            title="Enviar lembrete por E-mail"
          >E-mail</button>
          <button
            type="button"
            onclick="deleteAppointment('${escapeHTML(item.id)}')"
            class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors"
            title="Excluir registro"
          >Excluir</button>
        </div>
      </td>
    `;

    tbody.appendChild(tr);
  });

  if (window.lucide) window.lucide.createIcons();
}

function resetBookingForm() {
  const form = document.getElementById('booking-form');
  const successBox = document.getElementById('booking-success');
  if (form) {
    form.reset();
    form.classList.remove('hidden');
  }
  if (successBox) successBox.classList.add('hidden');
}

function initFAQ() {
  document.querySelectorAll('.faq-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      if (!item) return;
      const isOpen = item.getAttribute('data-open') === 'true';
      item.setAttribute('data-open', isOpen ? 'false' : 'true');
      btn.setAttribute('aria-expanded', isOpen ? 'false' : 'true');
    });
  });
}

function initRevealObserver() {
  const elements = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    elements.forEach((el) => el.classList.add('opacity-100'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('opacity-100');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );

  elements.forEach((el) => observer.observe(el));
}

document.addEventListener('DOMContentLoaded', () => {
  loadAppointments();
  updateCounters();
  applySavedLogo();
  initFAQ();
  initRevealObserver();

  const yearEl = document.getElementById('current-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const dateInput = document.getElementById('client-date');
  if (dateInput) {
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
  }

  const phoneInput = document.getElementById('client-whatsapp');
  if (phoneInput) {
    phoneInput.addEventListener('input', (e) => {
      e.target.value = formatPhoneMask(e.target.value);
    });
  }

  const mobileBtn = document.getElementById('mobile-menu-btn');
  if (mobileBtn) {
    mobileBtn.addEventListener('click', () => {
      const menu = document.getElementById('mobile-menu');
      const openIcon = document.getElementById('menu-icon-open');
      const closeIcon = document.getElementById('menu-icon-close');
      const expanded = mobileBtn.getAttribute('aria-expanded') === 'true';

      mobileBtn.setAttribute('aria-expanded', String(!expanded));
      if (menu) menu.classList.toggle('hidden');
      if (openIcon) openIcon.classList.toggle('hidden');
      if (closeIcon) closeIcon.classList.toggle('hidden');
    });
  }

  document.querySelectorAll('.mobile-link').forEach((link) => {
    link.addEventListener('click', () => closeMobileMenu());
  });

  const loginForm = document.getElementById('admin-login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const passInput = document.getElementById('login-password');
      const errorEl = document.getElementById('login-error');
      const enteredPass = passInput ? passInput.value : '';
      const enteredHash = await hashPassword(enteredPass);

      if (!hasConfiguredPassword()) {
        if (enteredPass.length < 4) {
          if (errorEl) {
            errorEl.textContent = 'Crie uma senha com pelo menos 4 caracteres.';
            errorEl.classList.remove('hidden');
          }
          return;
        }
        localStorage.setItem(ADMIN_PASS_HASH_KEY, enteredHash);
        sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
        closeLoginModal();
        switchView('crm');
        showToast('Senha do administrador definida e acesso liberado.', 'success');
        return;
      }

      const storedHash = localStorage.getItem(ADMIN_PASS_HASH_KEY);
      if (enteredHash === storedHash) {
        sessionStorage.setItem(ADMIN_SESSION_KEY, 'true');
        if (errorEl) errorEl.classList.add('hidden');
        closeLoginModal();
        switchView('crm');
        showToast('Acesso do administrador liberado.', 'success');
      } else if (errorEl) {
        errorEl.textContent = 'Senha incorreta. Tente novamente.';
        errorEl.classList.remove('hidden');
      }
    });
  }

  const passwordForm = document.getElementById('password-change-form');
  if (passwordForm) {
    passwordForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!isAdminAuthenticated()) {
        closePasswordModal();
        openLoginModal();
        return;
      }

      const currentInput = document.getElementById('current-admin-password');
      const newInput = document.getElementById('new-admin-password');
      const confirmInput = document.getElementById('confirm-admin-password');

      const currentPass = currentInput ? currentInput.value : '';
      const newPass = newInput ? newInput.value : '';
      const confirmPass = confirmInput ? confirmInput.value : '';

      if (hasConfiguredPassword()) {
        const currentHash = await hashPassword(currentPass);
        const storedHash = localStorage.getItem(ADMIN_PASS_HASH_KEY);
        if (currentHash !== storedHash) {
          showPasswordFeedback('A senha atual nao confere.', true);
          return;
        }
      }

      if (newPass.length < 4) {
        showPasswordFeedback('A nova senha deve ter pelo menos 4 caracteres.', true);
        return;
      }

      if (newPass !== confirmPass) {
        showPasswordFeedback('A confirmacao da nova senha nao coincide.', true);
        return;
      }

      const newHash = await hashPassword(newPass);
      localStorage.setItem(ADMIN_PASS_HASH_KEY, newHash);
      showPasswordFeedback('Senha salva com sucesso.', false);
      showToast('Senha do administrador atualizada.', 'success');

      setTimeout(() => {
        closePasswordModal();
      }, 900);
    });
  }

  const bookingForm = document.getElementById('booking-form');
  if (bookingForm) {
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const item = {
        id: `AG-${Date.now().toString().slice(-6)}`,
        name: document.getElementById('client-name').value.trim(),
        company: document.getElementById('client-company').value.trim(),
        whatsapp: document.getElementById('client-whatsapp').value.trim(),
        email: document.getElementById('client-email').value.trim(),
        service: document.getElementById('client-service').value,
        date: document.getElementById('client-date').value,
        time: document.getElementById('client-time').value,
        notes: document.getElementById('client-notes').value.trim(),
        notifyWhatsapp: Boolean(document.getElementById('notify-whatsapp').checked),
        notifyEmail: Boolean(document.getElementById('notify-email').checked),
        status: 'Agendado',
        createdAt: new Date().toISOString(),
      };

      appointments.unshift(item);
      saveAppointments();

      const successBox = document.getElementById('booking-success');
      const summaryEl = document.getElementById('success-summary');
      const waLink = document.getElementById('success-wa-link');

      if (summaryEl) {
        summaryEl.textContent = `${item.name} (${item.company}), sua 1a cessao gratuita de ${item.service} foi registrada para ${formatDateBR(item.date)} as ${item.time}.`;
      }
      if (waLink) {
        waLink.href = buildWhatsAppConfirmUrl(item);
      }

      bookingForm.classList.add('hidden');
      if (successBox) successBox.classList.remove('hidden');
      showToast('Agendamento salvo com sucesso.', 'success');
    });
  }

  if (window.lucide) window.lucide.createIcons();
});
