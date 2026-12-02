import functions from "../build/aisurferotd-functions/index.js";

export default {
  fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === "/api" || pathname.startsWith("/api/")) {
      return functions.fetch(request, env, ctx);
    }
    return env.ASSETS.fetch(request);
  },
};
