const THEME_STORAGE_KEY = 'school_cms_theme';
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export const THEME_PRESETS = [
  {
    id: 'emerald',
    name: 'เขียว–ขาว (Emerald)',
    swatch: '#059669',
    secondarySwatch: '#0D9488',
    primaryHex: '#059669',
    secondaryHex: '#0D9488',
    cream: '#F4F8F5',
    primary: {
      50: '#ECFDF5', 100: '#D1FAE5', 200: '#A7F3D0', 300: '#6EE7B7',
      400: '#34D399', 500: '#10B981', 600: '#059669', 700: '#047857',
      800: '#065F46', 900: '#064E3B', 950: '#022C22',
    },
    secondary: {
      50: '#F0FDFA', 100: '#CCFBF1', 200: '#99F6E4', 300: '#5EEAD4',
      400: '#2DD4BF', 500: '#14B8A6', 600: '#0D9488', 700: '#0F766E',
      800: '#115E59', 900: '#134E4A',
    },
  },
  {
    id: 'royal-blue',
    name: 'น้ำเงิน–ขาว (Royal Blue)',
    swatch: '#2563EB',
    secondarySwatch: '#0284C7',
    primaryHex: '#2563EB',
    secondaryHex: '#0284C7',
    cream: '#F4F7FC',
    primary: {
      50: '#EFF6FF', 100: '#DBEAFE', 200: '#BFDBFE', 300: '#93C5FD',
      400: '#60A5FA', 500: '#3B82F6', 600: '#2563EB', 700: '#1D4ED8',
      800: '#1E40AF', 900: '#1E3A8A', 950: '#172554',
    },
    secondary: {
      50: '#F0F9FF', 100: '#E0F2FE', 200: '#BAE6FD', 300: '#7DD3FC',
      400: '#38BDF8', 500: '#0EA5E9', 600: '#0284C7', 700: '#0369A1',
      800: '#075985', 900: '#0C4A6E',
    },
  },
  {
    id: 'crimson',
    name: 'แดง–ขาว (Crimson)',
    swatch: '#DC2626',
    secondarySwatch: '#E11D48',
    primaryHex: '#DC2626',
    secondaryHex: '#E11D48',
    cream: '#FCF5F5',
    primary: {
      50: '#FEF2F2', 100: '#FEE2E2', 200: '#FECACA', 300: '#FCA5A5',
      400: '#F87171', 500: '#EF4444', 600: '#DC2626', 700: '#B91C1C',
      800: '#991B1B', 900: '#7F1D1D', 950: '#450A0A',
    },
    secondary: {
      50: '#FFF1F2', 100: '#FFE4E6', 200: '#FECDD3', 300: '#FDA4AF',
      400: '#FB7185', 500: '#F43F5E', 600: '#E11D48', 700: '#BE123C',
      800: '#9F1239', 900: '#881337',
    },
  },
  {
    id: 'purple',
    name: 'ม่วง–ขาว (Purple)',
    swatch: '#9333EA',
    secondarySwatch: '#7C3AED',
    primaryHex: '#9333EA',
    secondaryHex: '#7C3AED',
    cream: '#F8F5FC',
    primary: {
      50: '#FAF5FF', 100: '#F3E8FF', 200: '#E9D5FF', 300: '#D8B4FE',
      400: '#C084FC', 500: '#A855F7', 600: '#9333EA', 700: '#7E22CE',
      800: '#6B21A8', 900: '#581C87', 950: '#3B0764',
    },
    secondary: {
      50: '#F5F3FF', 100: '#EDE9FE', 200: '#DDD6FE', 300: '#C4B5FD',
      400: '#A78BFA', 500: '#8B5CF6', 600: '#7C3AED', 700: '#6D28D9',
      800: '#5B21B6', 900: '#4C1D95',
    },
  },
  {
    id: 'amber',
    name: 'เหลืองทอง–น้ำตาล (Amber)',
    swatch: '#D97706',
    secondarySwatch: '#EA580C',
    primaryHex: '#D97706',
    secondaryHex: '#EA580C',
    cream: '#FCF9F2',
    primary: {
      50: '#FFFBEB', 100: '#FEF3C7', 200: '#FDE68A', 300: '#FCD34D',
      400: '#FBBF24', 500: '#F59E0B', 600: '#D97706', 700: '#B45309',
      800: '#92400E', 900: '#78350F', 950: '#451A03',
    },
    secondary: {
      50: '#FFF7ED', 100: '#FFEDD5', 200: '#FED7AA', 300: '#FDBA74',
      400: '#FB923C', 500: '#F97316', 600: '#EA580C', 700: '#C2410C',
      800: '#9A3412', 900: '#7C2D12',
    },
  },
  {
    id: 'sky',
    name: 'ฟ้า–ขาว (Sky Blue)',
    swatch: '#0284C7',
    secondarySwatch: '#0891B2',
    primaryHex: '#0284C7',
    secondaryHex: '#0891B2',
    cream: '#F2F9FC',
    primary: {
      50: '#F0F9FF', 100: '#E0F2FE', 200: '#BAE6FD', 300: '#7DD3FC',
      400: '#38BDF8', 500: '#0EA5E9', 600: '#0284C7', 700: '#0369A1',
      800: '#075985', 900: '#0C4A6E', 950: '#082F49',
    },
    secondary: {
      50: '#ECFEFF', 100: '#CFFAFE', 200: '#A5F3FC', 300: '#67E8F9',
      400: '#22D3EE', 500: '#06B6D4', 600: '#0891B2', 700: '#0E7490',
      800: '#155E75', 900: '#164E63',
    },
  },
  {
    id: 'rose',
    name: 'ชมพู–ขาว (Rose)',
    swatch: '#E11D48',
    secondarySwatch: '#DB2777',
    primaryHex: '#E11D48',
    secondaryHex: '#DB2777',
    cream: '#FCF4F6',
    primary: {
      50: '#FFF1F2', 100: '#FFE4E6', 200: '#FECDD3', 300: '#FDA4AF',
      400: '#FB7185', 500: '#F43F5E', 600: '#E11D48', 700: '#BE123C',
      800: '#9F1239', 900: '#881337', 950: '#4C0519',
    },
    secondary: {
      50: '#FDF2F8', 100: '#FCE7F3', 200: '#FBCFE8', 300: '#F9A8D4',
      400: '#F472B6', 500: '#EC4899', 600: '#DB2777', 700: '#BE185D',
      800: '#9D174D', 900: '#831843',
    },
  },
  {
    id: 'indigo',
    name: 'คราม–ขาว (Indigo)',
    swatch: '#4F46E5',
    secondarySwatch: '#2563EB',
    primaryHex: '#4F46E5',
    secondaryHex: '#2563EB',
    cream: '#F4F5FC',
    primary: {
      50: '#EEF2FF', 100: '#E0E7FF', 200: '#C7D2FE', 300: '#A5B4FC',
      400: '#818CF8', 500: '#6366F1', 600: '#4F46E5', 700: '#4338CA',
      800: '#3730A3', 900: '#312E81', 950: '#1E1B4B',
    },
    secondary: {
      50: '#EFF6FF', 100: '#DBEAFE', 200: '#BFDBFE', 300: '#93C5FD',
      400: '#60A5FA', 500: '#3B82F6', 600: '#2563EB', 700: '#1D4ED8',
      800: '#1E40AF', 900: '#1E3A8A',
    },
  },
];

