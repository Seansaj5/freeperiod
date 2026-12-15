import { toast } from '../ui.js';

const features = {
  flight: { title: 'Paper Flight', load: () => import('../flight/index.js?v=pass1') },
  rooms: { title: 'Play together', load: () => import('../rooms/index.js?v=pass1') },
  updates: { title: 'What’s new', load: () => import('../whatsnew-ui.js?v=pass1') },
};

// Only claim our own fragments. In particular, leave auth callbacks alone.
// Let each feature explain invalid or expired links without forwarding arbitrary data.
export function launcherRoute(hash) {
  if (!hash || /[&?]/.test(hash)) return null;
  if (hash === '#whats-new') return { name: 'updates', hash };
  if (hash === '#flight' || hash.startsWith('#flight=')) {
    return { name: 'flight', hash: hash.length <= 330 ? hash : '#flight=' };
  }
  if (hash.startsWith('#room=')) return { name: 'rooms', hash: hash.length <= 64 ? hash : '#room=' };
  return null;
}

export function mountLauncher({ games, getActive, onSessionChange }) {
  const ticket = document.getElementById('flight-ticket');
  const status = document.getElementById('flight-status');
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
      if (name === 'flight') {
        loading = close = feature.closeFlight;
        await feature.openFlight(hash);
      } else {
        loading = close = feature.closeRooms;
        await feature.openRooms({ games, active: getActive(), hash });
      }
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
    launch(route.name);
  }
  addEventListener('hashchange', followLink);
  followLink();
  updates.addEventListener('click', () => launch('updates', updates));
  ticket.addEventListener('click', () => launch('flight', ticket));

  // A missing or blocked score store must never keep a guest from opening the game.
  import('../flight/status.js').then(({ flightStatus, STAR_COUNT }) => {
    function refresh() {
      const { played, best, streak } = flightStatus();
      status.textContent = played ? 'Daily · ' + best + '/' + STAR_COUNT + ' ★' : 'Daily · 30 sec';
      ticket.title = 'Paper Flight · 30-second daily challenge' +
        (played ? ' · Best ' + best + '/' + STAR_COUNT : '') + (streak ? ' · ' + streak + ' day streak' : '');
    }
    refresh();
    onSessionChange(refresh);
    addEventListener('fp:flight', refresh);
    addEventListener('pageshow', refresh);
    addEventListener('storage', e => { if (!e.key || e.key.startsWith('fp.flight.')) refresh(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
    setInterval(() => { if (!document.hidden) refresh(); }, 60_000);
  }).catch(() => {});

  return event => launch('rooms', event.currentTarget);
}
