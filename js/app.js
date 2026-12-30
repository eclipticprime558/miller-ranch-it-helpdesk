/* ============================================================
   Family IT Helpdesk — app.js
   ============================================================

   SETUP: Set workerUrl below to your deployed Cloudflare Worker URL.
   See helpdesk-worker/README.md for full deployment instructions.

   Also replace YOUR_TURNSTILE_SITEKEY_HERE in index.html with
   the Site Key from your Cloudflare Turnstile widget.

   ============================================================ */

const CONFIG = {

    // --------------------------------------------------------
    // Cloudflare Worker URL.
    //
    // Deploy the helpdesk-worker project, then paste the URL
    // printed by `wrangler deploy` here.
    //
    // Example: 'https://helpdesk-worker.yourname.workers.dev'
    // --------------------------------------------------------
    workerUrl: 'REPLACE_WITH_WORKER_URL',

    // Your name, shown to whoever submits the ticket.
    techName: 'Miller Ranch IT',

    // Default value pre-filled in the "Your Name" field.
    defaultRequester: '',

};

/* ============================================================
   Turnstile token — populated by the widget callback
   ============================================================ */

let _turnstileToken = '';

// Called automatically by the Turnstile widget when the user passes.
window.onTurnstileSuccess = function (token) {
    _turnstileToken = token;
};

/* ============================================================
   Initialise
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('name').value = CONFIG.defaultRequester;
    document.getElementById('ticketForm').addEventListener('submit', handleSubmit);
});

/* ============================================================
   Form Submission
   ============================================================ */

async function handleSubmit(e) {
    e.preventDefault();

    const form = e.target;

    if (!validateForm(form)) return;

    if (!_turnstileToken) {
        showBanner('Please complete the CAPTCHA verification before submitting.');
        return;
    }

    const ticket = buildTicket(form);

    setSubmitting(true);
    clearBanner();

    try {
        await sendToWorker(ticket);
        showSuccess(ticket);
    } catch (err) {
        console.error('[Miller Ranch IT] Submission error:', err);
        setSubmitting(false);
        showBanner(err.message || 'Submission failed — please try again.');
    }
}

/* ============================================================
   Validation
   ============================================================ */

function validateForm(form) {
    let valid = true;

    const required = ['name', 'category', 'priority', 'description'];

    required.forEach(id => {
        const el = form.querySelector(`#${id}`);
        if (!el) return;

        const empty = el.value.trim() === '';
        el.classList.toggle('invalid', empty);
        if (empty) valid = false;
    });

    return valid;
}

/* ============================================================
   Build Ticket Object
   ============================================================ */

function buildTicket(form) {
    const get  = id => document.getElementById(id);
    const val  = id => get(id)?.value.trim() ?? '';
    const text = id => {
        const el = get(id);
        if (!el) return '';
        return el.options ? el.options[el.selectedIndex]?.text ?? '' : el.value.trim();
    };
    const checked = id => get(id)?.checked ?? false;

    return {
        id:            generateId(),
        timestamp:     formatTimestamp(),
        name:          val('name'),
        phone:         val('phone'),
        category:      text('category'),
        priority:      val('priority'),
        priorityLabel: text('priority'),
        device:        val('device'),
        description:   val('description'),
        startedWhen:   text('startedWhen'),
        restarted:     checked('restarted'),
        pluggedIn:     checked('pluggedIn'),
        googled:       checked('googled'),
        callback:      text('callback'),
    };
}

/* ============================================================
   Send to Cloudflare Worker
   ============================================================ */

async function sendToWorker(ticket) {
    const url = CONFIG.workerUrl;

    if (!url || url === 'REPLACE_WITH_WORKER_URL') {
        throw new Error('Worker URL not configured. See README.md in helpdesk-worker.');
    }

    const response = await fetch(url, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ ...ticket, turnstileToken: _turnstileToken }),
    });

    let result;
    try {
        result = await response.json();
    } catch {
        throw new Error(`Server error (${response.status}). Please try again.`);
    }

    if (!result.ok) {
        // Reset the Turnstile widget so the user can get a fresh token.
        if (window.turnstile) window.turnstile.reset('#turnstile-widget');
        _turnstileToken = '';
        throw new Error(result.error || `Server error (${response.status}).`);
    }

    _turnstileToken = '';
}

/* ============================================================
   UI State
   ============================================================ */

function setSubmitting(submitting) {
    const btn     = document.getElementById('submitBtn');
    const label   = btn.querySelector('.btn-label');
    const spinner = btn.querySelector('.btn-spinner');

    btn.disabled          = submitting;
    label.style.display   = submitting ? 'none'   : '';
    spinner.style.display = submitting ? 'inline' : 'none';
}

function showSuccess(ticket) {
    document.getElementById('modalTicketId').textContent = `Ticket #${ticket.id}`;
    document.getElementById('successModal').style.display = 'flex';
}

function resetForm() {
    document.getElementById('successModal').style.display = 'none';
    document.getElementById('ticketForm').reset();
    document.getElementById('name').value = CONFIG.defaultRequester;

    // Clear any validation styling.
    document.querySelectorAll('.invalid').forEach(el => el.classList.remove('invalid'));

    // Reset Turnstile so the next submission needs a fresh solve.
    if (window.turnstile) window.turnstile.reset('#turnstile-widget');
    _turnstileToken = '';

    setSubmitting(false);
}

// Expose resetForm globally (called from inline onclick in HTML).
window.resetForm = resetForm;

/* ============================================================
   Error Banner
   ============================================================ */

function showBanner(msg) {
    let banner = document.getElementById('notifyBanner');
    if (!banner) {
        banner = document.createElement('div');
        banner.id = 'notifyBanner';
        banner.style.cssText = [
            'position:fixed', 'bottom:1.5rem', 'left:50%',
            'transform:translateX(-50%)', 'max-width:600px', 'width:calc(100% - 2rem)',
            'background:#7f1d1d', 'color:#fecaca', 'font-size:0.82rem',
            'padding:0.9rem 1.1rem', 'border-radius:8px',
            'box-shadow:0 4px 20px rgba(0,0,0,0.4)', 'z-index:200',
            'white-space:pre-wrap', 'line-height:1.5'
        ].join(';');
        document.body.appendChild(banner);
    }
    banner.textContent = msg;
    banner.style.display = 'block';
}

function clearBanner() {
    const banner = document.getElementById('notifyBanner');
    if (banner) banner.style.display = 'none';
}

/* ============================================================
   Helpers
   ============================================================ */

function generateId() {
    const year   = new Date().getFullYear();
    const random = Math.floor(Math.random() * 90000) + 10000;
    return `FAM-${year}-${random}`;
}

function formatTimestamp() {
    return new Date().toLocaleString('en-US', {
        month:  'short',
        day:    'numeric',
        year:   'numeric',
        hour:   'numeric',
        minute: '2-digit',
        hour12: true,
    });
}
