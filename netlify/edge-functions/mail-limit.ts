// The two forms that send e-mail (api/angra, api/vantelista) can send to any address, from the shop's
// domain: a few tries per visitor every three minutes is plenty for a person, too few for a spammer.
// Netlify does the limiting (a 429 once it's crossed); this function only lets the request through.
// Netlify reads it at deploy; astro dev doesn't run it.
export default (_request: Request, context: { next: () => Promise<Response> }) => context.next();

export const config = {
  path: ["/api/angra/", "/api/vantelista/"],
  rateLimit: {
    windowLimit: 5,
    windowSize: 180,
    aggregateBy: ["ip", "domain"],
  },
};
