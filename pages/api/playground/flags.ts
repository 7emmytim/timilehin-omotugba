import type { NextApiRequest, NextApiResponse } from "next";
import type { Country } from "@/layout/plain/playground/questions";

let cache: { countries: Country[]; expires: number } | undefined;

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).end();
  }

  try {
    if (!cache || cache.expires <= Date.now()) {
      const response = await fetch("https://flagcdn.com/en/codes.json", {
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) throw new Error("Country list unavailable");
      const data: unknown = await response.json();
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("Invalid country list");
      }
      const countries = Object.entries(data).flatMap(([code, name]) =>
        /^[a-z]{2}$/.test(code) && !["eu", "un"].includes(code) && typeof name === "string" && name.trim()
          ? [{ code, name: name.trim() }]
          : [],
      );
      if (countries.length < 5) throw new Error("Incomplete country list");
      cache = { countries, expires: Date.now() + 86_400_000 };
    }

    res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    return res.status(200).json(cache.countries);
  } catch {
    res.setHeader("Cache-Control", "no-store");
    return res.status(503).json({ error: "Country list unavailable" });
  }
}
