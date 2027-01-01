import { cached } from "@/lib/cache";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { callStayflexi, stayflexiConfigured, StayflexiError } from "@/lib/stayflexi";
import { addDays, today } from "@/lib/time-engine";

/** The hotel sells 20 rooms. Stayflexi has shown 30 at times, so count on ours. */
export const HOTEL_ROOMS = 20;
const TTL_MS = 10 * 60_000;

export interface OccupancyDay {
  date: string;
  booked: number;
  free: number;
  pct: number;
}

export interface CommissionRow {
  channel: string;
  bookings: number;
  gross: number;
  commission: number;
  pct: number;
}

export type StayflexiResult<T> = { state: "off" } | { state: "error"; message: string } | { state: "ok"; data: T };

async function hotelId(): Promise<string> {
  if (env.STAYFLEXI_HOTEL_ID) return env.STAYFLEXI_HOTEL_ID;
  const { allowed_hotel_ids: ids = [] } = await callStayflexi<{ allowed_hotel_ids?: string[] }>("sf_whoami");
  const [only] = ids;
  if (!only || ids.length > 1) {
    throw new StayflexiError(ids.length === 0 ? "इस key से अभी कोई hotel नहीं जुड़ा है।" : "इस key से एक से ज़्यादा hotel जुड़े हैं। STAYFLEXI_HOTEL_ID डालें।");
  }
  return only;
}

async function read<T>(key: string, fn: () => Promise<T>): Promise<StayflexiResult<T>> {
  if (!stayflexiConfigured()) return { state: "off" };
  try {
    return { state: "ok", data: await cached(`stayflexi:${key}`, TTL_MS, fn) };
  } catch (e) {
    const status = e instanceof StayflexiError ? e.status : undefined;
    logger.warn("stayflexi_read_failed", { report: key, status, message: e instanceof Error ? e.message : String(e) });
    if (status === 401 || status === 403) return { state: "error", message: "Stayflexi ने key स्वीकार नहीं की। देखें कि key में AI assistants (MCP) चालू है और hotel जुड़ा है।" };
    return { state: "error", message: e instanceof StayflexiError ? e.message : "Stayflexi से अभी जवाब नहीं मिला।" };
  }
}

export function toOccupancy(rows: { stay_date: string; rooms_otb: number | null }[]): OccupancyDay[] {
  return rows.map((r) => {
    const booked = r.rooms_otb ?? 0;
    return { date: r.stay_date, booked, free: Math.max(0, HOTEL_ROOMS - booked), pct: Math.round((booked / HOTEL_ROOMS) * 100) };
  });
}

/** Booked rooms per night, from today for 30 nights. */
export function getOccupancy(): Promise<StayflexiResult<OccupancyDay[]>> {
  const start = today();
  return read(`occupancy:${start}`, async () => {
    const r = await callStayflexi<{ rows: { stay_date: string; rooms_otb: number | null }[] }>("sf_get_forward_occupancy", {
      hotel_id: await hotelId(),
      start_date: start,
      end_date: addDays(start, 29),
    });
    return toOccupancy(r.rows);
  });
}

/** OTA commission by channel, for guests who checked out in the last 30 days. */
export function getCommission(): Promise<StayflexiResult<CommissionRow[]>> {
  const end = today();
  return read(`commission:${end}`, async () => {
    const r = await callStayflexi<{ by_channel: { channel: string; bookings: number; gross: number; commission: number; commission_pct: number }[] }>(
      "sf_get_ota_commission",
      { hotel_id: await hotelId(), start_date: addDays(end, -29), end_date: end },
    );
    return r.by_channel
      .map((c) => ({ channel: c.channel, bookings: c.bookings, gross: c.gross, commission: c.commission, pct: c.commission_pct }))
      .sort((a, b) => b.commission - a.commission);
  });
}
