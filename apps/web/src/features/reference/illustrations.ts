// Small example maps for the Reference page: one sketch per notation element and per climatic
// pattern / gameplay, in maps-as-code. Coordinates are [visibility, evolution].
// `highlight` names the elements the sketch is about.

export interface Illustration {
  source: string;
  highlight?: string[];
}

export const NOTATION_SKETCHES: Record<string, Illustration> = {
  Anchor: {
    source: `anchor User [0.9, 0.5]
component Service [0.45, 0.5]
User->Service`,
    highlight: ['User'],
  },
  Component: {
    source: `anchor User [0.9, 0.3]
component Tea [0.45, 0.75]
User->Tea`,
    highlight: ['Tea'],
  },
  Dependency: {
    source: `component Cup [0.8, 0.35]
component Tea [0.3, 0.7]
Cup->Tea`,
  },
  Flow: {
    source: `component Shop [0.8, 0.3]
component Payments [0.3, 0.75]
Shop+>Payments`,
  },
  Evolve: {
    source: `component Kettle [0.5, 0.3]
evolve Kettle 0.8`,
    highlight: ['Kettle'],
  },
  Inertia: {
    source: `component Kettle [0.5, 0.35]
inertia Kettle
evolve Kettle 0.8`,
    highlight: ['Kettle'],
  },
  Sourcing: {
    source: `component Build it [0.72, 0.28]
component Buy it [0.5, 0.56]
component Outsource it [0.28, 0.82]
build Build it
buy Buy it
outsource Outsource it`,
    highlight: ['Build it', 'Buy it', 'Outsource it'],
  },
  Pipeline: {
    source: `component Kettle [0.5, 0.5]
pipeline Kettle [0.25, 0.8]`,
  },
  Market: {
    source: `anchor User [0.9, 0.5]
market Tea Market [0.45, 0.6]
User->Tea Market`,
    highlight: ['Tea Market'],
  },
  Ecosystem: {
    source: `anchor User [0.9, 0.5]
ecosystem Partner Ecosystem [0.4, 0.55]
User->Partner Ecosystem`,
    highlight: ['Partner Ecosystem'],
  },
  Submap: {
    source: `anchor User [0.9, 0.5]
submap Supply Chain [0.4, 0.6]
User->Supply Chain`,
    highlight: ['Supply Chain'],
  },
  'Note / annotation': {
    source: `component Kettle [0.6, 0.35]
annotation 1 [0.35, 0.62] Why this matters`,
  },
};

/** One component placed in each evolution stage. */
export const STAGE_SKETCH = `anchor Business [0.95, 0.55]
component Quantum Pilot [0.6, 0.1]
component Custom CRM [0.7, 0.36]
component Office Suite [0.5, 0.62]
component Electricity [0.2, 0.9]
Business->Custom CRM
Business->Office Suite
Business->Quantum Pilot
Custom CRM->Electricity
Office Suite->Electricity`;

/** A complete small map for "Anatomy of a map". */
export const ANATOMY_SKETCH = `anchor Customer [0.95, 0.18]
component Cup of Tea [0.79, 0.61]
component Tea [0.63, 0.81]
component Hot Water [0.52, 0.8]
component Kettle [0.43, 0.35]
component Power [0.1, 0.7]
Customer->Cup of Tea
Cup of Tea->Tea
Cup of Tea->Hot Water
Hot Water->Kettle
Kettle->Power
evolve Kettle 0.62
inertia Kettle`;

export const CLIMATE_SKETCHES: Record<string, Illustration> = {
  // Everything evolves
  'cp-001': {
    source: `anchor User [0.95, 0.5]
component Service [0.65, 0.45]
component Compute [0.3, 0.2]
User->Service
Service->Compute
evolve Compute 0.85`,
    highlight: ['Compute'],
  },
  // Competition drives commoditisation
  'cp-002': {
    source: `component Product A [0.65, 0.5]
component Product B [0.35, 0.55]
evolve Product A 0.85
evolve Product B 0.88`,
    highlight: ['Product A', 'Product B'],
  },
  // Past success creates inertia
  'cp-003': {
    source: `anchor Business [0.92, 0.5]
component Legacy [0.45, 0.55]
Business->Legacy
inertia Legacy
evolve Legacy 0.88`,
    highlight: ['Legacy'],
  },
  // Efficiency enables innovation
  'cp-004': {
    source: `component New Service [0.75, 0.12]
component Utility [0.25, 0.86]
New Service->Utility`,
    highlight: ['New Service'],
  },
  // Higher-order systems emerge from commoditised components
  'cp-005': {
    source: `component Platform [0.75, 0.28]
component Storage [0.4, 0.7]
component Compute [0.15, 0.9]
Platform->Storage
Platform->Compute`,
    highlight: ['Platform'],
  },
  // No single actor controls evolution
  'cp-006': {
    source: `component Vendor A [0.82, 0.2]
component Vendor B [0.82, 0.86]
component Standard [0.35, 0.55]
Vendor A->Standard
Vendor B->Standard
evolve Standard 0.85`,
    highlight: ['Standard'],
  },
  // Ecosystems can be engineered
  'cp-007': {
    source: `component App 1 [0.85, 0.15]
component App 2 [0.68, 0.45]
component App 3 [0.85, 0.86]
ecosystem Platform [0.3, 0.75]
App 1->Platform
App 2->Platform
App 3->Platform`,
    highlight: ['Platform'],
  },
  // Speed of evolution varies by context
  'cp-008': {
    source: `component Fast [0.75, 0.2]
component Slow [0.35, 0.2]
evolve Fast 0.85
evolve Slow 0.42`,
    highlight: ['Fast', 'Slow'],
  },
  // Capital flows toward opportunity
  'cp-009': {
    source: `component Mature [0.5, 0.88]
market New Market [0.5, 0.18]
Mature+>New Market`,
    highlight: ['New Market'],
  },
  // Components shape practice and culture
  'cp-010': {
    source: `component Practice [0.75, 0.35]
component Tool [0.3, 0.7]
Practice->Tool`,
    highlight: ['Practice'],
  },
  // Co-evolution of practice with technology
  'cp-011': {
    source: `component Practice [0.75, 0.25]
component Infrastructure [0.3, 0.45]
Practice->Infrastructure
evolve Practice 0.6
evolve Infrastructure 0.88`,
    highlight: ['Practice', 'Infrastructure'],
  },
  // Commoditisation reduces transaction costs
  'cp-012': {
    source: `component User A [0.8, 0.2]
component User B [0.65, 0.5]
component User C [0.8, 0.86]
component Utility [0.25, 0.9]
User A->Utility
User B->Utility
User C->Utility`,
    highlight: ['Utility'],
  },
};

