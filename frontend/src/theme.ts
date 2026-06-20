export const colors = {
  light: {
    surface: "#F9F9F0",
    onSurface: "#1A1C18",
    surfaceSecondary: "#FFFFFF",
    onSurfaceSecondary: "#2D2F2A",
    surfaceTertiary: "#E8E8E0",
    onSurfaceTertiary: "#4A4C46",
    brand: "#2E7D32",
    brandPrimary: "#2E7D32",
    onBrandPrimary: "#FFFFFF",
    brandSecondary: "#81C784",
    brandTertiary: "#E8F5E9",
    onBrandTertiary: "#1B5E20",
    success: "#388E3C",
    warning: "#F57C00",
    error: "#D32F2F",
    info: "#0288D1",
    border: "#E0E0D8",
    borderStrong: "#C2C2B8",
    divider: "#E8E8E0",
    muted: "#7A7C76",
  },
};

export const c = colors.light;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, "2xl": 32, "3xl": 48 };
export const radius = { sm: 6, md: 12, lg: 20, pill: 999 };

export const statusColors: Record<string, { bg: string; fg: string }> = {
  pendiente: { bg: "#FFF3E0", fg: "#E65100" },
  aceptado: { bg: "#E3F2FD", fg: "#0277BD" },
  preparando: { bg: "#FFFDE7", fg: "#9E7B00" },
  enviado: { bg: "#E1F5FE", fg: "#01579B" },
  entregado: { bg: "#E8F5E9", fg: "#1B5E20" },
  rechazado: { bg: "#FFEBEE", fg: "#B71C1C" },
  cancelado: { bg: "#F5F5F5", fg: "#616161" },
};

export const CATEGORY_ICONS: Record<string, string> = {
  Semillas: "seed-outline",
  Fertilizantes: "leaf",
  Agroquímicos: "flask-outline",
  Cosecha: "food-apple-outline",
  Maquinaria: "tractor",
};
