import { toast } from '../ui.js';
import { flightFragment } from '../flight/fragment.js?v=pf2';

const features = {
  rooms: { title: 'Play together', load: () => import('../rooms/index.js?v=dust3') },
  updates: { title: 'What’s new', load: () => import('../whatsnew-ui.js?v=dust3') },
};

// Only claim our own fragments. In particular, leave auth callbacks alone.
// Let each feature explain invalid or expired links without forwarding arbitrary data.
export function launcherRoute(hash) {
  if (!hash || /[&?]/.test(hash)) return null;
  if (hash === '#whats-new') return { name: 'updates', hash };
  const flight = flightFragment(hash);
  if (flight) return { name: 'flight', hash: flight };
  if (hash.startsWith('#room=')) return { name: 'rooms', hash: hash.length <= 64 ? hash : '#room=' };
  return null;
}

export function mountLauncher({ games, getActive }) {
  const updates = document.getElementById('whatsnew');
  let current = 0, close, loading;
  function cancelPending() {
    ++current;
    loading?.();
    loading = null;
  }

  async function launch(name, button) {
    cancelPending();
    // Reopening the same feature can retry a failed stylesheet without a reload.
    const route = launcherRoute(location.hash);
    const hash = route?.name === name ? route.hash : '';
    if (route) {
      const clean = new URL(location.href);
      clean.hash = '';
      try { history.replaceState(history.state, '', clean); } catch { /* restricted history */ }
    }
    const request = current;
    const page = location.href;
    const stale = () => request !== current || page !== location.href;
    button?.setAttribute('aria-busy', 'true');
    try {
      const feature = await features[name].load();
      if (stale()) return;
      if (name === 'updates') {
        if (document.querySelector('dialog[open],.fp-backdrop,.fp-me')) return;
        updates.focus({ preventScroll: true });
        close = feature.openWhatsNew();
        return;
      }
      close?.();
      loading = close = feature.closeRooms;
      await feature.openRooms({ games, active: getActive(), hash });
    } catch {
      if (stale()) return;
      // A reload should retry this invite. Don't save it to storage or restore
      // it over a more recent navigation (including an account callback).
      if (hash && !location.hash) {
        try { history.replaceState(history.state, '', hash); } catch { /* restricted history */ }
      }
      const retry = hash && !location.hash ? 'Reopen the original link.' : 'Check your connection and reload.';
      toast('Couldn’t open ' + features[name].title + '. ' + retry, 'err');
    } finally {
      if (request === current) loading = null;
      button?.removeAttribute('aria-busy');
    }
  }

  function followLink(event) {
    if (event?.newURL && event.newURL !== location.href) return;
    const route = launcherRoute(location.hash);
    if (!route) { cancelPending(); return; }
    if (route.name === 'flight') {
      cancelPending();
      location.replace('play.html?g=paper-flight' + route.hash);
      return;
    }
    launch(route.name);
  }
  addEventListener('hashchange', followLink);
  followLink();
  updates.addEventListener('click', () => launch('updates', updates));

  return event => launch('rooms', event.currentTarget);
}
