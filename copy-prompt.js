document.addEventListener('click', function (event) {
  var button = event.target.closest('[data-pv-copy-prompt]');
  if (!button) return;
  var source = document.querySelector('[data-pv-prompt]');
  if (!source || !navigator.clipboard) return;
  function show(state) {
    button.setAttribute('data-copy-state', state);
    setTimeout(function () { button.removeAttribute('data-copy-state'); }, 1600);
  }
  navigator.clipboard.writeText(source.textContent.replace(/^[ \t]+/gm, '')).then(
    function () { show('done'); },
    function () { show('failed'); }
  );
});
