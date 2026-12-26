(function () {
  // Pure: where should an old page send a visitor, given the hash they arrived with?
  function resolveTarget(to, hashMap, hash) {
    var h = hash || '';
    if (h) {
      try {
        decodeURIComponent(h);
      } catch (e) {
        h = '';
      }
    }
    if (h && hashMap && Object.prototype.hasOwnProperty.call(hashMap, h)) return hashMap[h];
    if (to.indexOf('#') !== -1) return to;
    return to + h;
  }

  window.__resolveTarget = resolveTarget;

  var script = document.currentScript;
  if (!script || !script.getAttribute('data-to')) return;
  var map = {};
  try {
    map = JSON.parse(script.getAttribute('data-hash-map') || '{}') || {};
  } catch (e) {}
  window.location.replace(resolveTarget(script.getAttribute('data-to'), map, window.location.hash));
})();
