package handlers

import (
	"fmt"
	"math"
	"regexp"
	"strconv"
	"strings"
)

var hexColorRegex = regexp.MustCompile(`^#[0-9a-fA-F]{6}$`)

// ThemePalette holds Tailwind v4 emerald/teal CSS variable overrides and semantic colors.
type ThemePalette struct {
	Primary   map[string]string
	Secondary map[string]string
	Cream     string
	MetaColor string
}

var validThemePresets = map[string]bool{
	"emerald":    true,
	"royal-blue": true,
	"crimson":    true,
	"purple":     true,
	"amber":      true,
	"sky":        true,
	"rose":       true,
	"indigo":     true,
	"custom":     true,
}

var validSiteTemplates = map[string]bool{
	"modern-glass":     true,
	"classic-prestige": true,
	"science-minimal":  true,
	"storytelling":     true,
}

var themePresetPalettes = map[string]ThemePalette{
	"emerald": {
		Primary: map[string]string{
			"50": "#ECFDF5", "100": "#D1FAE5", "200": "#A7F3D0", "300": "#6EE7B7",
			"400": "#34D399", "500": "#10B981", "600": "#059669", "700": "#047857",
			"800": "#065F46", "900": "#064E3B", "950": "#022C22",
		},
		Secondary: map[string]string{
			"50": "#F0FDFA", "100": "#CCFBF1", "200": "#99F6E4", "300": "#5EEAD4",
			"400": "#2DD4BF", "500": "#14B8A6", "600": "#0D9488", "700": "#0F766E",
			"800": "#115E59", "900": "#134E4A",
		},
		Cream:     "#F4F8F5",
		MetaColor: "#059669",
	},
	"royal-blue": {
		Primary: map[string]string{
			"50": "#EFF6FF", "100": "#DBEAFE", "200": "#BFDBFE", "300": "#93C5FD",
			"400": "#60A5FA", "500": "#3B82F6", "600": "#2563EB", "700": "#1D4ED8",
			"800": "#1E40AF", "900": "#1E3A8A", "950": "#172554",
		},
		Secondary: map[string]string{
			"50": "#F0F9FF", "100": "#E0F2FE", "200": "#BAE6FD", "300": "#7DD3FC",
			"400": "#38BDF8", "500": "#0EA5E9", "600": "#0284C7", "700": "#0369A1",
			"800": "#075985", "900": "#0C4A6E",
		},
		Cream:     "#F4F7FC",
		MetaColor: "#2563EB",
	},
	"crimson": {
		Primary: map[string]string{
			"50": "#FEF2F2", "100": "#FEE2E2", "200": "#FECACA", "300": "#FCA5A5",
			"400": "#F87171", "500": "#EF4444", "600": "#DC2626", "700": "#B91C1C",
			"800": "#991B1B", "900": "#7F1D1D", "950": "#450A0A",
		},
		Secondary: map[string]string{
			"50": "#FFF1F2", "100": "#FFE4E6", "200": "#FECDD3", "300": "#FDA4AF",
			"400": "#FB7185", "500": "#F43F5E", "600": "#E11D48", "700": "#BE123C",
			"800": "#9F1239", "900": "#881337",
		},
		Cream:     "#FCF5F5",
		MetaColor: "#DC2626",
	},
	"purple": {
		Primary: map[string]string{
			"50": "#FAF5FF", "100": "#F3E8FF", "200": "#E9D5FF", "300": "#D8B4FE",
			"400": "#C084FC", "500": "#A855F7", "600": "#9333EA", "700": "#7E22CE",
			"800": "#6B21A8", "900": "#581C87", "950": "#3B0764",
		},
		Secondary: map[string]string{
			"50": "#F5F3FF", "100": "#EDE9FE", "200": "#DDD6FE", "300": "#C4B5FD",
			"400": "#A78BFA", "500": "#8B5CF6", "600": "#7C3AED", "700": "#6D28D9",
			"800": "#5B21B6", "900": "#4C1D95",
		},
		Cream:     "#F8F5FC",
		MetaColor: "#9333EA",
	},
	"amber": {
		Primary: map[string]string{
			"50": "#FFFBEB", "100": "#FEF3C7", "200": "#FDE68A", "300": "#FCD34D",
			"400": "#FBBF24", "500": "#F59E0B", "600": "#D97706", "700": "#B45309",
			"800": "#92400E", "900": "#78350F", "950": "#451A03",
		},
		Secondary: map[string]string{
			"50": "#FFF7ED", "100": "#FFEDD5", "200": "#FED7AA", "300": "#FDBA74",
			"400": "#FB923C", "500": "#F97316", "600": "#EA580C", "700": "#C2410C",
			"800": "#9A3412", "900": "#7C2D12",
		},
		Cream:     "#FCF9F2",
		MetaColor: "#D97706",
	},
	"sky": {
		Primary: map[string]string{
			"50": "#F0F9FF", "100": "#E0F2FE", "200": "#BAE6FD", "300": "#7DD3FC",
			"400": "#38BDF8", "500": "#0EA5E9", "600": "#0284C7", "700": "#0369A1",
			"800": "#075985", "900": "#0C4A6E", "950": "#082F49",
		},
		Secondary: map[string]string{
			"50": "#ECFEFF", "100": "#CFFAFE", "200": "#A5F3FC", "300": "#67E8F9",
			"400": "#22D3EE", "500": "#06B6D4", "600": "#0891B2", "700": "#0E7490",
			"800": "#155E75", "900": "#164E63",
		},
		Cream:     "#F2F9FC",
		MetaColor: "#0284C7",
	},
	"rose": {
		Primary: map[string]string{
			"50": "#FFF1F2", "100": "#FFE4E6", "200": "#FECDD3", "300": "#FDA4AF",
			"400": "#FB7185", "500": "#F43F5E", "600": "#E11D48", "700": "#BE123C",
			"800": "#9F1239", "900": "#881337", "950": "#4C0519",
		},
		Secondary: map[string]string{
			"50": "#FDF2F8", "100": "#FCE7F3", "200": "#FBCFE8", "300": "#F9A8D4",
			"400": "#F472B6", "500": "#EC4899", "600": "#DB2777", "700": "#BE185D",
			"800": "#9D174D", "900": "#831843",
		},
		Cream:     "#FCF4F6",
		MetaColor: "#E11D48",
	},
	"indigo": {
		Primary: map[string]string{
			"50": "#EEF2FF", "100": "#E0E7FF", "200": "#C7D2FE", "300": "#A5B4FC",
			"400": "#818CF8", "500": "#6366F1", "600": "#4F46E5", "700": "#4338CA",
			"800": "#3730A3", "900": "#312E81", "950": "#1E1B4B",
		},
		Secondary: map[string]string{
			"50": "#EFF6FF", "100": "#DBEAFE", "200": "#BFDBFE", "300": "#93C5FD",
			"400": "#60A5FA", "500": "#3B82F6", "600": "#2563EB", "700": "#1D4ED8",
			"800": "#1E40AF", "900": "#1E3A8A",
		},
		Cream:     "#F4F5FC",
		MetaColor: "#4F46E5",
	},
}

