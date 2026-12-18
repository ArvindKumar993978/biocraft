const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// 👇 APNA ASLI UPI ID YA RAZORPAY LINK YAHAN DAALEIN
const UPI_ID = 'arvind079158-4@okaxis';
const PAYEE_NAME = 'Arvind';
const PRO_PRICE = '29';
// Optional: Agar Razorpay Payment Link banayein toh yahan paste karein (e.g. 'https://rzp.io/l/xxxx')
const RAZORPAY_LINK = '';

const PRO_TEMPLATES = new Set(['executive', 'emerald', 'sidebar', 'crimson']);

let currentMode = 'resume';
let photoDataUrl = '';
let isProUnlocked = localStorage.getItem('biocraft-pro') === '1';
let customAccent = localStorage.getItem('biocraft-color') || '';

function trackEvent(name, params = {}) {
  if (typeof window.gtag === 'function') {
    window.gtag('event', name, params);
  }
}

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderSheet() {
  const sheet = $('#a4-sheet');
  const tpl = $('#template-select').value;
  sheet.className = `a4-sheet tpl-${tpl}`;
  if (isProUnlocked && customAccent) {
    sheet.style.setProperty('--accent', customAccent);
  } else {
    sheet.style.removeProperty('--accent');
  }

  const photoHtml = photoDataUrl
    ? `<img src="${photoDataUrl}" class="sheet-photo" alt="Profile photo" />`
    : '';

  if (currentMode === 'resume') {
    const name = esc($('#r-name').value);
    const role = esc($('#r-role').value);
    const contacts = [$('#r-phone').value, $('#r-email').value, $('#r-city').value, $('#r-link').value]
      .map((s) => s.trim())
      .filter(Boolean)
      .map(esc)
      .join('  •  ');
    const summary = esc($('#r-summary').value);
    const skills = $('#r-skills')
      .value.split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => `<span class="skill-tag">${esc(s)}</span>`)
      .join('');
    const exp = esc($('#r-exp').value);
    const edu = esc($('#r-edu').value);

    sheet.innerHTML = `
      <div class="sheet-header">
        <div class="sheet-title">
          <h1>${name || 'Your Name'}</h1>
          <div class="sheet-subtitle">${role || 'Your Role'}</div>
          <div class="sheet-contact">${contacts}</div>
        </div>
        ${photoHtml}
      </div>
      ${summary ? `<div class="sheet-section"><h2>Summary</h2><div class="sheet-text">${summary}</div></div>` : ''}
      ${skills ? `<div class="sheet-section"><h2>Skills</h2><div class="skill-tags">${skills}</div></div>` : ''}
      ${exp ? `<div class="sheet-section"><h2>Experience</h2><div class="sheet-text">${exp}</div></div>` : ''}
      ${edu ? `<div class="sheet-section"><h2>Education</h2><div class="sheet-text">${edu}</div></div>` : ''}
    `;
  } else {
    const rows = (pairs) =>
      pairs
        .filter(([, v]) => v.trim())
        .map(([k, v]) => `<tr><td>${esc(k)}</td><td>: ${esc(v)}</td></tr>`)
        .join('');

    const personalRows = rows([
      ['Date of Birth', $('#b-dob').value],
      ['Height', $('#b-height').value],
      ['Religion / Caste', $('#b-religion').value],
      ['Education', $('#b-edu').value],
      ['Occupation', $('#b-job').value],
    ]);

    const familyRows = rows([
      ["Father's Name", $('#b-father').value],
      ["Mother's Name", $('#b-mother').value],
      ['Siblings', $('#b-siblings').value],
      ['Native / Gotra', $('#b-native').value],
    ]);

    const contactRows = rows([
      ['Phone', $('#b-phone').value],
      ['Address', $('#b-address').value],
    ]);

    sheet.innerHTML = `
      <div class="sheet-header">
        <div class="sheet-title">
          <h1>${esc($('#b-name').value) || 'Your Name'}</h1>
          <div class="sheet-subtitle">Marriage Biodata</div>
        </div>
        ${photoHtml}
      </div>
      <div class="sheet-section"><h2>Personal Details</h2><table class="biodata-table">${personalRows}</table></div>
      <div class="sheet-section"><h2>Family Details</h2><table class="biodata-table">${familyRows}</table></div>
      <div class="sheet-section"><h2>Contact Details</h2><table class="biodata-table">${contactRows}</table></div>
    `;
  }
}

// Mode switching
$$('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentMode = btn.dataset.mode;
    $$('.mode-btn').forEach((b) => b.classList.toggle('active', b === btn));
    $$('.mode-form').forEach((f) => f.classList.toggle('active', f.id === `form-${currentMode}`));
    renderSheet();
  });
});

// Live updates on any input/select change
document.querySelectorAll('input, textarea, select').forEach((el) => {
  if (el.id !== 'input-photo') {
    el.addEventListener('input', renderSheet);
    el.addEventListener('change', renderSheet);
  }
});

