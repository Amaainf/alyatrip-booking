"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Plane,
  Search,
  Sparkles,
  Utensils,
  Wifi,
} from "lucide-react";

type Tab = "hotels" | "flights" | "experiences" | "esim";

const TABS: { id: Tab; label: string; icon: typeof Building2 }[] = [
  { id: "hotels", label: "Hotels", icon: Building2 },
  { id: "flights", label: "Flights", icon: Plane },
  { id: "experiences", label: "Experiences", icon: Utensils },
  { id: "esim", label: "eSIM", icon: Wifi },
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
  const [guests, setGuests] = useState("2");
  const [rooms, setRooms] = useState("1");

  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [tripType, setTripType] = useState<"round" | "oneway">("round");

  const [where, setWhere] = useState("");
  const [esimDestination, setEsimDestination] = useState("");

  function search(e: React.FormEvent) {
    e.preventDefault();

    if (tab === "hotels") {
      const p = new URLSearchParams({ limit: "12" });
      if (city.trim()) p.set("cityName", city.trim());
      if (country.trim()) p.set("countryCode", country.trim());
      if (checkin) p.set("checkin", checkin);
      if (checkout) p.set("checkout", checkout);
      p.set("adults", guests);
      p.set("rooms", rooms);
      router.push(`/booking/hotels?${p}`);
      return;
    }

    if (tab === "flights") {
      const p = new URLSearchParams({
        origin: origin.trim().toUpperCase(),
        destination: destination.trim().toUpperCase(),
        checkin,
        adults: guests,
      });
      if (tripType === "round") p.set("returnDate", checkout);
      router.push(`/booking/flights?${p}`);
      return;
    }

    if (tab === "experiences") {
      const p = new URLSearchParams();
      if (where.trim()) p.set("textSearch", where.trim());
      if (checkin) p.set("from", checkin);
      p.set("participants", guests);
      router.push(`/booking/experiences?${p}`);
      return;
    }

    const p = new URLSearchParams();
    if (esimDestination.trim()) p.set("destinationCode", esimDestination.trim());
    p.set("checkin", checkin);
    p.set("checkout", checkout);
    router.push(`/booking/esim?${p}`);
  }

  return (
    <div className="bk-widget">
      <form onSubmit={search} className="bk-widget-panel">
        {/* Tabs */}
        <div className="flex flex-wrap gap-1 border-b border-ink-100 p-2">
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

        {/* Fields */}
        <div className="grid gap-1 p-2 md:grid-cols-12">
          {tab === "hotels" ? (
            <>
              <label className="bk-field md:col-span-3">
                <span className="bk-field-label">Destination</span>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City or hotel name"
                  className="bk-field-input"
                />
              </label>
              <label className="bk-field md:col-span-1">
                <span className="bk-field-label">Country</span>
                <input
                  value={country}
                  onChange={(e) => setCountry(e.target.value.toUpperCase())}
                  placeholder="FR"
                  maxLength={2}
                  className="bk-field-input font-mono"
                />
              </label>
              <label className="bk-field md:col-span-2">
                <span className="bk-field-label">Guests</span>
                <select
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  className="bk-field-input"
                >
                  {["1", "2", "3", "4", "5", "6"].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === "1" ? "guest" : "guests"}
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : null}

          {tab === "flights" ? (
            <>
              <label className="bk-field md:col-span-3">
                <span className="bk-field-label">From</span>
                <input
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value.toUpperCase())}
                  placeholder="MRS"
                  maxLength={3}
                  className="bk-field-input font-mono"
                />
              </label>
              <label className="bk-field md:col-span-3">
                <span className="bk-field-label">To</span>
                <input
                  value={destination}
                  onChange={(e) => setDestination(e.target.value.toUpperCase())}
                  placeholder="LIS"
                  maxLength={3}
                  className="bk-field-input font-mono"
                />
              </label>
              <label className="bk-field md:col-span-2">
                <span className="bk-field-label">Travellers</span>
                <select
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  className="bk-field-input"
                >
                  {["1", "2", "3", "4"].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === "1" ? "adult" : "adults"}
                    </option>
                  ))}
                </select>
              </label>
              <div className="bk-field md:col-span-2">
                <span className="bk-field-label">Trip</span>
                <div className="flex gap-3 pt-1">
                  {(["round", "oneway"] as const).map((t) => (
                    <label key={t} className="flex items-center gap-1.5 text-[13px]">
                      <input
                        type="radio"
                        name="trip"
                        checked={tripType === t}
                        onChange={() => setTripType(t)}
                        className="accent-ink-950"
                      />
                      {t === "round" ? "Round trip" : "One way"}
                    </label>
                  ))}
                </div>
              </div>
            </>
          ) : null}

          {tab === "experiences" ? (
            <>
              <label className="bk-field md:col-span-5">
                <span className="bk-field-label">What do you want to do?</span>
                <input
                  value={where}
                  onChange={(e) => setWhere(e.target.value)}
                  placeholder="City, tour or activity"
                  className="bk-field-input"
                />
              </label>
              <label className="bk-field md:col-span-3">
                <span className="bk-field-label">Participants</span>
                <select
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  className="bk-field-input"
                >
                  {["1", "2", "3", "4", "5", "6", "8"].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : null}

          {tab === "esim" ? (
            <>
              <label className="bk-field md:col-span-5">
                <span className="bk-field-label">Destination</span>
                <input
                  value={esimDestination}
                  onChange={(e) => setEsimDestination(e.target.value.toUpperCase())}
                  placeholder="Country code (FR) or region"
                  className="bk-field-input"
                />
              </label>
              <div className="bk-field md:col-span-3">
                <span className="bk-field-label">Data</span>
                <span className="bk-field-input text-ink-500">
                  1 GB · 5 GB · 10 GB · Unlimited
                </span>
              </div>
            </>
          ) : null}

          {/* Dates — shared */}
          {tab !== "flights" ? (
            <label className="bk-field md:col-span-2">
              <span className="bk-field-label">Check-in</span>
              <input
                type="date"
                value={checkin}
                onChange={(e) => setCheckin(e.target.value)}
                className="bk-field-input"
              />
            </label>
          ) : null}

          {tab === "hotels" || tab === "flights" ? (
            <label className="bk-field md:col-span-2">
              <span className="bk-field-label">
                {tab === "flights" ? "Departure" : "Check-out"}
              </span>
              <input
                type="date"
                value={tab === "flights" ? checkin : checkout}
                onChange={(e) =>
                  tab === "flights"
                    ? setCheckin(e.target.value)
                    : setCheckout(e.target.value)
                }
                className="bk-field-input"
              />
            </label>
          ) : null}

          {tab === "flights" ? (
            <label className="bk-field md:col-span-2">
              <span className="bk-field-label">Return</span>
              <input
                type="date"
                value={checkout}
                onChange={(e) => setCheckout(e.target.value)}
                className="bk-field-input"
              />
            </label>
          ) : null}

          {tab === "hotels" ? (
            <label className="bk-field md:col-span-1">
              <span className="bk-field-label">Rooms</span>
              <select
                value={rooms}
                onChange={(e) => setRooms(e.target.value)}
                className="bk-field-input"
              >
                {["1", "2", "3", "4"].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <button
            type="submit"
            className="bk-cta justify-center px-6 py-3 md:col-span-2 md:self-stretch"
          >
            <Search className="h-4 w-4" />
            Search
          </button>
        </div>

        <p className="flex items-center gap-1.5 px-3 pb-2 text-[11.5px] text-ink-400">
          <Sparkles className="h-3 w-3" />
          Live availability and rates, updated in real time. Uber and eSIM can be
          added to any stay.
        </p>
      </form>
    </div>
  );
}
