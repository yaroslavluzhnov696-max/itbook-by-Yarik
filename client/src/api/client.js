// Единственная точка хождения в API. Ошибки сервера превращаются в ApiError
// с тем же контрактом {error:{code,message}}, что на сервере.
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function api(path, { method = 'GET', body, token, form, signal } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) payload = form; // fetch сам поставит multipart-границу
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const res = await fetch(path, { method, headers, body: payload, signal });
  let data = null;
  try { data = await res.json(); } catch { /* ответ без тела */ }
  if (!res.ok) {
    throw new ApiError(res.status, data?.error?.code, data?.error?.message || `Ошибка запроса (${res.status})`);
  }
  return data;
}