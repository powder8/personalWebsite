/* Optional sync of study progress across devices.
   Sign-in uses Throughline's Google login (throughline.badoo.net, same site as
   badoo.net, so its session cookie comes with these requests). Without
   sign-in, nothing leaves the browser.

   Every upload first downloads the synced copy and merges it with this
   device's progress (TTStore.merge), so two devices never overwrite each
   other's work. */
(function () {
  'use strict';
  var host = location.hostname;
  var local = host === 'localhost' || host === '127.0.0.1';
  // On a local copy, a developer can point at another server with
  // localStorage['tt.syncApi'] (e.g. a mock); the default is `npm run dev`.
  var API = host === 'badoo.net' ? 'https://throughline.badoo.net'
    : local ? (safeGet('tt.syncApi') || 'http://localhost:3000') : null;
  var PATH = '/api/theory/progress';
  // Only browsers that have started a sign-in ask Throughline whether they are
  // signed in. Everyone else never contacts it, so nothing about them leaves
  // the browser.
  var HINT = 'tt.syncHint';

  // status: off (no sync on this host), checking, signedout, syncing, synced, error
  var state = { status: API ? 'checking' : 'off', user: null, lastSync: null, error: null };
  var listeners = [], timer = null, busy = false, again = false, paused = false;

  function safeGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function hint(on) { try { if (on) window.localStorage.setItem(HINT, '1'); else window.localStorage.removeItem(HINT); } catch (e) {} }
  function emit() { listeners.forEach(function (f) { try { f(state); } catch (e) {} }); }
  function set(patch) { for (var k in patch) state[k] = patch[k]; emit(); }

  function call(method, body, query) {
    return fetch(API + PATH + (query || ''), {
      method: method,
      credentials: 'include',
      cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; });
    });
  }

  /* Download, merge, upload. Resolves when done; errors go into state. */
  function syncNow() {
    if (!API) return Promise.resolve();
    paused = false;
    if (busy) { again = true; return Promise.resolve(); }
    busy = true;
    if (state.user) set({ status: 'syncing' });
    return call('GET').then(function (r) {
      if (r.status === 401) { hint(false); set({ status: 'signedout', user: null }); return; }
      if (r.status !== 200) throw new Error(r.error || 'Sync failed (' + r.status + ').');
      var before = JSON.stringify(TTStore.load());
      var merged = r.data ? TTStore.merge(TTStore.load(), r.data) : TTStore.load();
      var changedHere = JSON.stringify(merged) !== before;
      if (changedHere) TTStore.replace(merged);
      state.user = r.user;
      return call('PUT', { data: TTStore.snapshot() }).then(function (p) {
        if (p.status !== 200) throw new Error(p.error || 'Upload failed (' + p.status + ').');
        set({ status: 'synced', lastSync: Date.now(), error: null });
        if (changedHere && window.TTApp && TTApp.refresh) TTApp.refresh();
      });
    }).catch(function (e) {
      var m = e instanceof TypeError ? 'Could not reach the sync server. Your progress is still saved on this device.' : (e && e.message) || 'Sync failed.';
      set({ status: state.user ? 'error' : 'signedout', error: m });
    }).then(function () {
      busy = false;
      if (again) { again = false; schedule(500); }
    });
  }

  function schedule(ms) {
    if (!state.user || paused) return;
    clearTimeout(timer);
    timer = setTimeout(syncNow, ms == null ? 4000 : ms);
  }

  function returnHere() { return encodeURIComponent(location.href); }

  window.TTSync = {
    available: function () { return !!API; },
    state: function () { return state; },
    onChange: function (f) { listeners.push(f); },
    syncNow: syncNow,
    /* back: the course page to return to after sign-in, as a hash such as '#/learn'. */
    signInUrl: function (back) {
      var url = back ? location.href.split('#')[0] + back : location.href;
      return API + '/theory/signin?return=' + encodeURIComponent(url);
    },
    /* Call when the learner follows the sign-in link, so the next visit checks. */
    startSignIn: function () { hint(true); },
    /* Throughline's account page for the course: shows who is signed in, and signs out. */
    accountUrl: function () { return API + '/theory?return=' + returnHere(); },
    privacyUrl: function () { return (API || 'https://throughline.badoo.net') + '/privacy#theory-test'; },
    /* scope 'account' also deletes a theory-only learner's sign-in record. */
    deleteRemote: function (scope) {
      return call('DELETE', null, scope === 'account' ? '?scope=account' : '').then(function (r) {
        if (r.status !== 200) throw new Error(r.error || 'Delete failed (' + r.status + ').');
        if (scope === 'account') { hint(false); set({ status: 'signedout', user: null, lastSync: null }); }
        return r;
      });
    },
    /* Stop uploading changes until the next syncNow(): used before deleting the
       synced copy, so a pending upload doesn't put it straight back. */
    pause: function () { clearTimeout(timer); timer = null; paused = true; }
  };

  if (API) {
    TTStore.onSave(function () { schedule(); });
    // Save before the tab goes away if an upload is waiting.
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && timer && !paused) { clearTimeout(timer); timer = null; syncNow(); }
    });
    if (safeGet(HINT)) syncNow(); else state.status = 'signedout';
  }
})();
