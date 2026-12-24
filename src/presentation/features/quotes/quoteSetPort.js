// El estudio 3D vive en infraestructura; el arranque de la app entrega aqui como cargarlo.
let loader = null;

export function setQuoteSetLoader(load) { loader = load; }

export function loadQuoteSet() { return loader ? loader() : null; }
