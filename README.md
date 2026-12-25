# Family IT Helpdesk

A lightweight IT support ticket portal for the family, hosted on GitHub Pages.
When someone submits a ticket, you get a push notification on your phone with all the details.

---

## Quick Start

### 1. Configure your notification topic

Open `js/app.js` and find the `CONFIG` block near the top.

Change `ntfyTopic` from the placeholder to your own unique name:

```js
const CONFIG = {
    ntfyTopic: 'familyit-smith-x7q2',   // <-- pick something unique
    techName:  'Your Name Here',
    defaultRequester: 'Dad',
};
```

Pick any string you like. Treat it like a password — something hard to guess.
No account or registration is required. The topic is created automatically the first time
a notification is sent.

---

### 2. Install the ntfy app on your phone

ntfy is a free, open-source push notification service.

| Platform | Link |
|----------|------|
| Android  | Google Play — search "ntfy" |
| iPhone   | App Store — search "ntfy" |

Inside the app:

1. Tap the **+** button to add a subscription.
2. Enter the exact topic name you set in `CONFIG.ntfyTopic`.
3. Leave the server as `https://ntfy.sh`.
4. Save.

From now on, every ticket submission sends a push notification directly to your phone.

---

### 3. Personalize the site (optional)

A few easy things you can change in `js/app.js`:

| Setting | What it does |
|---------|--------------|
| `techName` | Your name, shown in confirmation messages |
| `defaultRequester` | Pre-fills the name field on the form (default: "Dad") |

For copy changes (the notice bar text, status items, tips, footer) edit `index.html` directly.
It's plain HTML with comments — no build step required.

---

### 4. Deploy to GitHub Pages

1. Create a new **public** repository on GitHub (e.g. `family-it-helpdesk`).
2. Push all files to the `main` branch.
3. In the repository settings, go to **Pages**.
4. Under "Branch", select `main` and folder `/ (root)`. Save.
5. GitHub will give you a URL like `https://yourusername.github.io/family-it-helpdesk`.

Share that URL with the family. Done.

---

## How It Works

The site is fully static — no server, no database, no monthly cost.

When a ticket is submitted, the browser sends the ticket details directly to
[ntfy.sh](https://ntfy.sh) (a free, open-source notification relay) using your private topic name.
The ntfy app on your phone receives the notification instantly.

Ticket data never touches your own servers and is not stored anywhere permanently.

---

## Troubleshooting Setup

**No notification on phone after submitting a test ticket?**

- Confirm the topic name in `js/app.js` exactly matches what you subscribed to in the ntfy app.
- Open browser DevTools (F12 → Console) and look for any error messages.
- Try submitting from a different browser or device to rule out a caching issue.

**"family-it-CHANGE-THIS" warning in the console?**

You haven't updated `CONFIG.ntfyTopic` yet. The site will still work for the person
submitting the ticket — they'll see the confirmation screen — but you won't receive a
notification until the topic is configured.

---

## File Structure

```
/
├── index.html          Main portal page
├── css/
│   └── style.css       All styles
├── js/
│   └── app.js          Form logic and notification sending
└── README.md           This file
```

No build tools, no dependencies, no npm. It's just HTML, CSS, and vanilla JavaScript.
