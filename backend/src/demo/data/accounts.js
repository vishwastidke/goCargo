export const DEMO_DOMAIN = 'demo.example.com';

export const DEMO_LSPS = [
  {
    key: 'sahyadri',
    name: 'Rohan Kulkarni',
    companyName: 'Sahyadri Rail Logistics',
    address: 'Navi Mumbai, Maharashtra',
    contact: '+91 22 5550 0101',
    approval: 'APPROVED',
  },
  {
    key: 'rajputana',
    name: 'Vikram Chauhan',
    companyName: 'Rajputana Freight Link',
    address: 'Delhi',
    contact: '+91 11 5550 0102',
    approval: 'APPROVED',
  },
  {
    key: 'kathiawar',
    name: 'Hiren Patel',
    companyName: 'Kathiawar Consol Services',
    address: 'Ahmedabad, Gujarat',
    contact: '+91 79 5550 0103',
    approval: 'APPROVED',
  },
  {
    key: 'deccan',
    name: 'Suresh Reddy',
    companyName: 'Deccan Cargo Connect',
    address: 'Bengaluru, Karnataka',
    contact: '+91 80 5550 0104',
    approval: 'APPROVED',
  },
  {
    key: 'nilgiri',
    name: 'Anitha Raj',
    companyName: 'Nilgiri Multimodal',
    address: 'Coimbatore, Tamil Nadu',
    contact: '+91 422 555 0105',
    approval: 'PENDING',
  },
].map((p) => ({ ...p, email: `${p.key}@${DEMO_DOMAIN}` }));

export const DEMO_SHIPPERS = [
  {
    key: 'shipper1',
    name: 'Karthik Subramanian',
    companyName: 'Tiruppur Knitwear Exports',
    address: 'Tiruppur, Tamil Nadu',
    contact: '+91 421 555 0201',
  },
  {
    key: 'shipper2',
    name: 'Neha Deshmukh',
    companyName: 'Chakan Auto Components',
    address: 'Chakan, Pune',
    contact: '+91 20 5550 0202',
  },
  {
    key: 'shipper3',
    name: 'Mahesh Sharma',
    companyName: 'Jaipur Handicraft House',
    address: 'Jaipur, Rajasthan',
    contact: '+91 141 555 0203',
  },
  {
    key: 'shipper4',
    name: 'Imran Siddiqui',
    companyName: 'Kanpur Leather Works',
    address: 'Kanpur, Uttar Pradesh',
    contact: '+91 512 555 0204',
  },
  {
    key: 'shipper5',
    name: 'Joseph Mathew',
    companyName: 'Malabar Spice Traders',
    address: 'Kochi, Kerala',
    contact: '+91 484 555 0205',
  },
].map((p) => ({ ...p, email: `${p.key}@${DEMO_DOMAIN}` }));

export const MARKET_SHIPPER = {
  key: 'market',
  name: 'Demo Market',
  companyName: 'Demo Market Shipper',
  address: 'n/a',
  contact: '+91 00000 00000',
  email: `market@${DEMO_DOMAIN}`,
};

export const DEMO_ADMIN = { key: 'admin', name: 'Demo Admin', email: `admin@${DEMO_DOMAIN}` };
