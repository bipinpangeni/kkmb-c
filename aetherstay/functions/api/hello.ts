export const onRequest = async (context) => {
  return new Response(JSON.stringify({ message: "Hello from Cloudflare Functions!" }), {
    headers: { "Content-Type": "application/json" },
  });
};
