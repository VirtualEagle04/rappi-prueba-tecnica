// Paleta categórica validada (CVD) de la skill dataviz, modo claro. El rojo es de estado: solo para caídas.
export const COLORS = {
  series1: "#257de0",
  series2: "#f47230",
  critical: "#dc3c3d",
  grid: "#e7e7e7",
  axis: "#c2c2c2",
  textSecondary: "#666666",
  surface: "#ffffff",
} as const;

export const AXIS_TICK = { fill: COLORS.textSecondary, fontSize: 12 };
