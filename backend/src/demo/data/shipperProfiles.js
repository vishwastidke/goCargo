import { calcCbm } from '../../utils/constants.js';

const box = (l, w, h, kg, note) => ({ l, w, h, kg, note, cbm: calcCbm(l, w, h) });
const who = (name, company, host) => ({
  name,
  company,
  email: `${name.split(' ')[0].toLowerCase()}@${host}.example.com`,
});

export const SHIPPER_PROFILES = {
  shipper1: {
    category: 'Textiles and garments',
    cargo: [
      box(2.4, 1.2, 1.5, 1400, 'Cartons on pallets. Keep dry.'),
      box(3.0, 1.5, 1.6, 2100, 'Hanging garment cartons. Do not stack.'),
      box(1.8, 1.2, 1.5, 900, 'Knitwear cartons.'),
    ],
    consignees: [
      who('Ahmed Al Noor', 'Al Noor Fashion Trading LLC', 'alnoor-fashion'),
      who('Elsa Lindqvist', 'Nordic Apparel Imports AB', 'nordic-apparel'),
    ],
  },
  shipper2: {
    category: 'Auto parts',
    cargo: [
      box(2.0, 1.2, 1.5, 2400, 'Boxed brake components. Keep dry.'),
      box(3.0, 1.2, 1.5, 3200, 'Palletised engine parts.'),
      box(2.4, 1.2, 2.0, 3600, 'Crated axle assemblies.'),
    ],
    consignees: [
      who('Jonas Keller', 'Rhein Auto Teile GmbH', 'rhein-auto'),
      who('Hassan Qureshi', 'Gulf Motor Spares LLC', 'gulf-motor'),
    ],
  },
  shipper3: {
    category: 'Handicrafts',
    cargo: [
      box(2.0, 1.5, 1.5, 700, 'Fragile. Wooden crates with padding.'),
      box(2.4, 1.8, 1.5, 1100, 'Brass and wood decor. Handle with care.'),
      box(1.5, 1.2, 1.2, 450, 'Textile wall hangings.'),
    ],
    consignees: [
      who('Olivia Grant', 'Maple Home Decor Inc', 'maple-decor'),
      who('Lucia Moreno', 'Casa Artesana SL', 'casa-artesana'),
    ],
  },
  shipper4: {
    category: 'Leather goods',
    cargo: [
      box(1.8, 1.2, 1.5, 1000, 'Boxed footwear. Keep dry.'),
      box(2.4, 1.2, 1.5, 1500, 'Bags and belts in cartons.'),
      box(3.0, 1.5, 1.5, 2200, 'Finished jackets, cartons on pallets.'),
    ],
    consignees: [
      who('Marco Rinaldi', 'Bellagio Pelle Srl', 'bellagio-pelle'),
      who('Daniel Cho', 'Hudson Leather Co', 'hudson-leather'),
    ],
  },
  shipper5: {
    category: 'Food and agri (non-perishable)',
    cargo: [
      box(2.0, 1.2, 1.5, 2200, 'Bagged whole spices. Keep dry and away from strong odours.'),
      box(2.4, 1.2, 1.5, 2800, 'Packed spices on pallets.'),
      box(3.0, 1.2, 1.5, 3400, 'Dried ginger and turmeric, bagged.'),
    ],
    consignees: [
      who('Fatima Al Zaabi', 'Spice Route Wholesale LLC', 'spice-route'),
      who('James Whitfield', 'Orient Pantry Ltd', 'orient-pantry'),
    ],
  },
};
