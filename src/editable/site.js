/* Settings and edits made in the admin panel. Loaded once before the app draws (see main.jsx), so any file can read them straight away. */
export const site = {
  brand: 'Clipy', logo: '', icon: '', tagline: '', description: '', social: {}, terms: false, privacy: false, mail: false, supportEmail: '', signups: true, firstRun: false, feePercent: 0, minPayout: 10, minBudget: 1, homeShowcase: true,
  banner: { on: false }, popup: { on: false }, edits: { text: {}, link: {}, media: {} }
};
/* True only inside the preview of the admin site editor. Saving still needs an admin account. */
export const EDITING = window.self !== window.top && new URLSearchParams(window.location.search).has('edit');

export async function loadSite(fresh) {
  const get = () => fetch('/api/site').then((r) => (r.ok ? r.json() : {}));
  const late = new Promise((done) => { setTimeout(done, 3000, {}); });
  Object.assign(site, await Promise.race([(!fresh && window.__site) || get(), late]).catch(() => ({})));
}
export const withBrand = (s) => (site.brand === 'Clipy' ? s : s.replace(/\bClipy\b/g, () => site.brand));
export const homeTitle = () => `${site.brand} | ${site.tagline || 'Get paid to clip videos'}`;
export const media = (src) => site.edits.media[src] || src;
export const running = (x) => Boolean(x?.on) && (!x.ends || Date.now() < Date.parse(`${x.ends}T23:59:59`));