export const GAMEPLAY_SKETCHES: Record<string, Illustration> = {
  // Open approach
  'gp-001': {
    source: `anchor User [0.92, 0.5]
component Our Product [0.45, 0.45]
User->Our Product
evolve Our Product 0.85`,
    highlight: ['Our Product'],
  },
  // Exploit advantage before commoditisation
  'gp-002': {
    source: `anchor User [0.92, 0.4]
component Advantage [0.5, 0.35]
User->Advantage
evolve Advantage 0.8`,
    highlight: ['Advantage'],
  },
  // Emphasise user-visible differentiation
  'gp-003': {
    source: `anchor User [0.95, 0.4]
component Visible Feature [0.75, 0.3]
component Infrastructure [0.2, 0.85]
User->Visible Feature
Visible Feature->Infrastructure`,
    highlight: ['Visible Feature'],
  },
  // Education and awareness
  'gp-004': {
    source: `anchor User [0.92, 0.45]
component New Idea [0.6, 0.12]
User->New Idea
evolve New Idea 0.4`,
    highlight: ['New Idea'],
  },
  // Exploit network effects
  'gp-005': {
    source: `anchor Users [0.92, 0.5]
component Platform [0.6, 0.6]
component Data [0.3, 0.45]
Users->Platform
Platform->Data
Data+>Platform`,
    highlight: ['Platform'],
  },
  // Raising barriers to entry
  'gp-006': {
    source: `component Entrant [0.82, 0.2]
component Our Service [0.68, 0.86]
component Barrier [0.4, 0.4]
Entrant->Barrier
Our Service->Barrier`,
    highlight: ['Barrier'],
  },
  // Create a platform
  'gp-007': {
    source: `component Product 1 [0.85, 0.12]
component Product 2 [0.68, 0.45]
component Product 3 [0.85, 0.86]
component Platform [0.3, 0.72]
Product 1->Platform
Product 2->Platform
Product 3->Platform`,
    highlight: ['Platform'],
  },
  // Category creation
  'gp-008': {
    source: `anchor User [0.92, 0.3]
component New Category [0.6, 0.1]
User->New Category
evolve New Category 0.35`,
    highlight: ['New Category'],
  },
  // Talent acquisition
  'gp-009': {
    source: `component Novel Practice [0.75, 0.15]
component Talent [0.35, 0.3]
Novel Practice->Talent`,
    highlight: ['Talent'],
  },
  // Constraint removal
  'gp-010': {
    source: `anchor User [0.92, 0.45]
component Service [0.7, 0.4]
component Bottleneck [0.35, 0.35]
User->Service
Service->Bottleneck
evolve Bottleneck 0.85`,
    highlight: ['Bottleneck'],
  },
  // Involve the user in value creation
  'gp-011': {
    source: `anchor User [0.92, 0.45]
component Content [0.5, 0.45]
User+>Content`,
    highlight: ['User', 'Content'],
  },
  // Cultivate an ecosystem
  'gp-012': {
    source: `component Partner 1 [0.85, 0.12]
component Partner 2 [0.68, 0.45]
component Partner 3 [0.85, 0.86]
ecosystem Our API [0.3, 0.72]
Partner 1->Our API
Partner 2->Our API
Partner 3->Our API`,
    highlight: ['Partner 1', 'Partner 2', 'Partner 3'],
  },
  // Exploit weak signals early
  'gp-013': {
    source: `component Emerging [0.55, 0.08]
evolve Emerging 0.3`,
    highlight: ['Emerging'],
  },
  // Sweat the asset
  'gp-014': {
    source: `anchor Business [0.92, 0.5]
component Old Asset [0.4, 0.55]
Business->Old Asset
inertia Old Asset`,
    highlight: ['Old Asset'],
  },
};
