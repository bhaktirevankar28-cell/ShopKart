import { useEffect, useRef, useState } from 'react';
import { ImageOff, BookOpen, Watch, Shirt, Footprints, Dumbbell, Sparkles, House, Laptop } from 'lucide-react';
import { findProductImage } from '../../services/openverseImages.js';

const icons = { Electronics: Laptop, Fashion: Shirt, 'Home & Kitchen': House, Beauty: Sparkles, Footwear: Footprints, 'Sports & Fitness': Dumbbell, Accessories: Watch, Books: BookOpen };

// A dependable visual fallback is shown immediately, while the app looks for
// a verifiable product-specific image. These are category photographs, not
// claims that the photograph depicts the exact listed model.
const categoryPhotos = {
  Electronics: 'photo-1511707267537-b85faf000d1b',
  Fashion: 'photo-1483985988355-763728e1935b',
  'Home & Kitchen': 'photo-1600210492486-724fe5c67fb0',
  Beauty: 'photo-1596462502278-27bfdc403348',
  Footwear: 'photo-1542291026-7eec264c27ff',
  'Sports & Fitness': 'photo-1517836357463-d25dfeac3438',
  Accessories: 'photo-1523275335684-37898b6baf30',
  Books: 'photo-1544947950-fa07a98d237f'
};

function categoryPhoto(product) {
  const photoId = categoryPhotos[product.category] || categoryPhotos.Electronics;
  return `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=900&q=82`;
}

export default function ProductImage({ product, className = '', showCredit = false }) {
  const host = useRef(null);
  const [asset, setAsset] = useState(null);
  const [status, setStatus] = useState('loading');
  const [failed, setFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const Icon = icons[product.category] || ImageOff;
  const fallbackUrl = categoryPhoto(product);

  useEffect(() => {
    let active = true;
    setAsset(null);
    setFailed(false);
    setFallbackFailed(false);
    setStatus('loading');

    if (product.image && /^https?:\/\//i.test(product.image)) {
      setAsset({ url: product.image, exact: true });
      setStatus('ready');
      return () => { active = false; };
    }

    const element = host.current;
    if (!element) return () => { active = false; };
    const load = () => {
      if (!active) return;
      setStatus('searching');
      findProductImage(product).then(value => {
        if (!active) return;
        setAsset(value ? { ...value, exact: true } : null);
        setStatus(value ? 'ready' : 'fallback');
      }).catch(() => {
        if (active) setStatus('fallback');
      });
    };

    if (!('IntersectionObserver' in window)) {
      load();
      return () => { active = false; };
    }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: '360px' });
    observer.observe(element);
    return () => { active = false; observer.disconnect(); };
  }, [product.id, product.brand, product.name, product.image]);

  const showExact = asset?.url && !failed;
  const showFallback = !showExact && !fallbackFailed;

  return <div ref={host} className={`sk-product-photo ${className} ${status === 'searching' ? 'is-searching' : ''}`}>
    {showExact ? (
      <img src={asset.url} alt={`${product.brand} ${product.name}`} loading="lazy" decoding="async" onError={() => setFailed(true)} />
    ) : showFallback ? (
      <img className="sk-category-fallback" src={fallbackUrl} alt={`${product.category} representative`} loading="lazy" decoding="async" onError={() => setFallbackFailed(true)} />
    ) : (
      <div className="sk-photo-placeholder" aria-label={`Image unavailable for ${product.name}`}>
        <Icon size={34}/>
        <span>Image temporarily unavailable</span>
        <small>{product.brand} · {product.name}</small>
      </div>
    )}
    {showCredit && showExact && asset?.creator && !failed && <div className="sk-image-credit">Photo: {asset.creator} · {asset.license.toUpperCase()} <a href={asset.sourceUrl} target="_blank" rel="noreferrer">Source</a> · <a href={asset.licenseUrl} target="_blank" rel="noreferrer">License</a></div>}
  </div>;
}
