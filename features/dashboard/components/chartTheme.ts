// Tonos de la escala de Rappi, validados con la skill dataviz sobre la superficie neutral-10 (#F7F8F9):
// CVD ΔE 35,3 y visión normal ΔE 43,8. El naranja queda bajo 3:1 de contraste: la pestaña Días es su vista en tabla.
// El rojo es de estado: solo para caídas.
export const COLORS = {
  series1: "#1662E5", // blue-50
  series2: "#FE8F10", // orange-50
  critical: "#FF4242", // red-50
  grid: "#D6D9DF", // neutral-30
  axis: "#D6D9DF",
  textSecondary: "#464D59", // neutral-80
  surface: "#F7F8F9", // neutral-10: fondo de las tarjetas
} as const;

// Escala secuencial del mapa de calor: un solo tono (el azul de series1), de claro a oscuro.
export const HEAT_SCALE = ["#E6EEFC", "#BCD1F8", "#8DB0F2", "#5A8CEB", "#1662E5", "#0D3E91"] as const;
// Horas sin mediciones: textura rayada gris para no confundirlas con el tono más claro (valor bajo).
export const NO_DATA_FILL = "repeating-linear-gradient(135deg, #ECEFF3 0 3px, #D6D9DF 3px 5px)";

export const AXIS_TICK = { fill: COLORS.textSecondary, fontSize: 12 };