// IsValidThemePreset checks whether preset is a supported school theme preset name.
func IsValidThemePreset(preset string) bool {
	return validThemePresets[strings.ToLower(strings.TrimSpace(preset))]
}

// IsValidSiteTemplate checks whether tpl is a supported visual template identifier.
func IsValidSiteTemplate(tpl string) bool {
	return validSiteTemplates[strings.ToLower(strings.TrimSpace(tpl))]
}

// ResolveSiteTemplate normalizes tpl and falls back to "modern-glass" when empty or invalid.
func ResolveSiteTemplate(tpl string) string {
	normalized := strings.ToLower(strings.TrimSpace(tpl))
	if validSiteTemplates[normalized] {
		return normalized
	}
	return "modern-glass"
}

// IsValidHexColor validates a 6-digit hex color string like "#059669".
func IsValidHexColor(s string) bool {
	return hexColorRegex.MatchString(strings.TrimSpace(s))
}

func parseHexRGB(hex string) (r, g, b float64, ok bool) {
	hex = strings.TrimSpace(hex)
	if !IsValidHexColor(hex) {
		return 0, 0, 0, false
	}
	rv, err1 := strconv.ParseUint(hex[1:3], 16, 8)
	gv, err2 := strconv.ParseUint(hex[3:5], 16, 8)
	bv, err3 := strconv.ParseUint(hex[5:7], 16, 8)
	if err1 != nil || err2 != nil || err3 != nil {
		return 0, 0, 0, false
	}
	return float64(rv), float64(gv), float64(bv), true
}

