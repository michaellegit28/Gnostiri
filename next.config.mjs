/** @type {import('next').NextConfig} */

// Profile pictures live in this project's own Supabase Storage. Naming the
// origin here is what lets next/image optimise them (and is what removed the
// last no-img-element lint warning): a foreign storage host is not accepted,
// so a URL from anywhere else cannot be rendered through the optimiser.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const storageHost = supabaseUrl ? new URL(supabaseUrl).hostname : undefined;

const nextConfig = {
  ...(storageHost
    ? {
        images: {
          remotePatterns: [
            { protocol: "https", hostname: storageHost, pathname: "/storage/v1/object/public/**" },
          ],
        },
      }
    : {}),
  async redirects() {
    return [
      { source: "/curriculum", destination: "/highschool/study", permanent: true },
      { source: "/curriculum/:slug", destination: "/highschool/study/:slug", permanent: true },
      { source: "/extras", destination: "/discovery", permanent: true },
      { source: "/extras/:path*", destination: "/discovery/:path*", permanent: true },
      // Battle Plan was renamed to "Study plan" — one plan page, one door.
      // The legacy /battle-plan URL 308s to the canonical /study-plan so old
      // links and bookmarks get a real HTTP redirect, including direct hits
      // and non-JS clients (a route-level redirect, not an in-page redirect()).
      { source: "/battle-plan", destination: "/study-plan", permanent: true },
      // One door per destination: the middle High School hub collapsed into the
      // Examination Centre.
      { source: "/highschool", destination: "/highschool/exams", permanent: true },
    ];
  },
};

export default nextConfig;
