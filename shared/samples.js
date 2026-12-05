/**
 * One-click sample client requests: 5 MODEL C samples + 1 Risky Scope (Red Flags) sample.
 */

/** @type {ReadonlyArray<{ id: string, label: string, description: string, text: string }>} */
export const SAMPLE_REQUESTS = Object.freeze([
  {
    id: 'vague-website',
    label: '1. Vague website',
    description: 'Classic underspecified website request',
    text: 'Build a modern website quickly.',
  },
  {
    id: 'bakery-clear',
    label: '2. Bakery (clear)',
    description: 'Clear 5-page website with form, content, deadline & budget',
    text: 'We need a 5-page website for our bakery in Thane: Home, Menu, About, Gallery, Contact. Contact form must email orders@bakery.in. We will send photos and text. Launch before 20 January. Budget ₹25,000.',
  },
  {
    id: 'mobile-app-vague',
    label: '3. Mobile app',
    description: 'Vague app request with brand reference & ASAP',
    text: 'simple app like Swiggy for our society, ASAP',
  },
  {
    id: 'logo-request',
    label: '4. Logo request',
    description: 'Short branding request with subjective adjectives',
    text: 'need a logo, something premium, few options',
  },
  {
    id: 'hinglish-website',
    label: '5. Hinglish',
    description: 'Hindi + English WhatsApp-style request',
    text: 'bhai ek website chahiye jaldi, modern dikhni chahiye, 3-4 pages, content hum denge',
  },
  {
    id: 'risky-red-flags',
    label: '6. Risky scope',
    description: 'Scope creep & payment red flags demo',
    text: 'We need a full app like Amazon for our store by Friday. Keep it simple and modern, unlimited revisions included, and we will pay after launch.',
  },
]);
