import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getProductById, getAllProducts } from '../services/productsService';
import { getDeliveryTypes } from '../services/ordersService';
import { useCart } from '../contexts/CartContext';
import { useAnalytics } from '../hooks/useAnalytics';
import { addRecentlyViewed } from '../services/userActivityService';
import { getBestProductImage, getProductEmoji } from '../services/imageService';
import { Toast } from '../components/Toast';
import { ProductSoldTrust } from '../components/ProductSoldTrust';
import './ProductDetail.css';

const formatPrice = (price) => {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(price);
};

/** Etiquetas de disponibilidad para la tienda en línea */
const PRODUCT_AVAILABILITY_LABELS = {
  online_pickup: 'Disponible solo en línea',
  local_delivery: 'Disponible ahora',
  in_store_only: 'Solo en sucursal',
};

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { logViewItem } = useAnalytics();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedPresentation, setSelectedPresentation] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [toast, setToast] = useState({ open: false, message: '', type: 'info' });
  const [fallbackImage, setFallbackImage] = useState(null);
  const [imageError, setImageError] = useState(false);
  const [deliveryTypes, setDeliveryTypes] = useState([]);
  const [deliveryTypesLoading, setDeliveryTypesLoading] = useState(false);
  const [recommendations, setRecommendations] = useState([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);

  useEffect(() => {
    if (id) loadProduct();
    // Reiniciar la cantidad al cambiar de producto para no arrastrar el valor anterior
    setQuantity(1);
  }, [id]);

  /** Cuando el producto es "Disponible ahora" (inventario local), cargar tipos de entrega de la sucursal del producto. */
  useEffect(() => {
    const availability = product?.productAvailability ? String(product.productAvailability).trim() : null;
    const isLocalDelivery = (availability || 'local_delivery') === 'local_delivery';
    if (!product || !isLocalDelivery) {
      setDeliveryTypes([]);
      return;
    }
    const branchId = product.branchId ?? null;
    let cancelled = false;
    setDeliveryTypesLoading(true);
    getDeliveryTypes(branchId)
      .then((types) => {
        if (!cancelled && Array.isArray(types)) setDeliveryTypes(types);
      })
      .catch(() => {
        if (!cancelled) setDeliveryTypes([]);
      })
      .finally(() => {
        if (!cancelled) setDeliveryTypesLoading(false);
      });
    return () => { cancelled = true; };
  }, [product?.id, product?.productAvailability, product?.branchId]);

  /** Recomendaciones: productos de la misma categoría (excluyendo el actual) */
  useEffect(() => {
    const categoryId = product?.category?.id ?? product?.categoryId;
    if (!product?.id || !categoryId) {
      setRecommendations([]);
      setRecommendationsLoading(false);
      return;
    }
    let cancelled = false;
    setRecommendationsLoading(true);
    getAllProducts({
      categoryId,
      showInStoreOnly: true,
      includePresentations: true,
      limit: 20,
    })
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : data?.products ?? [];
        const filtered = list.filter((p) => Number(p.id) !== Number(product.id));
        setRecommendations(filtered.slice(0, 12));
      })
      .catch(() => {
        if (!cancelled) setRecommendations([]);
      })
      .finally(() => {
        if (!cancelled) setRecommendationsLoading(false);
      });
    return () => { cancelled = true; };
  }, [product?.id, product?.category?.id, product?.categoryId]);

  const loadProduct = async () => {
    try {
      setLoading(true);
      setImageError(false);
      const data = await getProductById(id, true, true);
      setProduct(data);
      logViewItem(data);
      addRecentlyViewed(data);

      if (!data.images || data.images.length === 0) {
        try {
          const imageUrl = await getBestProductImage(data, true);
          setFallbackImage(imageUrl);
        } catch (error) {
          console.error('Error cargando imagen de fallback:', error);
        }
      }

      if (data.presentations && data.presentations.length > 0) {
        const defaultPresentation =
          data.presentations.find((p) => p.isDefault) || data.presentations[0];
        setSelectedPresentation(defaultPresentation);
      }
    } catch (error) {
      console.error('Error cargando producto:', error);
      alert('No se pudo cargar el producto');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = () => {
    if (!product) return;
    if (product.presentations?.length > 0 && !selectedPresentation) {
      setToast({ open: true, message: 'Elige una presentación antes de agregar al carrito.', type: 'info' });
      return;
    }
    setIsAdding(true);
    // Precio final que ve el cliente: considera mayoreo (tramo por cantidad) y
    // promoción. Se usa el más bajo entre ambos cuando los dos aplican.
    // `getDisplayPrice()` ya resuelve esa lógica, así que se reutiliza.
    const overrideUnitPrice =
      (hasTieredPricing || isPromoActive) && !selectedPresentation
        ? getDisplayPrice()
        : null;
    addToCart(product, selectedPresentation, quantity, overrideUnitPrice);
    setToast({ open: true, message: '¡Agregado al carrito!', type: 'success' });
    setTimeout(() => {
      setIsAdding(false);
      setShowSuccess(true);
    }, 350);
    setTimeout(() => setShowSuccess(false), 2800);
  };

  const hasPresentations = product?.presentations && product.presentations.length > 1;

  // Precios escalonados (mayoreo): solo si el producto es "tiered", NO tiene
  // presentaciones (el escalonado aplica al precio por pieza) y hay tramos.
  const tieredPrices =
    product?.pricingMode === 'tiered' && !hasPresentations && Array.isArray(product?.priceTiers)
      ? [...product.priceTiers].sort((a, b) => a.minQty - b.minQty)
      : [];
  const hasTieredPricing = tieredPrices.length > 0;

  /**
   * Resuelve el tramo de precio escalonado que aplica a una cantidad dada.
   * Escalón SIMPLE: toda la cantidad se cobra al precio del tramo donde cae
   * (mismo criterio que el POS físico). Si la cantidad no cae en ningún tramo,
   * devuelve null (se usa el precio base del producto).
   */
  const getTierForQuantity = (qty) =>
    tieredPrices.find(
      (t) => qty >= t.minQty && (t.maxQty == null || qty <= t.maxQty)
    ) || null;

  /** Precio por pieza vigente según la cantidad (tiered) o el precio base. */
  const getUnitPriceForQuantity = (qty) => {
    if (hasTieredPricing) {
      const tier = getTierForQuantity(qty);
      if (tier) return tier.unitPrice;
    }
    return product?.price || 0;
  };

  /** Precio de una unidad de presentación (total = piezas × precio por pieza). Sin presentación: precio por pieza vigente (considera mayoreo y promo). */
  const getDisplayPrice = () => {
    if (selectedPresentation) {
      return selectedPresentation.quantity * selectedPresentation.unitPrice;
    }
    // Promo tiene prioridad sobre el precio base pero no sobre el mayoreo
    // cuando el mayoreo ya da un precio menor que la promo.
    const tieredUnit = hasTieredPricing ? getUnitPriceForQuantity(quantity) : null;
    const promoUnit =
      product?.isPromo &&
      product?.promoPrice != null &&
      (product?.promoEndsAt == null || new Date(product.promoEndsAt) > new Date())
        ? product.promoPrice
        : null;
    if (tieredUnit != null && promoUnit != null) {
      return Math.min(tieredUnit, promoUnit);
    }
    if (tieredUnit != null) return tieredUnit;
    if (promoUnit != null) return promoUnit;
    return product?.price || 0;
  };

  /** Total a pagar: (precio por unidad de presentación) × cantidad de unidades elegidas. */
  const getTotalPrice = () => getDisplayPrice() * quantity;

  /** Total de una presentación: piezas × precio por pieza (para mostrar en cada opción). */
  const getPresentationTotal = (p) => (p?.quantity ?? 0) * (p?.unitPrice ?? 0);

  // Inventario: solo mostramos stock cuando el producto lo rastrea
  // (trackInventory). Si no rastrea inventario, no hay noción de stock y se
  // considera siempre disponible.
  const tracksInventory = Boolean(
    product?.inventory && (product.inventory.trackInventory ?? product.trackInventory)
  );
  const stockUnits = tracksInventory ? product.inventory.currentStock : null;
  const hasStock = tracksInventory ? stockUnits > 0 : true;

  // --- Datos derivados para mostrar el ahorro por mayoreo de forma clara ---
  // Precio base (tramo de 1 pieza o product.price), precio vigente según la
  // cantidad actual, ahorro por pieza, y "siguiente tramo" para invitar a subir.
  const baseUnitPrice = hasTieredPricing ? getUnitPriceForQuantity(1) : (product?.price || 0);
  const currentUnitPrice = getUnitPriceForQuantity(quantity);
  const currentTier = hasTieredPricing ? getTierForQuantity(quantity) : null;
  const savingPerPiece = Math.max(0, baseUnitPrice - currentUnitPrice);
  // Siguiente tramo con precio más bajo que el actual (para el mensaje "agregá N más").
  const nextCheaperTier = hasTieredPricing
    ? tieredPrices.find((t) => t.minQty > quantity && t.unitPrice < currentUnitPrice)
    : null;
  const unitsToNextTier = nextCheaperTier ? nextCheaperTier.minQty - quantity : 0;

  // --- Stock máximo por cantidad seleccionada ---
  // El stock es en unidades BASE (piezas). Con presentación hay que convertir:
  //   maxUnidades = floor(piezasDisponibles / piezasPorPresentación)
  // Sin inventario rastreado: sin límite (null = cualquier cantidad es válida).
  const piezasDisponibles = tracksInventory ? (stockUnits ?? 0) : null;
  const piezasPorUnidad = selectedPresentation?.quantity ?? 1;
  const maxQuantity =
    piezasDisponibles != null ? Math.floor(piezasDisponibles / piezasPorUnidad) : null;

  // --- Promoción ---
  // La promo aplica solo cuando no hay presentación seleccionada y no hay
  // precio de mayoreo activo (el mayoreo y la promo son excluyentes en
  // el detalle: si el cliente ya está en un tramo de descuento por cantidad,
  // no se apila la promo sobre el mayoreo).
  const isPromoActive =
    product?.isPromo === true &&
    product?.promoPrice != null &&
    product.promoPrice < (product?.price || 0) &&
    (product?.promoEndsAt == null || new Date(product.promoEndsAt) > new Date()) &&
    !selectedPresentation;
  const promoSavingPct = isPromoActive
    ? Math.round(((product.price - product.promoPrice) / product.price) * 100)
    : 0;
  const availability = product?.productAvailability ? String(product.productAvailability).trim() : null;
  const effectiveAvailability = availability || 'local_delivery';
  const isOnlinePickup = effectiveAvailability === 'online_pickup';
  const isLocalDelivery = effectiveAvailability === 'local_delivery';

  const addToCartButtonText = isAdding
    ? 'Agregando...'
    : showSuccess
      ? '✓ Agregado al carrito'
      : 'Agregar al carrito';
  const isInStoreOnly = effectiveAvailability === 'in_store_only';
  const availabilityLabel = availability ? PRODUCT_AVAILABILITY_LABELS[availability] : null;

  let mainImageUrl = null;
  if (product?.images?.length > 0) {
    mainImageUrl = product.images[currentImageIndex].url;
  } else if (fallbackImage && !imageError) {
    mainImageUrl = fallbackImage;
  }

  if (loading) {
    return (
      <div className="pdp-page">
        <div className="pdp-loading">
          <div className="pdp-loading-spinner" />
          <p>Cargando producto...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="pdp-page">
        <div className="pdp-error">
          <div className="pdp-error-icon">⚠️</div>
          <h3>Producto no encontrado</h3>
          <button type="button" className="pdp-back-btn" onClick={() => navigate('/products')}>
            Volver a productos
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pdp-page">
      <Toast
        open={toast.open}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
        duration={toast.type === 'success' ? 2500 : 4000}
      />
      <div className="pdp-container">
        <nav className="pdp-breadcrumb">
          <Link to="/products">Inicio</Link>
          <span>›</span>
          <Link to="/products">Productos</Link>
          <span>›</span>
          {product.category && (
            <>
              <Link to={`/products?categoryId=${product.category.id}`}>
                {product.category.name}
              </Link>
              <span>›</span>
            </>
          )}
          <span className="pdp-breadcrumb-current">{product.name}</span>
        </nav>

        <div className="pdp-content">
          <div className="pdp-gallery">
            <div className="pdp-main-image-wrap">
              {mainImageUrl ? (
                <img
                  src={mainImageUrl}
                  alt={product.name}
                  onError={() => setImageError(true)}
                />
              ) : (
                <span className="pdp-emoji-fallback">{getProductEmoji(product)}</span>
              )}
            </div>
            {product.images && product.images.length > 1 && (
              <div className="pdp-thumbnails">
                {product.images.map((img, index) => (
                  <button
                    key={img.id}
                    type="button"
                    className={`pdp-thumb ${index === currentImageIndex ? 'active' : ''}`}
                    onClick={() => setCurrentImageIndex(index)}
                    aria-label={`Ver imagen ${index + 1}`}
                  >
                    <img src={img.url} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pdp-info">
            <div className="pdp-meta">
              {product.category && (
                <span className="pdp-category-badge">{product.category.name}</span>
              )}
              {product.code && (
                <span className="pdp-code-badge">Código: {product.code}</span>
              )}
            </div>

            <h1 className="pdp-title">{product.name}</h1>

            <div className="pdp-price-block">
              {isPromoActive && (
                <span className="pdp-promo-badge">🔥 -{promoSavingPct}% Oferta</span>
              )}
              <div className="pdp-price-row">
                <span className="pdp-price-main">{formatPrice(getDisplayPrice())}</span>
                <span className="pdp-price-unit">por {product.unitName ? product.unitName: 'Pieza'}</span>
              </div>
              {isPromoActive && (
                <span className="pdp-price-was">
                  Precio normal: <s>{formatPrice(product.price)}</s>
                  {' '}· Ahorrás {formatPrice(product.price - product.promoPrice)} por {product.unitName ? product.unitName: 'Pieza'}
                </span>
              )}
              {!isPromoActive && !selectedPresentation && savingPerPiece > 0 && (
                <span className="pdp-price-was">
                  antes <s>{formatPrice(baseUnitPrice)}</s>
                </span>
              )}
            </div>

            {tracksInventory && (
              <div className={`pdp-stock ${hasStock ? 'in-stock' : 'out-of-stock'}`}>
                {hasStock ? (
                  <>✓ En stock{stockUnits != null ? ` · ${stockUnits} ${stockUnits === 1 ? 'disponible' : 'disponibles'}` : ''}</>
                ) : (
                  <>✕ Sin stock</>
                )}
              </div>
            )}

            {hasTieredPricing && (
              <section className="pdp-tiers" aria-label="Precios por mayoreo">
                <h4 className="pdp-tiers-title">Precios por cantidad (mayoreo)</h4>
                <p className="pdp-tiers-desc">
                  El precio por pieza baja automáticamente según cuántas lleves.
                </p>
                <ul className="pdp-tiers-list">
                  {tieredPrices.map((tier, index) => {
                    const isActive = currentTier && currentTier === tier;
                    return (
                      <li
                        key={tier.id ?? index}
                        className={`pdp-tier-row ${isActive ? 'pdp-tier-row--active' : ''}`}
                        aria-current={isActive ? 'true' : undefined}
                      >
                        <span className="pdp-tier-range">
                          {tier.maxQty != null
                            ? `${tier.minQty} a ${tier.maxQty} pzas`
                            : `${tier.minQty} pzas o más`}
                          {isActive && (
                            <span className="pdp-tier-badge">Tu precio</span>
                          )}
                        </span>
                        <span className="pdp-tier-price">
                          {formatPrice(tier.unitPrice)}
                          <span className="pdp-tier-price-unit"> /pza</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>

                {savingPerPiece > 0 && (
                  <p className="pdp-tiers-saving" role="status">
                    🎉 Estás ahorrando <strong>{formatPrice(savingPerPiece)}</strong> por pieza
                    {quantity > 1 && (
                      <> · <strong>{formatPrice(savingPerPiece * quantity)}</strong> en total</>
                    )}
                  </p>
                )}

                {nextCheaperTier && unitsToNextTier > 0 && (
                  <button
                    type="button"
                    className="pdp-tiers-next"
                    onClick={() => setQuantity(nextCheaperTier.minQty)}
                  >
                    Agregá {unitsToNextTier} {unitsToNextTier === 1 ? 'pieza' : 'piezas'} más y pagá
                    {' '}{formatPrice(nextCheaperTier.unitPrice)}/pza
                  </button>
                )}
              </section>
            )}
            {(isLocalDelivery || (isOnlinePickup && (product.branchInfo?.name || product.branch || product.branchInfo?.description))) && (
              <section className="pdp-delivery-card" aria-label="Entrega y disponibilidad">
                {isLocalDelivery && (
                  <>
                    <h3 className="pdp-delivery-card-title">Forma{deliveryTypes.length > 0 ? 's' : ''} de Entrega</h3>
                    {deliveryTypesLoading ? (
                      <p className="pdp-delivery-card-line">Cargando opciones de entrega...</p>
                    ) : deliveryTypes.length > 0 ? (
                      <ul className="pdp-delivery-card-options" aria-label="Opciones de entrega">
                        {deliveryTypes.map((type) => (
                          <li key={type.id} className="pdp-delivery-card-option">
                            <span className="pdp-delivery-card-option-name">
                              {type.code === 'delivery' ? '🚚 ' : '📍 '}
                              {type.name}
                            </span>
                            {type.cost != null && Number(type.cost) > 0 ? (
                              <span className="pdp-delivery-card-option-cost">Costo adicional</span>
                            ) : (<span className="pdp-delivery-card-option-cost">Gratis</span>)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="pdp-delivery-card-line">
                        🚚 A domicilio ó Recoger en tienda
                      </p>
                    )}
                    <p className="pdp-delivery-card-note">Una vez confirmada disponibilidad</p>
                  </>
                )}
                {isOnlinePickup && (product.branchInfo?.name || product.branch || product.branchInfo?.description) && (
                  <>
                    <h3 className="pdp-delivery-card-title">Disponible solo en Tienda Online</h3>
                    <p className="pdp-delivery-card-line">
                      📍 Entrega en sucursal · ⏱ Listo en 6 a 12 días
                    </p>
                    <div className="pdp-delivery-card-branch">
                      {product.branchInfo?.logo && (
                        <img
                          src={product.branchInfo.logo}
                          alt=""
                          className="pdp-delivery-card-logo"
                        />
                      )}
                      <div className="pdp-delivery-card-branch-data">
                        {(product.branchInfo?.name || product.branch) && (
                          <p className="pdp-delivery-card-branch-name">
                            {product.branchInfo?.name || product.branch}
                          </p>
                        )}
                        {product.branchInfo?.description && (
                          <p className="pdp-delivery-card-branch-address">
                            {product.branchInfo.description}
                          </p>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </section>
            )}

            {hasPresentations && (
              <div className="pdp-presentations">
                <h4>Elige una presentación</h4>
                <p className="pdp-presentations-desc">
                  Cada opción indica la cantidad de piezas y el total de esa presentación.
                </p>
                <div className="pdp-presentations-list">
                  {product.presentations
                    .filter((presentation) => {
                      // Si no trackea inventario o piezasDisponibles no existe, la mostramos siempre
                      if (!tracksInventory || piezasDisponibles == null) return true;
                      
                      // Solo se muestra si hay suficientes piezas en stock para armar al menos 1 unidad de esta presentación
                      return piezasDisponibles >= (presentation.quantity ?? 1);
                    })
                  .map((presentation) => {
                    const totalPresentation = getPresentationTotal(presentation);
                    const isSelected = selectedPresentation?.id === presentation.id;
                    return (
                      <button
                        key={presentation.id}
                        type="button"
                        className={`pdp-presentation-btn ${isSelected ? 'selected' : ''}`}
                        onClick={() => {
                          setSelectedPresentation(presentation);
                          // Al cambiar presentación, clampear la cantidad al nuevo
                          // máximo para no quedar en un estado inválido de stock.
                          if (tracksInventory && piezasDisponibles != null) {
                            const newMax = Math.floor(piezasDisponibles / (presentation.quantity ?? 1));
                            if (newMax < 1) setQuantity(1); // se bloqueará con hasStock
                            else setQuantity((prev) => Math.min(prev, newMax));
                          }
                        }}
                        aria-pressed={isSelected}
                        aria-label={`${presentation.name}, ${presentation.quantity} piezas, total ${formatPrice(totalPresentation)}`}
                      >
                        <div className="pdp-presentation-info">
                          <span className="pdp-presentation-name">{presentation.name}</span>
                          {/*<div className="pdp-presentation-pieces">
                            <span className="pdp-presentation-pieces-badge">
                              {presentation.quantity}{' '}
                              {presentation.quantity === 1 ? 'pieza' : 'piezas'}
                            </span>
                          </div>*/
                          }
                          <div className="pdp-presentation-formula">
                            <span className="pdp-presentation-unit">
                              {formatPrice(presentation.unitPrice)}/{product.unitName ? product.unitName: 'Pieza'}
                            </span>
                            <span className="pdp-presentation-times"> × </span>
                            <span className="pdp-presentation-qty-num">{presentation.quantity} {presentation.quantity === 1 ? product.unitName || 'pieza' : product?.unitName ?  product?.unitName+'s':'piezas'}</span>
                            <span className="pdp-presentation-eq"> = </span>
                            {/*<span className="pdp-presentation-total">
                              {formatPrice(totalPresentation)}
                            </span>*/}
                          </div>
                        </div>
                        <span className="pdp-presentation-price" aria-hidden="true">
                          {formatPrice(totalPresentation)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {selectedPresentation && (
                  <div className="pdp-selected-summary">
                    <div className="pdp-selected-summary-row">
                      <span>Precio por {product.unitName ? product.unitName: 'Pieza'}</span>
                      <span className="value">{formatPrice(selectedPresentation.unitPrice)}</span>
                    </div>
                    <div className="pdp-selected-summary-row">
                      <span>
                        Total presentación ({selectedPresentation.quantity}{' '}
                        {selectedPresentation.quantity === 1 ?  product.unitName||'pieza' :  product.unitName ?  product.unitName+'s' : 'piezas'})
                      </span>
                      <span className="value">
                        {formatPrice(getPresentationTotal(selectedPresentation))}
                      </span>
                    </div>
                    {quantity > 1 && (
                      <div className="pdp-selected-summary-row pdp-selected-summary-total">
                        <span>Tu total ({quantity} {quantity === 1 ? 'unidad' : 'unidades'})</span>
                        <span className="value">{formatPrice(getTotalPrice())}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {isInStoreOnly ? (
              <section className="pdp-delivery-card" aria-label="Disponible solo en sucursal">
                <h3 className="pdp-delivery-card-title">Disponible solo en sucursal</h3>
                <p className="pdp-delivery-card-line">
                  📍 Servicio presencial · 💼 Atiéndete en tienda
                </p>
                {(product.branchInfo?.name || product.branch || product.branchInfo?.description) && (
                  <div className="pdp-delivery-card-branch">
                    {product.branchInfo?.logo && (
                      <img
                        src={product.branchInfo.logo}
                        alt=""
                        className="pdp-delivery-card-logo"
                      />
                    )}
                    {!product.branchInfo?.logo && (
                      <span className="pdp-delivery-card-logo-placeholder" aria-hidden>🏪</span>
                    )}
                    <div className="pdp-delivery-card-branch-data">
                      {(product.branchInfo?.name || product.branch) && (
                        <p className="pdp-delivery-card-branch-name">
                          {product.branchInfo?.name || product.branch}
                        </p>
                      )}
                      {product.branchInfo?.description && (
                        <p className="pdp-delivery-card-branch-address">
                          {product.branchInfo.description}
                        </p>
                      )}
                    </div>
                  </div>
                )}
                <p className="pdp-delivery-card-note">¡Visítanos pronto! Te atenderemos con gusto.</p>
              </section>
            ) : (
              <div className="pdp-actions">
                <div className="pdp-quantity-row">
                  <span className="pdp-quantity-label">Cantidad</span>
                  <div className="pdp-quantity-controls">
                    <button
                      type="button"
                      className="pdp-qty-btn"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      disabled={quantity <= 1}
                      aria-label="Disminuir cantidad"
                    >
                      −
                    </button>
                    <span className="pdp-qty-value">{quantity}</span>
                    <button
                      type="button"
                      className="pdp-qty-btn"
                      onClick={() =>
                        setQuantity(
                          maxQuantity != null
                            ? Math.min(quantity + 1, maxQuantity)
                            : quantity + 1
                        )
                      }
                      disabled={maxQuantity != null && quantity >= maxQuantity}
                      aria-label="Aumentar cantidad"
                    >
                      +
                    </button>
                  </div>
                  {maxQuantity != null && quantity >= maxQuantity && maxQuantity > 0 && (
                    <span className="pdp-qty-max-hint">
                      Máximo disponible: {maxQuantity}{' '}
                      {selectedPresentation
                        ? `${selectedPresentation.name}${maxQuantity === 1 ? '' : 's'}`
                        : maxQuantity === 1 ? 'pieza' : 'piezas'}
                    </span>
                  )}
                </div>
                <div className="pdp-total-row">
                  <span className="pdp-total-label">Total</span>
                  <span className="pdp-total-value">{formatPrice(getTotalPrice())}</span>
                </div>
                <button
                  type="button"
                  className={`pdp-add-to-cart ${isAdding ? 'adding' : ''} ${showSuccess ? 'success' : ''}`}
                  onClick={handleAddToCart}
                  disabled={!hasStock || isAdding}
                  aria-live="polite"
                  aria-busy={isAdding}
                >
                  <span
                    className={`pdp-add-to-cart-text ${showSuccess && !isAdding ? 'pdp-add-to-cart-text--success' : ''}`}
                  >
                    {addToCartButtonText}
                  </span>
                </button>
                {showSuccess && (
                  <Link to="/cart" className="pdp-view-cart-link">
                    Ver carrito →
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>

        {product.description && (
          <section className="pdp-description">
            <h3>Descripción</h3>
            <p>{product.description}</p>
          </section>
        )}

        {Array.isArray(product.features) && product.features.length > 0 && (
          <section className="pdp-features" aria-label="Características del producto">
            <h3>Características</h3>
            <ul className="pdp-features-list">
              {product.features.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        {(recommendationsLoading || recommendations.length > 0) && (
          <section className="pdp-recommendations" aria-label="Productos recomendados">
            <div className="pdp-recommendations-header">
              <h2 className="pdp-recommendations-title">También te puede interesar</h2>
              {product.category?.name && (
                <Link
                  to={`/products?categoryId=${product.category.id}`}
                  className="pdp-recommendations-subtitle pdp-recommendations-subtitle-link"
                >
                  Más de {product.category.name} →
                </Link>
              )}
            </div>
            {recommendationsLoading ? (
              <div className="pdp-recommendations-loading" aria-hidden>
                <div className="pdp-loading-spinner" />
                <span>Cargando recomendaciones...</span>
              </div>
            ) : (
              <div className="pdp-recommendations-scroll">
                {recommendations.map((rec) => {
                  const imageUrl = rec.images?.[0]?.url ?? null;
                  const defaultPrice = rec.presentations?.find((p) => p.isDefault)
                    ? rec.presentations.find((p) => p.isDefault).unitPrice
                    : rec.price;
                  const hasPresentations =
                    Array.isArray(rec.presentations) && rec.presentations.length > 0;
                  return (
                    <Link
                      key={rec.id}
                      to={`/products/${rec.id}`}
                      className="pdp-recommendations-card"
                    >
                      <div className="pdp-recommendations-card-image">
                        {imageUrl ? (
                          <img src={imageUrl} alt={rec.name} loading="lazy" />
                        ) : (
                          <span className="pdp-recommendations-card-emoji">
                            {getProductEmoji(rec)}
                          </span>
                        )}
                      </div>
                      <div className="pdp-recommendations-card-body">
                        <h4 className="pdp-recommendations-card-name">{rec.name}</h4>
                        <ProductSoldTrust product={rec} />
                        {!hasPresentations && (
                          <span className="pdp-recommendations-card-price">
                            {formatPrice(defaultPrice ?? 0)}
                          </span>
                        )}
                        <span className="pdp-recommendations-card-cta">Ver producto →</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
