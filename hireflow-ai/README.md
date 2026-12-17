# HireFlow AI

HR management frontend: React + Vite, JavaScript, Tailwind CSS v4, Lucide icons, Fetch.

## Run
Requires Node 20.19 or newer.

    npm install
    cp .env.example .env   # if .env is missing
    npm run dev            # http://localhost:5173
    npm run build          # production build in dist/

Restart the dev server after editing `.env`.

## Structure
    src/
      pages/        one file per module
      components/   layout, UI kit, application form, AI result, attendance report
      context/      app state (saved in this browser's localStorage)
      services/     webhook.js
      data/         sample data
      hooks/ utils/

## Webhook
On each application the app POSTs JSON to `VITE_WEBHOOK_URL`:

    {
      "event": "candidate.application_submitted",
      "submittedAt": "ISO timestamp",
      "applicationId": "APP-...",
      "candidate": { "name", "email", "phone", "experienceYears", "coverNote" },
      "job": { "id", "title", "department", "location", "minExperienceYears", "requiredSkills", "description" },
      "resume": { "fileName", "mimeType", "sizeBytes", "encoding": "base64", "data", "text" },
      "expectedResponse": { ... }
    }

`resume.text` is filled only for .txt files. For PDF/DOCX your workflow must decode `resume.data` and extract the text.

Reply with:

    {
      "matchScore": 0-100,
      "skills": ["..."],
      "qualifications": ["..."],
      "matchedSkills": ["..."],
      "missingSkills": ["..."],
      "recommendation": "...",
      "summary": "..."
    }

The app also unwraps arrays, `output`/`data`/`result` wrappers and fenced JSON strings. Anything it cannot read is shown as raw text. It never makes up a score.

### n8n checklist
1. Webhook node: HTTP Method **POST**, Respond = **Using 'Respond to Webhook' node** (or "When last node finishes").
   With "Immediately", the app only receives "Workflow was started".
2. Convert `body.resume.data` from base64 to a file, extract its text, send it with `body.job` to your AI node.
3. `/webhook-test/` URLs work for one call after you click **Execute workflow**. For real use, activate the workflow and switch to the `/webhook/` URL.
4. If the browser reports a CORS error, set Allowed Origins on the Webhook node, or use the dev proxy described in `.env.example`.

## Before real use
This is a frontend-only app. There is no login, database or server: data stays in one browser, and the webhook URL is visible to anyone who can load the site. For real candidate data, put a backend with authentication between the app and the webhook.
