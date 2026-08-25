'use strict';

// En X11 la opción `forward` de setIgnoreMouseEvents no existe: la ventana
// atravesable no recibe ni un mousemove. Por eso el proceso principal sondea la
// posición del cursor y comprueba él mismo si está sobre alguna mascota.
function pointInRects(point, rects) {
  for (const rect of rects) {
    if (
      point.x >= rect.x &&
      point.x <= rect.x + rect.width &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.height
    ) {
      return true;
    }
  }
  return false;
}

module.exports = { pointInRects };
