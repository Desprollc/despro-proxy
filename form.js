const PRODUCTS_COLLECTION_ID = '69fa03f29bb6cdb91b5b2d42';
const COLORS_COLLECTION_ID      = '69fa0421d2fddf153b1c21aa';
const CATEGORIES_COLLECTION_ID  = '69fb5dec1a31b4775664a462';
const PROXY_URL              = 'https://despro-proxy.vercel.app/api/proxy';
const ZAPIER_WEBHOOK         = 'https://hooks.zapier.com/hooks/catch/16569638/4yumv5s/';
const CLOUDINARY_CLOUD       = 'dfymfwtsg';
const CLOUDINARY_PRESET      = 'dpstore-logos';
const CLOUDINARY_CLOUD       = 'dfymfwtsg';
const CLOUDINARY_PRESET      = 'dpstore-logos';
let currentStep = 0;
let allProducts = [];
let allColors = {};
let selProds = {};
let activeCategory = 'all';
const STEPS = ['step0','step1','step2','step3','step-success'];
const PROG  = ['ps0','ps1','ps2','ps3'];
function goTo(n) {
if (!validate(currentStep)) return;
STEPS.forEach(function(s,i) { document.getElementById(s).classList.toggle('active', i === n); });
PROG.forEach(function(p,i) {
var el = document.getElementById(p);
if (!el) return;
el.classList.remove('active','done');
if (i < n) el.classList.add('done');
if (i === n) el.classList.add('active');
});
currentStep = n;
if (n === 2 && allProducts.length === 0) loadProducts();
if (n === 3) buildSummary();
window.scrollTo({ top: 0, behavior: 'smooth' });
}
function validate(step) {
var ok = true;
function check(id, errId, condition) {
var el = document.getElementById(id);
var err = document.getElementById(errId);
var fail = condition ? condition(el) : !el.value.trim();
if (el) el.classList.toggle('err', fail);
if (err) err.classList.toggle('show', fail);
if (fail) ok = false;
}
if (step === 0) {
check('org_name',     'err_org_name');
check('contact_name', 'err_contact_name');
check('phone',        'err_phone');
check('email',        'err_email', function(el) { return !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value); });
}
if (step === 1) {
check('store_name',    'err_store_name');
check('delivery_date', 'err_delivery_date');
if (document.getElementById('is_fundraiser').checked) {
var tier = document.querySelector('input[name="fundraiser_tier"]:checked');
var errTier = document.getElementById('err_fundraiser_tier');
if (!tier) { errTier.classList.add('show'); ok = false; }
else errTier.classList.remove('show');
}
var shipping = document.querySelector('input[name="shipping"]:checked');
var errShip  = document.getElementById('err_shipping');
if (!shipping) { errShip.classList.add('show'); ok = false; }
else errShip.classList.remove('show');
if (shipping && shipping.value === 'bulk') check('bulk_address', 'err_bulk_address');
}
return ok;
}
function handleFundraiser(checked) {
document.getElementById('fundraiser_tiers').classList.toggle('show', checked);
if (!checked) {
document.querySelectorAll('input[name="fundraiser_tier"]').forEach(function(r) { r.checked = false; });
}
}
function handleShipping(val) {
document.getElementById('bulk_address_wrap').classList.toggle('show', val === 'bulk');
document.getElementById('err_shipping').classList.remove('show');
}
(function() {
var d = new Date();
d.setDate(d.getDate() + 14);
document.getElementById('delivery_date').min = d.toISOString().split('T')[0];
})();
async function loadProducts() {
var container = document.getElementById('products-container');
try {
var results = await Promise.all([
fetch(PROXY_URL + '?collection=' + COLORS_COLLECTION_ID).then(function(r) { return r.json(); }),
fetch(PROXY_URL + '?collection=' + PRODUCTS_COLLECTION_ID).then(function(r) { return r.json(); }),
fetch(PROXY_URL + '?collection=' + CATEGORIES_COLLECTION_ID).then(function(r) { return r.json(); })
]);
var colorsData      = results[0];
var productsData    = results[1];
var categoriesData  = results[2];
var cats = {};
(categoriesData.items || []).forEach(function(item) {
cats[item.id] = item.fieldData.name;
});
(colorsData.items || []).forEach(function(item) {
allColors[item.id] = { name: item.fieldData.name, hex: item.fieldData.hex || '#cccccc' };
});
allProducts = (productsData.items || []).filter(function(p) { return !p.isArchived && !p.isDraft; });
renderCategoryFilters(cats);
renderProducts(cats);
} catch(err) {
container.innerHTML = '<div style="padding:32px;text-align:center;color:#c0392b;font-size:14px;">Could not load products. Please refresh and try again.<br><small style="color:#999;margin-top:8px;display:block">' + err.message + '</small></div>';
}
}
function renderCategoryFilters(cats) {
var catIdSet = new Set();
allProducts.forEach(function(p) {
var c = p.fieldData['product-category-s-2'];
if (Array.isArray(c)) c.forEach(function(id) { catIdSet.add(id); });
else if (c) catIdSet.add(c);
});
var catIds = Array.from(catIdSet);
if (catIds.length < 2) return;
var ORDER = ['Tops', 'Polos', 'Hoodies, Sweatshirts & 1/4 Zip', 'Outerwear', 'Bottoms', 'Headwear', 'Accessories'];
var nameToId = {};
catIds.forEach(function(id) { if (cats[id]) nameToId[cats[id]] = id; });
var sorted = ORDER.filter(function(name) { return nameToId[name]; }).map(function(name) { return nameToId[name]; });
catIds.forEach(function(id) { if (sorted.indexOf(id) === -1) sorted.push(id); });
var filterEl = document.getElementById('cat-filters');
var allCats = ['all'].concat(sorted);
filterEl.innerHTML = allCats.map(function(catId) {
var label = catId === 'all' ? 'All Products' : (cats[catId] || catId);
var filterVal = catId === 'all' ? 'all' : label;
return '<button class="cat-btn ' + (catId === 'all' ? 'active' : '') + '" onclick="filterCategory(\'' + filterVal + '\')">' + label + '</button>';
}).join('');
document.getElementById('cat-filter-wrap').style.display = 'block';
}
function filterCategory(cat) {
activeCategory = cat;
document.querySelectorAll('.cat-btn').forEach(function(btn) {
var isActive = (cat === 'all' && btn.textContent === 'All Products') || btn.textContent === cat;
btn.classList.toggle('active', isActive);
});
var query = document.getElementById('product-search') ? document.getElementById('product-search').value : '';
searchProducts(query);
}
function searchProducts(query) {
var q = query.toLowerCase().trim();
var cards = document.querySelectorAll('.product-card');
var visibleCount = 0;
cards.forEach(function(card) {
var name = (card.dataset.name || '').toLowerCase();
var sku = (card.dataset.sku || '').toLowerCase();
var matchesSearch = !q || name.includes(q) || sku.includes(q);
var cardCats = card.dataset.category ? card.dataset.category.split('|') : [];
var matchesCat = activeCategory === 'all' || cardCats.indexOf(activeCategory) !== -1;
var show = matchesSearch && matchesCat;
card.classList.toggle('hidden', !show);
if (show) visibleCount++;
});
var noResults = document.getElementById('no-results-msg');
if (noResults) noResults.style.display = visibleCount === 0 ? 'block' : 'none';
}
function renderProducts(cats) {
var container = document.getElementById('products-container');
if (!allProducts.length) {
container.innerHTML = '<div style="padding:32px;text-align:center;color:#6b6860;font-size:14px;">No products found in catalog.</div>';
return;
}
var grid = document.createElement('div');
grid.className = 'products-grid';
allProducts.forEach(function(product) {
var fd = product.fieldData;
var id = product.id;
var imgUrl = fd['product-images'] && fd['product-images'][0] ? fd['product-images'][0].url : null;
var price = fd['starting-at-price'] ? 'Starting at $' + Number(fd['starting-at-price']).toFixed(2) : '';
var colorIds = fd['colors-offered'] || [];
var categoryIds = fd['product-category-s-2'] || [];
if (!Array.isArray(categoryIds)) categoryIds = categoryIds ? [categoryIds] : [];
var categoryNames = categoryIds.map(function(id) { return cats && cats[id] ? cats[id] : ''; }).filter(Boolean);
var category = categoryNames.join('|');
var card = document.createElement('div');
card.className = 'product-card';
card.dataset.id = id;
card.dataset.category = category;
card.dataset.name = fd.name || '';
card.dataset.sku = fd.sku || '';
var colorSwatches = colorIds.length
? colorIds.map(function(cid) {
var c = allColors[cid];
if (!c) return '';
return '<button class="color-swatch" data-cid="' + cid + '" title="' + c.name + '" style="background:' + c.hex + '" onclick="toggleColor(\'' + id + '\',\'' + cid + '\',this)"></button>';
}).join('')
: '<span class="no-options">No colors listed</span>';
card.innerHTML =
'<div class="card-check"><svg width="12" height="10" viewBox="0 0 12 10" fill="none"><path d="M1 5l3.5 3.5L11 1" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
(imgUrl ? '<img class="card-img" src="' + imgUrl + '" alt="' + fd.name + '" loading="lazy">' : '<div class="card-img-placeholder">' + fd.name.slice(0,3).toUpperCase() + '</div>') +
'<div class="card-body"><div class="card-name">' + fd.name + '</div>' + (fd.sku ? '<div style="font-size:11px;color:var(--muted);margin-top:2px;letter-spacing:.04em">SKU: ' + fd.sku + '</div>' : '') + (price ? '<div class="card-price">' + price + '</div>' : '') + '</div>' +
'<div class="product-options"><div class="options-label">Select Colors</div><div class="color-swatches">' + colorSwatches + '</div></div>';
card.addEventListener('click', function(e) {
if (e.target.closest('.color-swatch')) return;
toggleProduct(id, card, product);
});
grid.appendChild(card);
});
var noMsg = document.createElement('div');
noMsg.id = 'no-results-msg';
noMsg.className = 'no-results';
noMsg.style.display = 'none';
noMsg.textContent = 'No products match your search.';
container.innerHTML = '';
container.appendChild(grid);
container.appendChild(noMsg);
}
function toggleProduct(id, card, product) {
if (selProds[id]) {
delete selProds[id];
card.classList.remove('selected');
} else {
selProds[id] = { product: product, colors: new Set() };
card.classList.add('selected');
}
updateSelCount();
}
function toggleColor(pid, cid, btn) {
if (!selProds[pid]) return;
var set = selProds[pid].colors;
if (set.has(cid)) { set.delete(cid); btn.classList.remove('selected'); }
else { set.add(cid); btn.classList.add('selected'); }
}
function updateSelCount() {
var n = Object.keys(selProds).length;
var el = document.getElementById('sel-count');
el.textContent = n + ' selected';
el.style.display = n > 0 ? 'inline-block' : 'none';
document.getElementById('btn-to-review').disabled = n === 0;
}
function buildSummary() {
function g(id) { return (document.getElementById(id) || {}).value || '—'; }
var shipping = document.querySelector('input[name="shipping"]:checked');
var logo = document.getElementById('store_logo');
var logoName = logo && logo.files[0] ? logo.files[0].name : 'Not provided';
var countdown = document.getElementById('countdown').checked;
var prods = Object.values(selProds);
var prodRows = prods.map(function(item) {
var fd = item.product.fieldData;
var colorNames = Array.from(item.colors).map(function(cid) {
var c = allColors[cid];
return c ? '<span class="color-dot" style="background:' + c.hex + '"></span>' + c.name : '';
}).join(', ');
return '<div class="summary-product">' +
'<div class="sp-name">' + fd.name + (fd['starting-at-price'] ? ' <span style="font-weight:400;color:var(--navy);font-size:12px">— Starting at $' + Number(fd['starting-at-price']).toFixed(2) + '</span>' : '') + '</div>' +
'<div class="sp-detail">' + (colorNames || 'No colors selected') + '</div>' +
'</div>';
}).join('');
document.getElementById('summary-content').innerHTML =
'<div class="summary-card"><div class="summary-card-head">Organization</div><div class="summary-card-body">' +
'<div class="summary-row"><span class="s-label">Organization</span><span class="s-val">' + g('org_name') + '</span></div>' +
'<div class="summary-row"><span class="s-label">Contact</span><span class="s-val">' + g('contact_name') + '</span></div>' +
'<div class="summary-row"><span class="s-label">Email</span><span class="s-val">' + g('email') + '</span></div>' +
'<div class="summary-row"><span class="s-label">Phone</span><span class="s-val">' + g('phone') + '</span></div>' +
'</div></div>' +
'<div class="summary-card"><div class="summary-card-head">Store Details</div><div class="summary-card-body">' +
'<div class="summary-row"><span class="s-label">Store Name</span><span class="s-val">' + g('store_name') + '</span></div>' +
'<div class="summary-row"><span class="s-label">Logo</span><span class="s-val">' + logoName + '</span></div>' +
'<div class="summary-row"><span class="s-label">Brand Color</span><span class="s-val"><span class="color-dot" style="background:' + g('brand_color') + '"></span>' + g('brand_color').toUpperCase() + '</span></div>' +
'<div class="summary-row"><span class="s-label">Countdown</span><span class="s-val">' + (countdown ? 'Yes' : 'No') + '</span></div>' +
'<div class="summary-row"><span class="s-label">Delivery Deadline</span><span class="s-val">' + g('delivery_date') + '</span></div>' +
'<div class="summary-row"><span class="s-label">Shipping</span><span class="s-val">' + (shipping ? (shipping.value === 'individual' ? 'Ship to each customer' : 'Bulk ship for distribution') : '—') + '</span></div>' +
(shipping && shipping.value === 'bulk' ? '<div class="summary-row"><span class="s-label">Bulk Address</span><span class="s-val">' + g('bulk_address') + '</span></div>' : '') +
(g('notes') !== '—' ? '<div class="summary-row"><span class="s-label">Notes</span><span class="s-val">' + g('notes') + '</span></div>' : '') +
'</div></div>' +
'<div class="summary-card"><div class="summary-card-head">Selected Products (' + prods.length + ')</div><div class="summary-card-body">' + prodRows + '</div></div>';
}
var cloudinaryLogoUrl = '';
function handleLogoSelect(input) {
var file = input.files[0];
if (!file) return;
var preview = document.getElementById('logo-preview');
var thumb = document.getElementById('logo-thumb');
var name = document.getElementById('logo-preview-name');
var status = document.getElementById('logo-preview-status');
var progress = document.getElementById('upload-progress');
var bar = document.getElementById('upload-progress-bar');
var reader = new FileReader();
reader.onload = function(e) { thumb.src = e.target.result; };
reader.readAsDataURL(file);
name.textContent = file.name;
status.textContent = 'Uploading to secure storage…';
status.className = 'logo-preview-status uploading';
progress.classList.add('show');
bar.style.width = '0%';
preview.classList.add('show');
cloudinaryLogoUrl = '';
var formData = new FormData();
formData.append('file', file);
formData.append('upload_preset', CLOUDINARY_PRESET);
formData.append('folder', 'dpstore-logos');
var xhr = new XMLHttpRequest();
xhr.open('POST', 'https://api.cloudinary.com/v1_1/' + CLOUDINARY_CLOUD + '/image/upload');
xhr.upload.onprogress = function(e) {
if (e.lengthComputable) {
bar.style.width = Math.round((e.loaded / e.total) * 100) + '%';
}
};
xhr.onload = function() {
if (xhr.status === 200) {
var res = JSON.parse(xhr.responseText);
cloudinaryLogoUrl = res.secure_url;
status.textContent = '✓ Uploaded successfully';
status.className = 'logo-preview-status done';
bar.style.width = '100%';
setTimeout(function() { progress.classList.remove('show'); }, 800);
} else {
status.textContent = 'Upload failed — logo will be noted but not attached';
status.className = 'logo-preview-status error';
progress.classList.remove('show');
}
};
xhr.onerror = function() {
status.textContent = 'Upload failed — logo will be noted but not attached';
status.className = 'logo-preview-status error';
progress.classList.remove('show');
};
xhr.send(formData);
}
var cloudinaryLogoUrl = '';
function handleLogoSelect(input) {
if (!input.files || !input.files[0]) return;
var file = input.files[0];
var reader = new FileReader();
reader.onload = function(e) {
document.getElementById('logo-preview-thumb').src = e.target.result;
document.getElementById('logo-preview-name').textContent = file.name;
document.getElementById('logo-preview-status').textContent = 'Ready to upload';
document.getElementById('logo-preview-status').className = 'logo-preview-status';
document.getElementById('logo-preview').classList.add('show');
};
reader.readAsDataURL(file);
}
async function uploadLogoToCloudinary(file, storeName, orgName) {
var progress = document.getElementById('upload-progress');
var bar = document.getElementById('upload-progress-bar');
var status = document.getElementById('logo-preview-status');
progress.classList.add('show');
status.textContent = 'Uploading…';
status.className = 'logo-preview-status uploading';
bar.style.width = '20%';
var publicId = (storeName + ' - ' + orgName).replace(/[^a-zA-Z0-9 -]/g, '').trim();
var formData = new FormData();
formData.append('file', file);
formData.append('upload_preset', CLOUDINARY_PRESET);
formData.append('public_id', publicId);
formData.append('folder', 'dpstore-logos');
try {
bar.style.width = '60%';
var res = await fetch('https://api.cloudinary.com/v1_1/' + CLOUDINARY_CLOUD + '/image/upload', {
method: 'POST',
body: formData
});
var data = await res.json();
bar.style.width = '100%';
if (data.secure_url) {
cloudinaryLogoUrl = data.secure_url;
status.textContent = '✓ Uploaded successfully';
status.className = 'logo-preview-status done';
return data.secure_url;
} else {
throw new Error('Upload failed');
}
} catch(e) {
status.textContent = '✗ Upload failed — logo will be requested separately';
status.className = 'logo-preview-status error';
bar.style.width = '0%';
return '';
} finally {
setTimeout(function() { progress.classList.remove('show'); }, 1000);
}
}
async function submitForm() {
document.getElementById('submitting-overlay').classList.add('show');
var logoInput = document.getElementById('store_logo');
var logoUrl = '';
if (logoInput && logoInput.files && logoInput.files[0]) {
var storeName = document.getElementById('store_name').value || 'Store';
var orgName = document.getElementById('org_name').value || 'Org';
logoUrl = await uploadLogoToCloudinary(logoInput.files[0], storeName, orgName);
}
function g(id) { return (document.getElementById(id) || {}).value || ''; }
var shipping = document.querySelector('input[name="shipping"]:checked');
var logo = document.getElementById('store_logo');
var payload = {
organization:     g('org_name'),
contact:          g('contact_name'),
email:            g('email'),
phone:            g('phone'),
storeName:        g('store_name'),
logoFileName:     logo && logo.files[0] ? logo.files[0].name : '',
logoUrl:          cloudinaryLogoUrl || 'Not uploaded',
brandColor:       g('brand_color'),
countdown:        document.getElementById('countdown').checked ? 'Yes' : 'No',
isFundraiser:     document.getElementById('is_fundraiser').checked ? 'Yes' : 'No',
fundraiserTier:   (function() { var t = document.querySelector('input[name="fundraiser_tier"]:checked'); return t ? t.value : ''; })(),
deliveryDeadline: g('delivery_date'),
shipping:         shipping ? shipping.value : '',
shippingLabel:    shipping ? (shipping.value === 'individual' ? 'Ship to each customer individually' : 'Bulk ship for self-distribution') : '',
bulkAddress:      g('bulk_address'),
notes:            g('notes'),
submittedAt:      new Date().toLocaleString(),
products:         Object.values(selProds).map(function(item) {
return {
name:   item.product.fieldData.name,
id:     item.product.id,
price:  item.product.fieldData['starting-at-price'] || '',
sku:    item.product.fieldData['sku'] || '',
colors: Array.from(item.colors).map(function(cid) { return allColors[cid] ? allColors[cid].name : cid; })
};
})
};
try {
var zapPayload = Object.assign({}, payload);
zapPayload.shipping = payload.shipping || '';
delete zapPayload.shippingLabel;
delete zapPayload.bulkAddress;
zapPayload.products = payload.products.map(function(p) {
var sku = p.sku ? ' [SKU: ' + p.sku + ']' : '';
return p.name + sku + ' — Colors: ' + (p.colors.length ? p.colors.join(', ') : 'None selected');
}).join(' | ');
var formData = new FormData();
Object.keys(zapPayload).forEach(function(key) {
formData.append(key, zapPayload[key]);
});
await fetch(ZAPIER_WEBHOOK, {
method: 'POST',
body: formData
});
} catch(e) {
console.warn('Zapier webhook not configured yet.', e);
}
document.getElementById('submitting-overlay').classList.remove('show');
document.getElementById('confirm-email').textContent = payload.email;
document.getElementById('progress-wrap').style.display = 'none';
STEPS.forEach(function(s) { document.getElementById(s).classList.toggle('active', s === 'step-success'); });
currentStep = 4;
}
function resetForm() {
selProds = {};
allProducts = [];
allColors = {};
activeCategory = 'all';
document.querySelectorAll('input:not([type=color]):not([type=radio]):not([type=checkbox]), textarea').forEach(function(el) { el.value = ''; });
document.querySelectorAll('input[type=radio]').forEach(function(el) { el.checked = false; });

document.getElementById('is_fundraiser').checked = false;
cloudinaryLogoUrl = '';
document.getElementById('logo-preview').classList.remove('show');
document.getElementById('logo-thumb').src = '';
document.querySelectorAll('input[name="fundraiser_tier"]').forEach(function(r) { r.checked = false; });
document.getElementById('fundraiser_tiers').classList.remove('show');
document.getElementById('bulk_address_wrap').classList.remove('show');
document.getElementById('progress-wrap').style.display = 'flex';
document.getElementById('cat-filter-wrap').style.display = 'none';
var s = document.getElementById('product-search'); if(s) s.value = '';
cloudinaryLogoUrl = '';
var lp = document.getElementById('logo-preview'); if(lp) lp.classList.remove('show');
var pb = document.getElementById('upload-progress'); if(pb) pb.classList.remove('show');
document.getElementById('products-container').innerHTML = '<div class="products-loading"><div class="loader"></div>Loading your product catalog…</div>';
goTo(0);
}
document.querySelectorAll('input, select, textarea').forEach(function(el) {
el.addEventListener('input', function() {
el.classList.remove('err');
var err = document.getElementById('err_' + el.id);
if (err) err.classList.remove('show');
});
});
document.addEventListener('DOMContentLoaded', function() {
var form = document.getElementById('progress-wrap') ? document : null;
if (!form) return;
document.addEventListener('click', function(e) {
var el = e.target.closest('[data-goto]');
if (el) { goTo(parseInt(el.dataset.goto)); return; }
var action = e.target.closest('[data-action]');
if (!action) return;
var act = action.dataset.action;
if (act === 'submit') submitForm();
if (act === 'reset') resetForm();
});
document.addEventListener('change', function(e) {
var action = e.target.closest('[data-action]') || (e.target.dataset && e.target.dataset.action ? e.target : null);
if (!action) return;
var act = action.dataset ? action.dataset.action : null;
if (!act) return;
if (act === 'shipping') handleShipping(e.target.value);
if (act === 'fundraiser') handleFundraiser(e.target.checked);
if (act === 'logo') handleLogoSelect(e.target);
if (act === 'colorpick') document.getElementById('hex_display').textContent = e.target.value.toUpperCase();
});
document.addEventListener('input', function(e) {
if (e.target.dataset && e.target.dataset.action === 'search') searchProducts(e.target.value);
if (e.target.dataset && e.target.dataset.action === 'colorpick') document.getElementById('hex_display').textContent = e.target.value.toUpperCase();
});
});

