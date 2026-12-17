const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'
).trim().replace(/\/+$/, '');

async function authRequest(endpoint, userData) {
  const response = await fetch(`${API_BASE_URL}/api/auth/${endpoint}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(userData),
  });

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error('Invalid response from authentication server.');
  }

  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Authentication failed.');
  }

  return result;
}

export function signUp(name, email, password) {
  return authRequest('signup', {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  });
}

export function signIn(email, password) {
  return authRequest('login', {
    email: email.trim().toLowerCase(),
    password,
  });
}