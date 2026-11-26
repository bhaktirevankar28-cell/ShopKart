const CACHE_KEY = 'shopkart_openverse_product_images_v1';
const CACHE_TTL = 1000 * 60 * 60 * 24 * 14;
const REQUEST_GAP = 1150;
let queue = Promise.resolve();
let lastRequestAt = 0;

const STOP = new Set(['the','and','for','with','from','edition','model','series','inch','size','new','men','women','mens','womens','unisex','wireless','portable','original','classic','fit','regular','slim','cotton','printed','solid','set','pack','piece','generation','gen','series','black','white','blue','red','green','large','small','medium','book','shoes','shoe','shirt','tshirt','tee','laptop','phone','smartphone','headphones','watch','camera','speaker','cream','serum','face','skin','cleanser','wash','gel','matte','liquid','foundation','running','training','fitness','yoga','mat','bag','wallet','case','charger','bottle','kettle','mixer','grinder','cooker','microwave','vacuum','refrigerator','fan','bulb','table','pillow','jacket','jeans','dress','kurta','hoodie','trousers','pants','sneakers','sandals','racket','bat','ball','treadmill','bike','tracker','smartwatch','pen','trolley','backpack','sunglasses','belt','flask','bottle','trolley','luggage','book','novel']);

function words(value) {
  return String(value || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(w => (w.length > 1 || /^\d+$/.test(w)) && !STOP.has(w));
}
function readCache() {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}'); } catch { return {}; }
}
function writeCache(cache) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(cache)); } catch { /* storage quota: keep the current session working */ }
}
function scoreResult(result, product) {
  const tags = Array.isArray(result.tags) ? result.tags.map(t => typeof t === 'string' ? t : t.name).join(' ') : '';
  const normalize = value => String(value || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, ' ');
  const titleText = normalize(result.title || '');
  const haystack = `${titleText} ${normalize(tags)}`;
  const brand = words(product.brand);
  const model = words(product.name);
  const brandHits = brand.filter(w => haystack.includes(w));
  const titleModelHits = model.filter(w => titleText.includes(w));
  const modelHits = model.filter(w => haystack.includes(w));
  const requiredModelHits = model.length <= 1 ? 1 : Math.max(1, Math.ceil(model.length * 0.5));
  const brandOkay = brand.length === 0 || brandHits.length >= 1;
  // Be deliberately conservative: model words must appear in the image title itself,
  // not merely in broad tags, so a generic category photo is never silently substituted.
  const modelOkay = titleModelHits.length >= requiredModelHits;
  if (!brandOkay || !modelOkay) return -1;
  return (titleModelHits.length / Math.max(1, model.length)) * 0.8 + (brandHits.length / Math.max(1, brand.length)) * 0.2;
}
function wait(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

export function findProductImage(product) {
  const cacheKey = `${product.brand || ''}|${product.name || ''}`.toLowerCase();
  const cached = readCache()[cacheKey];
  if (cached && Date.now() - cached.savedAt < CACHE_TTL) return Promise.resolve(cached.value);
  const task = queue.then(async () => {
    const delay = Math.max(0, REQUEST_GAP - (Date.now() - lastRequestAt));
    if (delay) await wait(delay);
    lastRequestAt = Date.now();
    const query = `${product.brand || ''} ${product.name || ''}`.trim();
    const params = new URLSearchParams({ q: `"${query}"`, license_type: 'commercial', category: 'photograph', page_size: '20', filter_dead: 'true' });
    const response = await fetch(`https://api.openverse.org/v1/images/?${params.toString()}`, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`Openverse returned ${response.status}`);
    const data = await response.json();
    const candidates = (data.results || []).map(item => ({ item, score: scoreResult(item, product) })).filter(x => x.score >= 0.55 && x.item.url && x.item.license_url && x.item.foreign_landing_url).sort((a,b) => b.score - a.score);
    const cache = readCache();
    const used = new Set(Object.entries(cache).filter(([key, val]) => key !== cacheKey && val?.value?.url).map(([, val]) => val.value.url));
    const match = candidates.find(x => !used.has(x.item.url));
    const value = match ? {
      url: match.item.url,
      title: match.item.title || product.name,
      creator: match.item.creator || 'Unknown creator',
      creatorUrl: match.item.creator_url || '',
      sourceUrl: match.item.foreign_landing_url,
      license: match.item.license || 'Creative Commons',
      licenseVersion: match.item.license_version || '',
      licenseUrl: match.item.license_url,
      attribution: match.item.attribution || '',
      provider: match.item.provider || '',
      score: match.score
    } : null;
    cache[cacheKey] = { savedAt: Date.now(), value };
    writeCache(cache);
    return value;
  });
  queue = task.catch(() => undefined);
  return task;
}
