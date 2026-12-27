/* Thin client for the AuraOS backend (Auraosbackend).
   Dev: BASE is empty and Vite proxies /api/{auth,onboarding,brain} to :4000.
   Prod: set VITE_API_BASE_URL. Every call sends the session cookie. */

const BASE = import.meta.env.VITE_API_BASE_URL || "";

export async function req(path, { method = "GET", body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/* --- auth --- */
export const authMe = () => req("/api/auth/me");
export const authSignin = (email, password) =>
  req("/api/auth/signin", { method: "POST", body: { email, password } });
export const authSignup = (email, password, name) =>
  req("/api/auth/signup", { method: "POST", body: { email, password, name } });
export const authSignout = () => req("/api/auth/signout", { method: "POST" });

/* --- onboarding (§5) --- */
export const getOnboardingSchema = () => req("/api/onboarding/schema");
export const getOnboarding = () => req("/api/onboarding");
export const putOnboarding = (section, values) =>
  req("/api/onboarding", { method: "PUT", body: { section, values } });
export const prefillOnboarding = (websiteUrl) =>
  req("/api/onboarding/prefill", { method: "POST", body: { websiteUrl } });

/* --- brand brain (§6, §7) --- */
export const generateBrain = () => req("/api/brain/generate", { method: "POST" });
export const getBrain = () => req("/api/brain");
export const patchBrainField = (section, field, value) =>
  req("/api/brain/field", { method: "PATCH", body: { section, field, value } });
export const regenerateBrain = (section, field) =>
  req("/api/brain/regenerate", { method: "POST", body: { section, field } });
export const resyncBrainSection = (section) =>
  req("/api/brain/resync", { method: "POST", body: { section } });
export const addBrainNote = (section, note) =>
  req("/api/brain/note", { method: "POST", body: { section, note } });