// Report height to parent for iframe auto-resize
function reportHeight() {
  var h = document.body.scrollHeight;
  window.parent.postMessage({ height: h }, '*');
}
var resizeObserver = new ResizeObserver(reportHeight);
resizeObserver.observe(document.body);
reportHeight();

// Event delegation
document.addEventListener('DOMContentLoaded', function() {
  document.addEventListener('click', function(e) {
    var go = e.target.closest('[data-goto]');
    if (go) { goTo(parseInt(go.dataset.goto)); return; }
    var btn = e.target.closest('[data-action]');
    if (!btn) return;
    var act = btn.dataset.action;
    if (act === 'submit') submitForm();
    if (act === 'reset') resetForm();
    if (act === 'color') { toggleColor(btn.dataset.pid, btn.dataset.cid, btn); }
    if (act === 'filter') { filterCategory(btn.dataset.cat); }
  });
  document.addEventListener('change', function(e) {
    var el = e.target;
    var act = el.dataset.action;
    if (!act) return;
    if (act === 'shipping') handleShipping(el.value);
    if (act === 'fundraiser') handleFundraiser(el.checked);
    if (act === 'logo') handleLogoSelect(el);
    if (act === 'colorpick') { var h = document.getElementById('hex_display'); if(h) h.textContent = el.value.toUpperCase(); }
  });
  document.addEventListener('input', function(e) {
    var el = e.target;
    if (el.dataset.action === 'search') searchProducts(el.value);
    if (el.dataset.action === 'colorpick') { var h = document.getElementById('hex_display'); if(h) h.textContent = el.value.toUpperCase(); }
  });
});