// Photo upload
$('#input-photo').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    photoDataUrl = reader.result;
    renderSheet();
  };
  reader.readAsDataURL(file);
});

$('#btn-remove-photo').addEventListener('click', () => {
  photoDataUrl = '';
  $('#input-photo').value = '';
  renderSheet();
});

// Direct A4 PDF Download (with print fallback)
$('#btn-download-pdf').addEventListener('click', async () => {
  const tpl = $('#template-select').value;
  if (PRO_TEMPLATES.has(tpl) && !isProUnlocked) {
    openProModal();
    return;
  }

  trackEvent('pdf_downloaded', { mode: currentMode, template: tpl });
  const btn = $('#btn-download-pdf');
  const sheet = $('#a4-sheet');
  if (window.html2pdf) {
    btn.disabled = true;
    btn.textContent = 'Saving PDF...';
    try {
      const filename = currentMode === 'resume' ? 'BioCraft-Resume.pdf' : 'BioCraft-Biodata.pdf';
      await window.html2pdf()
        .set({
          margin: 6,
          filename,
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        })
        .from(sheet)
        .save();
    } catch (_) {
      window.print();
    } finally {
      btn.disabled = false;
      btn.textContent = 'Download A4 PDF';
    }
  } else {
    window.print();
  }
});

// ---------- UPI Pro Modal Logic ----------
function openProModal() {
  $('#display-upi-id').textContent = UPI_ID;
  // Personal UPI IDs work reliably without &am= (NPCI blocks fixed-amount intent on non-merchant IDs)
  const staticUpiQr = `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(PAYEE_NAME)}&cu=INR`;
  const payBtn = $('#upi-pay-link');
  if (RAZORPAY_LINK) {
    payBtn.href = RAZORPAY_LINK;
    payBtn.textContent = `Pay ₹${PRO_PRICE} via Razorpay (UPI/Card)`;
  } else {
    payBtn.href = staticUpiQr;
    payBtn.textContent = `Open UPI App (Enter ₹${PRO_PRICE})`;
  }

  const qrBox = $('#upi-qr-box');
  qrBox.innerHTML = '';
  if (window.QRCode) {
    new window.QRCode(qrBox, {
      text: staticUpiQr,
      width: 170,
      height: 170,
      colorDark: '#0f172a',
      colorLight: '#ffffff',
    });
  }

  $('#utr-msg').textContent = '';
  $('#upi-modal').classList.remove('hidden');
  trackEvent('pro_modal_opened', { template: $('#template-select').value });
}

function updateProUI() {
  if (isProUnlocked) {
    $('#btn-open-pro').textContent = '👑 Pro Unlocked';
    if (customAccent) $('#custom-color').value = customAccent;
  }
}

$('#btn-open-pro').addEventListener('click', () => {
  if (isProUnlocked) {
    if (!PRO_TEMPLATES.has($('#template-select').value)) {
      $('#template-select').value = 'executive';
      renderSheet();
    }
  } else {
    openProModal();
  }
});

$('#template-select').addEventListener('change', () => {
  if (PRO_TEMPLATES.has($('#template-select').value) && !isProUnlocked) {
    openProModal();
  }
});

$('#custom-color').addEventListener('input', (e) => {
  if (!isProUnlocked) {
    openProModal();
    return;
  }
  customAccent = e.target.value;
  localStorage.setItem('biocraft-color', customAccent);
  renderSheet();
});

$('#btn-close-modal').addEventListener('click', () => {
  $('#upi-modal').classList.add('hidden');
  if (!isProUnlocked && PRO_TEMPLATES.has($('#template-select').value)) {
    $('#template-select').value = 'classic';
    renderSheet();
  }
});

$('#btn-copy-upi').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(UPI_ID);
    $('#btn-copy-upi').textContent = 'Copied!';
    setTimeout(() => ($('#btn-copy-upi').textContent = 'Copy'), 1500);
  } catch (_) {}
});

$('#btn-verify-utr').addEventListener('click', () => {
  const utr = $('#utr-input').value.trim();
  if (!/^\d{12,}$/.test(utr)) {
    $('#utr-msg').textContent = 'Please enter a valid 12-digit UPI UTR / Ref number.';
    return;
  }
  const selectedTpl = $('#template-select').value;
  isProUnlocked = true;
  localStorage.setItem('biocraft-pro', '1');
  if (window.BioCraftFirebase && typeof window.BioCraftFirebase.saveProUnlock === 'function') {
    window.BioCraftFirebase.saveProUnlock(utr, selectedTpl);
  }
  updateProUI();
  $('#upi-modal').classList.add('hidden');
  if (!PRO_TEMPLATES.has(selectedTpl)) {
    $('#template-select').value = 'executive';
  }
  trackEvent('pro_unlocked', { template: $('#template-select').value });
  renderSheet();
});

updateProUI();
// Initial render
renderSheet();