func mixHex(baseHex string, targetR, targetG, targetB, weight float64) string {
	r, g, b, ok := parseHexRGB(baseHex)
	if !ok {
		return baseHex
	}
	clamp := func(v float64) int {
		iv := int(math.Round(v))
		if iv < 0 {
			return 0
		}
		if iv > 255 {
			return 255
		}
		return iv
	}
	nr := clamp(r*(1-weight) + targetR*weight)
	ng := clamp(g*(1-weight) + targetG*weight)
	nb := clamp(b*(1-weight) + targetB*weight)
	return fmt.Sprintf("#%02X%02X%02X", nr, ng, nb)
}

// generateCustomScale builds a deterministic 50..950 hex shade ramp from a base hex (anchored at 600).
func generateCustomScale(baseHex string) map[string]string {
	hex := strings.ToUpper(strings.TrimSpace(baseHex))
	if !IsValidHexColor(hex) {
		return themePresetPalettes["emerald"].Primary
	}
	return map[string]string{
		"50":  mixHex(hex, 255, 255, 255, 0.92),
		"100": mixHex(hex, 255, 255, 255, 0.84),
		"200": mixHex(hex, 255, 255, 255, 0.68),
		"300": mixHex(hex, 255, 255, 255, 0.50),
		"400": mixHex(hex, 255, 255, 255, 0.28),
		"500": mixHex(hex, 255, 255, 255, 0.12),
		"600": hex,
		"700": mixHex(hex, 0, 0, 0, 0.18),
		"800": mixHex(hex, 0, 0, 0, 0.34),
		"900": mixHex(hex, 0, 0, 0, 0.48),
		"950": mixHex(hex, 0, 0, 0, 0.68),
	}
}

func resolvePalette(preset, primaryHex, secondaryHex string) (ThemePalette, bool) {
	p := strings.ToLower(strings.TrimSpace(preset))
	if p == "" || p == "emerald" {
		return themePresetPalettes["emerald"], true
	}
	if p == "custom" {
		primary := strings.TrimSpace(primaryHex)
		if !IsValidHexColor(primary) {
			primary = DefaultThemePrimaryColor
		}
		secondary := strings.TrimSpace(secondaryHex)
		if !IsValidHexColor(secondary) {
			secondary = primary
		}
		return ThemePalette{
			Primary:   generateCustomScale(primary),
			Secondary: generateCustomScale(secondary),
			Cream:     mixHex(primary, 255, 255, 255, 0.95),
			MetaColor: strings.ToUpper(primary),
		}, false
	}
	if pal, ok := themePresetPalettes[p]; ok {
		return pal, false
	}
	return themePresetPalettes["emerald"], true
}

// ResolveThemeColor returns the primary hex color for <meta name="theme-color">.
func ResolveThemeColor(preset, primaryHex string) string {
	pal, isDefault := resolvePalette(preset, primaryHex, "")
	if isDefault {
		return themePresetPalettes["emerald"].MetaColor
	}
	return pal.MetaColor
}

// BuildThemeStyleCSS returns a minified :root CSS block overriding Tailwind emerald/teal vars.
// Returns empty string for the default "emerald" theme so zero extra bytes are injected.
func BuildThemeStyleCSS(preset, primaryHex, secondaryHex string) string {
	pal, isDefault := resolvePalette(preset, primaryHex, secondaryHex)
	if isDefault {
		return ""
	}

	var sb strings.Builder
	sb.WriteString(":root{")
	primaryShades := []string{"50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"}
	for _, shade := range primaryShades {
		if v, ok := pal.Primary[shade]; ok {
			sb.WriteString("--color-emerald-" + shade + ":" + v + ";")
		}
	}
	secondaryShades := []string{"50", "100", "200", "300", "400", "500", "600", "700", "800", "900"}
	for _, shade := range secondaryShades {
		if v, ok := pal.Secondary[shade]; ok {
			sb.WriteString("--color-teal-" + shade + ":" + v + ";")
		}
	}
	sb.WriteString("--emerald-primary:" + pal.Primary["600"] + ";")
	sb.WriteString("--emerald-dark:" + pal.Primary["800"] + ";")
	sb.WriteString("--emerald-deep:" + pal.Primary["900"] + ";")
	sb.WriteString("--emerald-forest:" + pal.Primary["950"] + ";")
	sb.WriteString("--emerald-light:" + pal.Primary["50"] + ";")
	sb.WriteString("--emerald-accent:" + pal.Primary["500"] + ";")
	sb.WriteString("--cream:" + pal.Cream + ";")
	sb.WriteString("}")
	return sb.String()
}
