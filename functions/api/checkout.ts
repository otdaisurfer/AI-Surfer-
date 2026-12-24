// Legacy arbitrary-price subscription checkout. Use the approved public offers.
export const onRequestPost: PagesFunction = async () =>
  new Response(JSON.stringify({
    error: 'This legacy checkout is unavailable. Choose an approved offer.',
    pricingUrl: 'https://aisurfer.surf/pricing',
  }), {
    status: 410,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
