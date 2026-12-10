"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Plane, Search } from "lucide-react";
import { FlightPartyFields, HotelPartyFields } from "@/components/booking/PartyFields";
import {
  defaultFlightParty,
  defaultHotelRooms,
  encodeHotelParty,
  flightRatesBody,
  flightSearchParams,
  type FlightParty,
  type HotelRoomDraft,
} from "@/lib/booking/party";

type Tab = "hotels" | "flights";

const TABS: { id: Tab; label: string; icon: typeof Building2 }[] = [
  { id: "hotels", label: "Hôtels", icon: Building2 },
  { id: "flights", label: "Vols", icon: Plane },
];

function isoDate(offsetDays: number): string {
  return new Date(Date.now() + 86400000 * offsetDays).toISOString().slice(0, 10);
}

export default function BookingWidget() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("hotels");

  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [checkin, setCheckin] = useState(isoDate(30));
  const [checkout, setCheckout] = useState(isoDate(33));
  const [hotelRooms, setHotelRooms] = useState<HotelRoomDraft[]>(defaultHotelRooms);
  const [flightParty, setFlightParty] = useState<FlightParty>(defaultFlightParty);

  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [tripType, setTripType] = useState<"round" | "oneway">("round");

  function search(e: React.FormEvent) {
    e.preventDefault();

    if (tab === "hotels") {
      const p = new URLSearchParams({ limit: "12" });
      if (city.trim()) p.set("cityName", city.trim());
      if (country.trim()) p.set("countryCode", country.trim());
      if (checkin) p.set("checkin", checkin);
      if (checkout) p.set("checkout", checkout);
      p.set("occupancy", encodeHotelParty(hotelRooms));
      p.set("adults", String(hotelRooms[0]?.adults ?? 2));
      router.push(`/booking/hotels?${p}`);
      return;
    }

    const party: FlightParty = { ...flightParty, departure: checkin };
    const rates = flightRatesBody(party);
    if (!rates.ok) return;
    const p = new URLSearchParams({
      origin: origin.trim().toUpperCase(),
      destination: destination.trim().toUpperCase(),
      checkin,
      ...flightSearchParams(party),
    });
    if (tripType === "round") p.set("returnDate", checkout);
    router.push(`/booking/flights/search?${p}`);
  }

  return (
    <div className="bk-widget">
      <form onSubmit={search} className="bk-widget-panel">
        {/* Tabs */}
        <div className="flex flex-wrap gap-1 px-2 pt-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              data-active={tab === t.id}
              className="bk-widget-tab inline-flex items-center gap-1.5"
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid gap-1 p-2 md:grid-cols-12">
          {tab === "hotels" ? (
            <>
              <label className="bk-field md:col-span-8">
                <span className="bk-field-label">Destination</span>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ville ou nom d’hôtel"
                  className="bk-field-input"
                />
              </label>
              <label className="bk-field md:col-span-4">
                <span className="bk-field-label">Pays</span>
                <input
                  value={country}
                  onChange={(e) => setCountry(e.target.value.toUpperCase())}
                  placeholder="DZ"
                  maxLength={2}
                  className="bk-field-input font-mono"
                />
              </label>
              <label className="bk-field md:col-span-6">
                <span className="bk-field-label">Arrivée</span>
                <input
                  type="date"
                  value={checkin}
                  onChange={(e) => setCheckin(e.target.value)}
                  className="bk-hero-input"
                />
              </label>
              <label className="bk-field md:col-span-6">
                <span className="bk-field-label">Départ</span>
                <input
                  type="date"
                  value={checkout}
                  onChange={(e) => setCheckout(e.target.value)}
                  className="bk-hero-input"
                />
              </label>
              <div className="md:col-span-12">
                <HotelPartyFields tone="dark" rooms={hotelRooms} onChange={setHotelRooms} />
              </div>
            </>
          ) : (
            <>
              <label className="bk-field md:col-span-3">
                <span className="bk-field-label">De</span>
                <input
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value.toUpperCase())}
                  placeholder="ALG"
                  maxLength={3}
                  className="bk-field-input font-mono"
                />
              </label>
              <label className="bk-field md:col-span-3">
                <span className="bk-field-label">Vers</span>
                <input
                  value={destination}
                  onChange={(e) => setDestination(e.target.value.toUpperCase())}
                  placeholder="IST"
                  maxLength={3}
                  className="bk-field-input font-mono"
                />
              </label>
              <div className="bk-field md:col-span-6">
                <span className="bk-field-label">Trajet</span>
                <div className="flex h-11 items-center gap-4">
                  {(["round", "oneway"] as const).map((t) => (
                    <label key={t} className="flex items-center gap-1.5 text-[13px] text-white/80">
                      <input
                        type="radio"
                        name="trip"
                        checked={tripType === t}
                        onChange={() => setTripType(t)}
                        className="accent-white"
                      />
                      {t === "round" ? "Aller-retour" : "Aller simple"}
                    </label>
                  ))}
                </div>
              </div>
              <label className="bk-field md:col-span-6">
                <span className="bk-field-label">Départ</span>
                <input
                  type="date"
                  value={checkin}
                  onChange={(e) => setCheckin(e.target.value)}
                  className="bk-hero-input"
                />
              </label>
              {tripType === "round" ? (
                <label className="bk-field md:col-span-6">
                  <span className="bk-field-label">Retour</span>
                  <input
                    type="date"
                    value={checkout}
                    onChange={(e) => setCheckout(e.target.value)}
                    className="bk-hero-input"
                  />
                </label>
              ) : null}
              <div className="md:col-span-12">
                <FlightPartyFields
                  tone="dark"
                  party={{ ...flightParty, departure: checkin }}
                  onChange={setFlightParty}
                />
              </div>
            </>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 md:col-span-12">
            <p className="text-[12px] text-white/40">
              Disponibilité et tarifs en direct.
            </p>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[14px] font-semibold text-ink-950 transition hover:bg-white/90 hover:scale-[1.02] active:scale-[0.98]"
            >
              <Search className="h-4 w-4" />
              Rechercher
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