const PRIMARY_SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
const SECONDARY_SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900'];

function isValidHex(hex) {
  return typeof hex === 'string' && HEX_COLOR_RE.test(hex.trim());
}

function mixHex(baseHex, targetR, targetG, targetB, weight) {
  const clean = baseHex.trim();
  if (!isValidHex(clean)) return baseHex;
  const r = parseInt(clean.slice(1, 3), 16);
  const g = parseInt(clean.slice(3, 5), 16);
  const b = parseInt(clean.slice(5, 7), 16);
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v) => clamp(v).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r * (1 - weight) + targetR * weight)}${toHex(g * (1 - weight) + targetG * weight)}${toHex(b * (1 - weight) + targetB * weight)}`;
}

function generateCustomScale(baseHex) {
  const hex = baseHex.trim().toUpperCase();
  return {
    50: mixHex(hex, 255, 255, 255, 0.92),
    100: mixHex(hex, 255, 255, 255, 0.84),
    200: mixHex(hex, 255, 255, 255, 0.68),
    300: mixHex(hex, 255, 255, 255, 0.50),
    400: mixHex(hex, 255, 255, 255, 0.28),
    500: mixHex(hex, 255, 255, 255, 0.12),
    600: hex,
    700: mixHex(hex, 0, 0, 0, 0.18),
    800: mixHex(hex, 0, 0, 0, 0.34),
    900: mixHex(hex, 0, 0, 0, 0.48),
    950: mixHex(hex, 0, 0, 0, 0.68),
  };
}

function clearThemeOverrides(root) {
  PRIMARY_SHADES.forEach((s) => root.style.removeProperty(`--color-emerald-${s}`));
  SECONDARY_SHADES.forEach((s) => root.style.removeProperty(`--color-teal-${s}`));
  [
    '--emerald-primary',
    '--emerald-dark',
    '--emerald-deep',
    '--emerald-forest',
    '--emerald-light',
    '--emerald-accent',
    '--cream',
  ].forEach((prop) => root.style.removeProperty(prop));
}

function updateMetaThemeColor(hexColor) {
  if (typeof document === 'undefined') return;
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', hexColor);
}

/**
 * Applies school color theme CSS variables to :root in real time.
 */
export function applySchoolTheme(
  { preset = 'emerald', primaryColor = '#059669', secondaryColor = '#0D9488' } = {},
  { persist = true } = {}
) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const normalizedPreset = String(preset || 'emerald').toLowerCase().trim();

  // Remove any SSR style tag when client takes control so live preview works cleanly
  const ssrStyle = document.getElementById('school-theme-vars');
  if (ssrStyle && ssrStyle.parentNode) {
    ssrStyle.parentNode.removeChild(ssrStyle);
  }

  let palette = null;
  if (normalizedPreset === 'emerald' || normalizedPreset === '') {
    clearThemeOverrides(root);
    updateMetaThemeColor('#059669');
  } else if (normalizedPreset === 'custom') {
    const pHex = isValidHex(primaryColor) ? primaryColor.trim().toUpperCase() : '#059669';
    const sHex = isValidHex(secondaryColor) ? secondaryColor.trim().toUpperCase() : pHex;
    palette = {
      primary: generateCustomScale(pHex),
      secondary: generateCustomScale(sHex),
      cream: mixHex(pHex, 255, 255, 255, 0.95),
      primaryHex: pHex,
    };
  } else {
    palette = THEME_PRESETS.find((p) => p.id === normalizedPreset) || null;
    if (!palette) {
      clearThemeOverrides(root);
      updateMetaThemeColor('#059669');
    }
  }

  if (palette) {
    PRIMARY_SHADES.forEach((s) => {
      if (palette.primary[s]) root.style.setProperty(`--color-emerald-${s}`, palette.primary[s]);
    });
    SECONDARY_SHADES.forEach((s) => {
      if (palette.secondary[s]) root.style.setProperty(`--color-teal-${s}`, palette.secondary[s]);
    });
    root.style.setProperty('--emerald-primary', palette.primary[600]);
    root.style.setProperty('--emerald-dark', palette.primary[800]);
    root.style.setProperty('--emerald-deep', palette.primary[900]);
    root.style.setProperty('--emerald-forest', palette.primary[950]);
    root.style.setProperty('--emerald-light', palette.primary[50]);
    root.style.setProperty('--emerald-accent', palette.primary[500]);
    root.style.setProperty('--cream', palette.cream);
    updateMetaThemeColor(palette.primaryHex);
  }

  if (persist) {
    try {
      localStorage.setItem(
        THEME_STORAGE_KEY,
        JSON.stringify({
          preset: normalizedPreset || 'emerald',
          primaryColor: isValidHex(primaryColor) ? primaryColor.trim().toUpperCase() : '#059669',
          secondaryColor: isValidHex(secondaryColor) ? secondaryColor.trim().toUpperCase() : '#0D9488',
        })
      );
    } catch {
      // ignore storage errors
    }
  }
}

/**
 * Applies the last cached school theme before React renders to prevent theme flash.
 * Skips overriding if SSR already injected <style id="school-theme-vars">.
 */
export function applyCachedSchoolTheme() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('school-theme-vars')) return;
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.preset && parsed.preset !== 'emerald') {
      applySchoolTheme(parsed, { persist: false });
    }
  } catch {
    // ignore storage/parse errors
  }
}
