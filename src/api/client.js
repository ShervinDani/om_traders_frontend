const API_BASE = process.env.REACT_APP_API_BASE_URL || 'https://om-traders-backend-1.onrender.com/api/v1';

export async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    let message = '';
    try {
      const body = await response.clone().json();
      message = body?.message || body?.error || body?.details || '';
    } catch {
      message = await response.text().catch(() => '');
    }
    const error = new Error(message || 'Request failed');
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) return null;
  return response.json();
}

export function getErrorMessage(error) {
  if (error?.message && error.message !== 'Request failed') return error.message;
  if (error?.status === 401) return 'Invalid email or password.';
  if (error?.status === 403) return 'You do not have permission to perform this action.';
  if (error?.status === 404) return 'We could not find that information.';
  if (error?.status === 409) return 'This request conflicts with a newer update. Please refresh and try again.';
  if (error?.status === 429) return 'Too many requests. Please wait a moment and try again.';
  return 'Something went wrong. Please try again.';
}
