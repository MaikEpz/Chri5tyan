const quoteOptions = (prices) => [
  { code: "NONE", name: "Sin fotografías", price: 0, active: true, defaultOption: true, displayOrder: 10 },
  { code: "UP_TO_5", name: "Hasta 5", price: prices[0], active: true, defaultOption: false, displayOrder: 20 },
  { code: "FROM_5_TO_10", name: "5 a 10", price: prices[1], active: true, defaultOption: false, displayOrder: 30 },
  { code: "MORE_THAN_10", name: "Más de 10", price: prices[2], active: true, defaultOption: false, displayOrder: 40 },
];

const quoteExtras = (prices) => [
  { code: "SMOKE_MACHINE", name: "Cámara de humo", price: prices[0], active: true, defaultOption: false, displayOrder: 10 },
  { code: "DRONE", name: "Drone", price: prices[1], active: true, defaultOption: false, displayOrder: 20 },
  { code: "TELEPROMPTER", name: "Teleprompter", price: prices[2], active: true, defaultOption: false, displayOrder: 30 },
];

export const DEMO_QUOTE_CONFIGURATION = {
  id: "test-quote-catalog", version: 1, revision: 0, status: "PUBLISHED", currency: "USD",
  cinema: { active: true, title: "Conversemos sobre tu proyecto.", description: "Las producciones cinematográficas requieren una propuesta diseñada a medida.", message: "Hola, quisiera conversar sobre un proyecto de producción cine.", whatsappPhone: "+593967014787" },
  productions: [
    { id: "REEL", name: "Reel", format: "Vertical", active: true, displayOrder: 10, basePrice: 80, minimumCameras: 1, maximumCameras: 4, minimumLights: 2, maximumLights: 6, baseHours: 2, hoursPerExtraVideo: 1, assistantFromLights: 3, makeupByDefault: false, professionalSoundByDefault: false, prices: { additionalCamera: 35, additionalLight: 15, additionalHour: 25, additionalVideo: 40, castingPerson: 30, makeup: 30, professionalSound: 45, productionAssistant: 15 }, photoPackages: quoteOptions([25, 45, 75]), extras: quoteExtras([30, 90, 40]) },
    { id: "SPOT", name: "Spot publicitario", format: "Horizontal", active: true, displayOrder: 20, basePrice: 250, minimumCameras: 2, maximumCameras: 4, minimumLights: 3, maximumLights: 6, baseHours: 3, hoursPerExtraVideo: 2, assistantFromLights: 3, makeupByDefault: true, professionalSoundByDefault: true, prices: { additionalCamera: 65, additionalLight: 25, additionalHour: 45, additionalVideo: 80, castingPerson: 45, makeup: 0, professionalSound: 0, productionAssistant: 15 }, photoPackages: quoteOptions([35, 65, 110]), extras: quoteExtras([45, 140, 60]) },
  ],
  publishedAt: "2026-01-01T00:00:00Z",
};
