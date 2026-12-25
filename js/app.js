/* ============================================================
   Family IT Helpdesk — app.js
   ============================================================

   SETUP: Edit the CONFIG block below, then see README.md
   for instructions on setting up phone notifications.

   ============================================================ */

const CONFIG = {

    // --------------------------------------------------------
    // ntfy.sh push notification topic.
    //
    // 1. Pick any unique topic name (think of it like a password —
    //    make it something hard to guess, e.g. "familyit-smith-x7q2").
    // 2. Replace the value below with your chosen topic.
    // 3. On your phone, install the free "ntfy" app and
    //    subscribe to the same topic name.
    // 4. That's it — every ticket submission sends a push
    //    notification straight to your phone.
    //
    // See README.md for the full walkthrough.
    // --------------------------------------------------------
    ntfyTopic: 'miller-ranch-it-x7q2',

    // Your name, shown to whoever submits the ticket.
    techName: 'Miller Ranch IT',

    // Default value pre-filled in the "Your Name" field.
    defaultRequester: '',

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

    const ticket = buildTicket(form);

    setSubmitting(true);
    clearBanner();

    try {
        await sendNotification(ticket);
        showSuccess(ticket);
    } catch (err) {
        console.error('[Family IT] Notification error:', err);
        setSubmitting(false);
        showBanner('Notification failed: ' + err.message + ' — open browser DevTools (F12) Console for details.');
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
        id:          generateId(),
        timestamp:   formatTimestamp(),
        name:        val('name'),
        phone:       val('phone'),
        category:    text('category'),
        priority:    val('priority'),
        priorityLabel: text('priority'),
        device:      val('device'),
        description: val('description'),
        startedWhen: text('startedWhen'),
        restarted:   checked('restarted'),
        pluggedIn:   checked('pluggedIn'),
        googled:     checked('googled'),
        callback:    text('callback'),
    };
}

/* ============================================================
   Send Notification via ntfy.sh
   ============================================================ */

async function sendNotification(ticket) {
    const topic = CONFIG.ntfyTopic;

    if (!topic || topic === 'family-it-CHANGE-THIS') {
        console.warn(
            '[Family IT] ntfy topic not configured. ' +
            'Set CONFIG.ntfyTopic in js/app.js and follow README.md.'
        );
        return;
    }

    const priorityLevel = {
        'low':      '2',
        'medium':   '3',
        'high':     '4',
        'critical': '5',
    }[ticket.priority] ?? '3';

    const title = `Ticket ${ticket.id} — ${ticket.priorityLabel.split('\u2014')[0].trim()}`;
    const body  = buildMessageBody(ticket);

    const response = await fetch('https://ntfy.sh/', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            topic:    topic,
            title:    title,
            message:  body,
            priority: parseInt(priorityLevel, 10),
            tags:     ['computer', 'bell'],
        }),
    });

    if (!response.ok) {
        throw new Error(`ntfy.sh responded with ${response.status}`);
    }
}

function buildMessageBody(t) {
    const checklist = [
        t.restarted ? 'Restarted: yes' : 'Restarted: no',
        t.pluggedIn  ? 'Checked cables: yes' : 'Checked cables: no',
        t.googled    ? 'Googled first: yes'  : 'Googled first: no',
    ].join(' | ');

    const lines = [
        `From: ${t.name}${t.phone ? '  |  Call: ' + t.phone : ''}`,
        `Issue: ${t.category}`,
        t.device ? `Device: ${t.device}` : null,
        `Started: ${t.startedWhen}`,
        `Callback: ${t.callback}`,
        '',
        t.description,
        '',
        checklist,
        `Submitted: ${t.timestamp}`,
    ];

    return lines.filter(l => l !== null).join('\n');
}

/* ============================================================
   UI State
   ============================================================ */

function setSubmitting(submitting) {
    const btn      = document.getElementById('submitBtn');
    const label    = btn.querySelector('.btn-label');
    const spinner  = btn.querySelector('.btn-spinner');

    btn.disabled       = submitting;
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

    // Clear any validation styling
    document.querySelectorAll('.invalid').forEach(el => el.classList.remove('invalid'));

    setSubmitting(false);
}

// Expose resetForm globally (called from inline onclick in HTML)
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
