/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      { source: "/curriculum", destination: "/highschool/study", permanent: true },
      { source: "/curriculum/:slug", destination: "/highschool/study/:slug", permanent: true },
      { source: "/extras", destination: "/discovery", permanent: true },
      { source: "/extras/:path*", destination: "/discovery/:path*", permanent: true },
      // The manual study-plan builder folded into the canonical Study plan
      // surface — one plan page, not two. A route-level redirect (not an
      // in-page redirect()) so old links and bookmarks get a real HTTP
      // redirect, including direct hits and non-JS clients.
      { source: "/study-plan", destination: "/battle-plan", permanent: true },
      // One door per destination: the middle High School hub collapsed into the
      // Examination Centre.
      { source: "/highschool", destination: "/highschool/exams", permanent: true },
    ];
  },
};

export default nextConfig;
