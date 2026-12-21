// Live image previews
document.querySelectorAll('input[type=file][data-preview]').forEach(function (inp) {
  inp.addEventListener('change', function () {
    var box = document.querySelector('[data-prev="' + inp.dataset.preview + '"]');
    if (!box || !inp.files[0]) return;
    var img = new Image();
    img.src = URL.createObjectURL(inp.files[0]);
    box.innerHTML = '';
    box.appendChild(img);
  });
});

// Table filter
document.querySelectorAll('input.filter[data-filter]').forEach(function (inp) {
  var table = document.querySelector(inp.dataset.filter);
  if (!table) return;
  inp.addEventListener('input', function () {
    var q = inp.value.toLowerCase();
    table.querySelectorAll('tbody tr').forEach(function (tr) {
      tr.style.display = tr.textContent.toLowerCase().indexOf(q) > -1 ? '' : 'none';
    });
  });
});

// Warn on unsaved changes
(function () {
  var form = document.querySelector('form.editor');
  if (!form) return;
  var dirty = false;
  form.addEventListener('input', function () { dirty = true; });
  form.addEventListener('submit', function () { dirty = false; });
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
})();

// Clickable table rows
document.querySelectorAll('tr[data-href]').forEach(function (tr) {
  tr.addEventListener('click', function (e) {
    if (e.target.closest('a,button,input')) return;
    location.href = tr.dataset.href;
  });
});

// Confirm before destructive forms
document.querySelectorAll('form[data-confirm]').forEach(function (f) {
  f.addEventListener('submit', function (e) { if (!confirm(f.dataset.confirm)) e.preventDefault(); });
});

// Mobile sidebar
(function () {
  var b = document.getElementById('burger'), side = document.getElementById('side');
  if (b && side) b.addEventListener('click', function () { side.classList.toggle('open'); });
})();
