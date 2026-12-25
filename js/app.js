/* ============================================================
   Family IT Helpdesk — app.js
   ============================================================

   SETUP: Edit the CONFIG block below, then see README.md
   for instructions on setting up phone notifications.

   ============================================================ */

const CONFIG = {

    // --------------------------------------------------------
    // Discord webhook URL.
    //
    // 1. In Discord, open a server you own (or create one).
    // 2. Right-click a channel → Edit Channel → Integrations → Webhooks → New Webhook.
    // 3. Copy the webhook URL and paste it below.
    // 4. Install Discord on your phone and enable notifications for that channel.
    //
    // Every ticket submission will post a formatted message to that channel
    // and ping your phone instantly.
    //
    // See README.md for the full walkthrough.
    // --------------------------------------------------------
    discordWebhook: 'https://discord.com/api/webhooks/1585913363714547722/2UbJCyOl4sWBBvlWuO_0DO0e_Oso0Jjj_fTVPe4vjLHOdLooSuP88SlG0v7HTflScV8b',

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
    const webhook = CONFIG.discordWebhook;

    if (!webhook || webhook === 'PASTE_YOUR_DISCORD_WEBHOOK_URL_HERE') {
        console.warn('[Family IT] Discord webhook not configured. See README.md.');
        return;
    }

    const priorityColors = {
        low:      0x16a34a,  // green
        medium:   0xd97706,  // amber
        high:     0xea580c,  // orange
        critical: 0xdc2626,  // red
    };

    const payload = {
        content: '@everyone New support ticket submitted!',
        allowed_mentions: { parse: ['everyone'] },
        username: 'Miller Ranch IT Help Desk',
        embeds: [{
            title: `New Support Ticket — ${ticket.id}`,
            color: priorityColors[ticket.priority] ?? 0x1a56db,
            fields: [
                { name: 'From',         value: ticket.name || 'Unknown',          inline: true  },
                { name: 'Phone',        value: ticket.phone || 'Not provided',     inline: true  },
                { name: 'Priority',     value: ticket.priorityLabel,               inline: true  },
                { name: 'Issue',        value: ticket.category,                    inline: false },
                { name: 'Device',       value: ticket.device || 'Not specified',   inline: true  },
                { name: 'Started',      value: ticket.startedWhen,                 inline: true  },
                { name: 'Callback',     value: ticket.callback,                    inline: true  },
                { name: 'Description',  value: ticket.description,                 inline: false },
                { name: 'Pre-flight',   value: buildChecklist(ticket),             inline: false },
            ],
            footer: { text: `Submitted ${ticket.timestamp}` },
        }],
    };

    const response = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        throw new Error(`Discord responded with ${response.status}`);
    }
}

function buildChecklist(t) {
    return [
        t.restarted ? '✅ Restarted'        : '❌ Not restarted',
        t.pluggedIn  ? '✅ Checked cables'   : '❌ Cables not checked',
        t.googled    ? '✅ Googled first'    : '❌ Did not Google it',
    ].join('  ·  ');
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
