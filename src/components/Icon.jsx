// Mapeia antigos emojis salvos no Firestore para classes oficiais do Font Awesome 6,
// garantindo compatibilidade total com categorias já criadas anteriormente.
const LEGACY_EMOJI_TO_FA = {
  '🍽️': 'fa-utensils',
  '🏠': 'fa-house',
  '🚗': 'fa-car',
  '🩺': 'fa-stethoscope',
  '🎉': 'fa-champagne-glasses',
  '📚': 'fa-graduation-cap',
  '📄': 'fa-file-invoice-dollar',
  '📦': 'fa-box-open',
  '🏷️': 'fa-tag',
  '🛒': 'fa-cart-shopping',
  '☕': 'fa-mug-hot',
  '🍕': 'fa-pizza-slice',
  '🐾': 'fa-paw',
  '🎁': 'fa-gift',
  '✈️': 'fa-plane',
  '🏋️': 'fa-dumbbell',
  '💊': 'fa-pills',
  '📱': 'fa-mobile-screen-button',
  '💻': 'fa-laptop',
  '🎬': 'fa-clapperboard',
  '🛠️': 'fa-screwdriver-wrench',
  '👶': 'fa-baby',
  '🌿': 'fa-leaf',
  '💰': 'fa-sack-dollar',
};

// Converte qualquer valor de ícone (classe FA ou emoji antigo) para uma classe Font Awesome válida
export function resolveFaIconClass(iconValue, fallback = 'fa-tag') {
  if (!iconValue) return `fa-solid ${fallback}`;
  const trimmed = String(iconValue).trim();

  if (trimmed.startsWith('fa-solid ') || trimmed.startsWith('fa-brands ') || trimmed.startsWith('fa-regular ')) {
    return trimmed;
  }

  if (trimmed.startsWith('fa-')) {
    return `fa-solid ${trimmed}`;
  }

  const mapped = LEGACY_EMOJI_TO_FA[trimmed];
  if (mapped) {
    return `fa-solid ${mapped}`;
  }

  return `fa-solid ${fallback}`;
}

// Componente padronizado para renderizar ícones do Font Awesome com visual limpo e profissional
export default function Icon({ name, className = '', style, title }) {
  const faClass = resolveFaIconClass(name);
  const combined = `${faClass} ${className}`.trim();

  return (
    <i
      className={combined}
      style={style}
      title={title}
      aria-hidden={title ? undefined : 'true'}
    />
  );
}
