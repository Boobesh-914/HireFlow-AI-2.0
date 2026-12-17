/**
 * Extracts the uploaded resume through the HireFlow backend,
 * then sends the extracted text to the SNS AI workflow.
 */

const WEBHOOK_URL = (import.meta.env.VITE_WEBHOOK_URL || '').trim();
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'
).trim().replace(/\/+$/, '');

const TIMEOUT_MS = Number(import.meta.env.VITE_WEBHOOK_TIMEOUT_MS) || 90000;

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;
export const RESUME_TYPES = ['pdf', 'doc', 'docx', 'txt'];

export const isWebhookConfigured = Boolean(WEBHOOK_URL);
export const isTestWebhook = WEBHOOK_URL.includes('/webhook-test/');

export function validateResume(file) {
  if (!file) return 'Attach a resume file.';

  if (!RESUME_TYPES.includes(file.name.split('.').pop().toLowerCase())) {
    return 'Use a PDF, DOC, DOCX or TXT file.';
  }

  if (file.size === 0) return 'That file is empty.';

  if (file.size > MAX_RESUME_BYTES) {
    return 'The resume must be 5 MB or smaller.';
  }

  return '';
}

const toBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      resolve(String(reader.result).split(',')[1] || '');
    };

    reader.onerror = () => {
      reject(new Error('Could not read the resume file.'));
    };

    reader.readAsDataURL(file);
  });

/**
 * Sends the resume to our backend and receives extracted text.
 */
async function extractResumeText(file) {
  const base64 = await toBase64(file);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}/api/resume/extract`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        data: base64,
      }),
      signal: controller.signal,
    });

    const responseText = await response.text();

    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      throw new Error('Backend returned an invalid resume extraction response.');
    }

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || `Resume extraction failed (${response.status}).`
      );
    }

    const extractedText = String(result.extractedText || '').trim();

    if (!extractedText) {
      throw new Error('No readable text was extracted from the resume.');
    }

    return extractedText;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Resume extraction timed out. Please try again.');
    }

    if (error instanceof TypeError) {
      throw new Error(
        'Could not reach the HireFlow backend. Make sure the backend is running on port 5000.'
      );
    }

    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Creates the payload sent to the SNS AI workflow.
 * The resume now contains extracted text, not Base64 data.
 */
export function buildPayload(candidate, job, file, extractedText) {
  if (!extractedText || !extractedText.trim()) {
    throw new Error('Resume text is missing.');
  }

  return {
    event: 'candidate.application_submitted',
    submittedAt: new Date().toISOString(),
    applicationId: candidate.id,

    candidate: {
      name: candidate.name,
      email: candidate.email,
      phone: candidate.phone,
      experienceYears: candidate.experience,
      coverNote: candidate.coverNote,
    },

    job: {
      id: job.id,
      title: job.title,
      department: job.department,
      location: job.location,
      minExperienceYears: job.minExperience,
      requiredSkills: job.skills,
      description: job.description,
    },

    resume: {
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      encoding: 'text',
      text: extractedText,
    },

    expectedResponse: {
      matchScore: 'number from 0 to 100',
      skills: 'string[]',
      qualifications: 'string[]',
      matchedSkills: 'string[]',
      missingSkills: 'string[]',
      recommendation: 'string',
      summary: 'string',
    },
  };
}

const WRAPPERS = [
  'output',
  'result',
  'data',
  'analysis',
  'response',
  'body',
  'json',
  'text',
  'content',
  'message',
];

const RESULT_KEYS = [
  'matchScore',
  'match_score',
  'score',
  'matchingScore',
  'skills',
  'recommendation',
  'summary',
  'qualifications',
];

function parseMaybeJSON(value) {
  if (typeof value !== 'string') return value;

  const cleaned = value
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');

  try {
    return JSON.parse(cleaned);
  } catch {
    return value;
  }
}

function findResult(value, depth = 0) {
  const parsed = parseMaybeJSON(value);

  if (depth > 6 || !parsed || typeof parsed !== 'object') {
    return null;
  }

  if (Array.isArray(parsed)) {
    return findResult(parsed[0], depth + 1);
  }

  if (RESULT_KEYS.some((key) => key in parsed)) {
    return parsed;
  }

  for (const key of WRAPPERS) {
    const found =
      key in parsed && findResult(parsed[key], depth + 1);

    if (found) return found;
  }

  return null;
}

function toScore(value) {
  const match = String(value ?? '')
    .trim()
    .match(/^(\d+(?:\.\d+)?)\s*(?:%|\/\s*100)?$/);

  const score = match ? Number(match[1]) : NaN;

  return score >= 0 && score <= 100 ? Math.round(score) : null;
}

const toList = (value) => {
  if (!value) return [];

  const items = Array.isArray(value)
    ? value
    : String(value).split(/[,;\n]/);

  return items
    .map((item) =>
      (typeof item === 'string'
        ? item
        : Object.values(item ?? {}).join(' · ')
      ).trim()
    )
    .filter(Boolean);
};

const toText = (value) =>
  value == null
    ? ''
    : typeof value === 'string'
      ? value
      : JSON.stringify(value);

export function normaliseResponse(raw) {
  const result = findResult(raw);
  const parsed = parseMaybeJSON(raw);

  return {
    matchScore: toScore(
      result?.matchScore ??
      result?.match_score ??
      result?.score ??
      result?.matchingScore
    ),

    skills: toList(result?.skills ?? result?.extractedSkills),

    qualifications: toList(
      result?.qualifications ?? result?.education
    ),

    matchedSkills: toList(
      result?.matchedSkills ?? result?.matched_skills
    ),

    missingSkills: toList(
      result?.missingSkills ?? result?.missing_skills
    ),

    recommendation: toText(result?.recommendation),
    summary: toText(result?.summary),
    structured: Boolean(result),

    raw:
      typeof parsed === 'string'
        ? parsed
        : JSON.stringify(parsed, null, 2),
  };
}

/**
 * Main application submission process:
 * 1. Extract resume using the local backend.
 * 2. Send candidate, job and extracted text to SNS.
 * 3. Normalise the AI workflow response.
 */
export async function submitApplication(candidate, job, file) {
  if (!WEBHOOK_URL) {
    throw new Error(
      'No webhook URL configured. Add VITE_WEBHOOK_URL to .env and restart.'
    );
  }

  // Step 1: Extract resume text through the backend.
  const extractedText = await extractResumeText(file);

  // Step 2: Build the SNS webhook payload.
  const payload = buildPayload(
    candidate,
    job,
    file,
    extractedText
  );

  const controller = new AbortController();
  const timer = setTimeout(
    () => controller.abort(),
    TIMEOUT_MS
  );

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const body = await response.text();

    if (!response.ok) {
      const hint =
        response.status === 404 && isTestWebhook
          ? ' The test webhook is not listening: open the workflow, click "Execute workflow", then retry.'
          : '';

      throw new Error(
        `Webhook returned ${response.status} ${response.statusText}.${hint}`
      );
    }

    if (!body.trim()) {
      throw new Error(
        'The webhook accepted the request but returned an empty response.'
      );
    }

    return normaliseResponse(body);
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error(
        `No response after ${Math.round(TIMEOUT_MS / 1000)} seconds.`
      );
    }

    if (error instanceof TypeError) {
      throw new Error(
        'Could not reach the SNS webhook. Check your connection and webhook URL.'
      );
    }

    throw error;
  } finally {
    clearTimeout(timer);
  }
}