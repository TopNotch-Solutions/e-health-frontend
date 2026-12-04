/** Backend origin — override with REACT_APP_API_URL (e.g. http://localhost:5000 for local). */
export function getApiBase() {
  const fromEnv = process.env.REACT_APP_API_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, '');
  return 'https://api-health.kopanovertex.com';
}
