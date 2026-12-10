"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import type { GlobeMethods } from "react-globe.gl";

const Globe = dynamic(() => import("react-globe.gl"), { ssr: false });

const NIGHT_EARTH = "https://unpkg.com/three-globe/example/img/earth-night.jpg";
const NIGHT = "#0a0f1c";

const PIN_COLOR = {
  hotel: "#3b82f6",
  airline: "#10b981",
} as const;

type PartnerType = keyof typeof PIN_COLOR;

type Partner = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  logo: string;
  type: PartnerType;
  /** Hotel ID links in the AlyaTrip matching catalogue. */
  mappings?: number;
};

function hotelLogo(domain: string) {
  return `https://t3.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=http://${domain}&size=128`;
}

/** Same airline marks the flight search already loads from Nuitee. */
function airlineLogo(iata: string) {
  return `https://assets.nuitee.flights/static/images/airlines/${iata}.png`;
}

/**
 * Largest hotel partners from the matching catalogue, placed at their
 * headquarters. The full catalogue is larger; this is the readable slice.
 * Airline coordinates stay [latitude, longitude] for react-globe.gl.
 */
const partners: Partner[] = [
  { id: "booking", name: "Booking.com", lat: 52.3, lng: 4.9, logo: hotelLogo("booking.com"), type: "hotel", mappings: 2269868 },
  { id: "expedia", name: "Expedia", lat: 37.0, lng: -95.7, logo: hotelLogo("expedia.com"), type: "hotel", mappings: 1244225 },
  { id: "giata", name: "Giata", lat: 52.5, lng: 13.4, logo: hotelLogo("giata.com"), type: "hotel", mappings: 1143262 },
  { id: "agoda", name: "Agoda", lat: 1.35, lng: 103.8, logo: hotelLogo("agoda.com"), type: "hotel", mappings: 1020225 },
  { id: "nordbeds", name: "Nordbeds", lat: 59.9, lng: 10.7, logo: "", type: "hotel", mappings: 557203 },
  { id: "etstur", name: "Etstur", lat: 41.0, lng: 28.9, logo: hotelLogo("etstur.com"), type: "hotel", mappings: 520969 },
  { id: "roomer", name: "Roomer", lat: 32.1, lng: 34.8, logo: "", type: "hotel", mappings: 508392 },
  { id: "goglobal", name: "GoGlobal", lat: 51.5, lng: -0.1, logo: hotelLogo("goglobal.travel"), type: "hotel", mappings: 503679 },
  { id: "umrah", name: "Umrah Holidays", lat: 21.4, lng: 39.8, logo: "", type: "hotel", mappings: 474479 },
  { id: "tth", name: "TTH", lat: 19.0, lng: 72.8, logo: "", type: "hotel", mappings: 452440 },
  { id: "peakpoint", name: "PeakPoint Global", lat: 25.0, lng: 55.2, logo: "", type: "hotel", mappings: 433480 },
  { id: "b2bholidays", name: "B2B Holidays", lat: 28.6, lng: 77.2, logo: "", type: "hotel", mappings: 416486 },
  { id: "ostrovok", name: "Ostrovok", lat: 55.7, lng: 37.6, logo: hotelLogo("ostrovok.ru"), type: "hotel", mappings: 404793 },
  { id: "bedsxml", name: "Bedsxml", lat: 41.9, lng: 12.5, logo: hotelLogo("bedsxml.com"), type: "hotel", mappings: 399804 },
  { id: "smyrooms", name: "Smyrooms", lat: 41.3, lng: 2.1, logo: hotelLogo("smyrooms.com"), type: "hotel", mappings: 398826 },
  { id: "dida", name: "Dida", lat: 22.3, lng: 114.1, logo: hotelLogo("dida.com"), type: "hotel", mappings: 387472 },
  { id: "priceline", name: "Priceline", lat: 40.7, lng: -73.9, logo: hotelLogo("priceline.com"), type: "hotel", mappings: 366203 },
  { id: "kaluah", name: "Kaluah Tours", lat: 33.5, lng: -7.6, logo: "", type: "hotel", mappings: 353030 },
  { id: "eturia", name: "Eturia", lat: 44.43, lng: 26.1, logo: hotelLogo("eturia.ro"), type: "hotel", mappings: 346155 },
  { id: "hotelbeds", name: "Hotelbeds", lat: 40.4, lng: -3.7, logo: hotelLogo("hotelbeds.com"), type: "hotel", mappings: 331310 },
  { id: "tourmind", name: "TourMind", lat: 1.28, lng: 103.85, logo: hotelLogo("tourmind.com"), type: "hotel", mappings: 246901 },
  { id: "specialtours", name: "Special Tours", lat: 40.43, lng: -3.8, logo: hotelLogo("specialtours.com"), type: "hotel", mappings: 231719 },
  { id: "dotw", name: "DOTW", lat: 25.07, lng: 55.14, logo: hotelLogo("dotw.com"), type: "hotel", mappings: 226549 },
  { id: "travelbullz", name: "TravelBullz", lat: 28.54, lng: 77.39, logo: hotelLogo("travelbullz.com"), type: "hotel", mappings: 223539 },
  { id: "pkfare", name: "PKFare", lat: 22.54, lng: 114.06, logo: hotelLogo("pkfare.com"), type: "hotel", mappings: 218981 },
  { id: "jumbo", name: "Jumbo", lat: 39.57, lng: 2.65, logo: hotelLogo("jumbotours.com"), type: "hotel", mappings: 218515 },
  { id: "avoris", name: "Avoris", lat: 40.45, lng: -3.69, logo: hotelLogo("avoris.com"), type: "hotel", mappings: 208532 },
  { id: "tbo", name: "TBO Holidays", lat: 28.46, lng: 77.03, logo: hotelLogo("tbo.com"), type: "hotel", mappings: 189856 },
  { id: "hotelplanner", name: "HotelPlanner", lat: 26.72, lng: -80.05, logo: hotelLogo("hotelplanner.com"), type: "hotel", mappings: 187824 },
  { id: "paximum", name: "Paximum", lat: 36.9, lng: 30.71, logo: hotelLogo("paximum.com"), type: "hotel", mappings: 185106 },
  { id: "restel", name: "Restel", lat: 41.4, lng: 2.18, logo: hotelLogo("restel.global"), type: "hotel", mappings: 173412 },
  { id: "w2m", name: "W2M", lat: 39.58, lng: 2.72, logo: hotelLogo("world2meet.com"), type: "hotel", mappings: 165657 },
  { id: "ctrip", name: "Ctrip", lat: 31.23, lng: 121.47, logo: hotelLogo("trip.com"), type: "hotel", mappings: 160581 },
  { id: "rakuten", name: "Rakuten", lat: 1.3, lng: 103.9, logo: hotelLogo("rakuten.com"), type: "hotel", mappings: 157989 },
  { id: "abreu", name: "AbreuOnline", lat: 41.16, lng: -8.63, logo: hotelLogo("abreu.pt"), type: "hotel", mappings: 151954 },
  { id: "hoteldo", name: "HotelDo", lat: 19.43, lng: -99.13, logo: hotelLogo("hoteldo.com"), type: "hotel", mappings: 144131 },
  { id: "hotelspro", name: "HotelsPro", lat: 41.05, lng: 29.02, logo: hotelLogo("hotelspro.com"), type: "hotel", mappings: 120389 },
  { id: "sabre", name: "Sabre", lat: 32.7, lng: -96.8, logo: hotelLogo("sabre.com"), type: "hotel", mappings: 96244 },
  { id: "travelport", name: "Travelport", lat: 51.52, lng: -0.08, logo: hotelLogo("travelport.com"), type: "hotel", mappings: 93990 },
  { id: "sunhotels", name: "Sunhotels", lat: 59.33, lng: 18.07, logo: hotelLogo("sunhotels.com"), type: "hotel", mappings: 92254 },
  { id: "airalgerie", name: "Air Algérie", lat: 36.75, lng: 3.0, logo: airlineLogo("AH"), type: "airline" },
  { id: "tassili", name: "Tassili Airlines", lat: 36.7, lng: 3.2, logo: airlineLogo("SF"), type: "airline" },
  { id: "airexpress", name: "Air Express", lat: 36.5, lng: 3.1, logo: "", type: "airline" },
  { id: "airfrance", name: "Air France", lat: 48.85, lng: 2.35, logo: airlineLogo("AF"), type: "airline" },
  { id: "emirates", name: "Emirates", lat: 25.2, lng: 55.3, logo: airlineLogo("EK"), type: "airline" },
  { id: "qatar", name: "Qatar Airways", lat: 25.2, lng: 51.6, logo: airlineLogo("QR"), type: "airline" },
  { id: "turkish", name: "Turkish Airlines", lat: 41.0, lng: 28.9, logo: airlineLogo("TK"), type: "airline" },
  { id: "lufthansa", name: "Lufthansa", lat: 50.1, lng: 8.6, logo: airlineLogo("LH"), type: "airline" },
  { id: "british", name: "British Airways", lat: 51.5, lng: -0.4, logo: airlineLogo("BA"), type: "airline" },
  { id: "etihad", name: "Etihad Airways", lat: 24.4, lng: 54.6, logo: airlineLogo("EY"), type: "airline" },
  { id: "klm", name: "KLM", lat: 52.3, lng: 4.7, logo: airlineLogo("KL"), type: "airline" },
  { id: "iberia", name: "Iberia", lat: 40.4, lng: -3.5, logo: airlineLogo("IB"), type: "airline" },
  { id: "ita", name: "ITA Airways", lat: 41.8, lng: 12.5, logo: airlineLogo("AZ"), type: "airline" },
  { id: "flydubai", name: "Flydubai", lat: 25.1, lng: 55.3, logo: airlineLogo("FZ"), type: "airline" },
  { id: "ryanair", name: "Ryanair", lat: 53.4, lng: -6.2, logo: airlineLogo("FR"), type: "airline" },
  { id: "easyjet", name: "EasyJet", lat: 51.8, lng: -0.4, logo: airlineLogo("U2"), type: "airline" },
  { id: "vueling", name: "Vueling", lat: 41.3, lng: 2.1, logo: airlineLogo("VY"), type: "airline" },
  { id: "transavia", name: "Transavia", lat: 52.3, lng: 4.7, logo: airlineLogo("HV"), type: "airline" },
  { id: "nouvelair", name: "Nouvelair", lat: 35.8, lng: 10.7, logo: airlineLogo("BJ"), type: "airline" },
  { id: "asl", name: "ASL Airlines", lat: 49.0, lng: 2.5, logo: airlineLogo("5O"), type: "airline" },
  { id: "tunisair", name: "Tunisair", lat: 36.8, lng: 10.2, logo: airlineLogo("TU"), type: "airline" },
  { id: "egyptair", name: "EgyptAir", lat: 30.0, lng: 31.2, logo: airlineLogo("MS"), type: "airline" },
  { id: "saudia", name: "Saudia", lat: 21.6, lng: 39.1, logo: airlineLogo("SV"), type: "airline" },
  { id: "airarabia", name: "Air Arabia", lat: 25.3, lng: 55.5, logo: airlineLogo("G9"), type: "airline" },
  { id: "delta", name: "Delta Air Lines", lat: 33.64, lng: -84.43, logo: airlineLogo("DL"), type: "airline" },
  { id: "united", name: "United Airlines", lat: 41.88, lng: -87.63, logo: airlineLogo("UA"), type: "airline" },
  { id: "aircanada", name: "Air Canada", lat: 45.5, lng: -73.57, logo: airlineLogo("AC"), type: "airline" },
  { id: "latam", name: "LATAM", lat: -33.45, lng: -70.67, logo: airlineLogo("LA"), type: "airline" },
  { id: "copa", name: "Copa Airlines", lat: 8.98, lng: -79.52, logo: airlineLogo("CM"), type: "airline" },
  { id: "avianca", name: "Avianca", lat: 4.7, lng: -74.14, logo: airlineLogo("AV"), type: "airline" },
  { id: "aerolineas", name: "Aerolíneas Argentinas", lat: -34.82, lng: -58.54, logo: airlineLogo("AR"), type: "airline" },
  { id: "jal", name: "Japan Airlines", lat: 35.55, lng: 139.78, logo: airlineLogo("JL"), type: "airline" },
  { id: "korean", name: "Korean Air", lat: 37.56, lng: 126.8, logo: airlineLogo("KE"), type: "airline" },
  { id: "qantas", name: "Qantas", lat: -33.87, lng: 151.21, logo: airlineLogo("QF"), type: "airline" },
  { id: "hawaiian", name: "Hawaiian Airlines", lat: 21.32, lng: -157.92, logo: airlineLogo("HA"), type: "airline" },
  { id: "alaska", name: "Alaska Airlines", lat: 47.45, lng: -122.3, logo: airlineLogo("AS"), type: "airline" },
  { id: "airnz", name: "Air New Zealand", lat: -37.01, lng: 174.79, logo: airlineLogo("NZ"), type: "airline" },
  { id: "ethiopian", name: "Ethiopian Airlines", lat: 8.98, lng: 38.8, logo: airlineLogo("ET"), type: "airline" },
  { id: "ram", name: "Royal Air Maroc", lat: 33.37, lng: -7.59, logo: airlineLogo("AT"), type: "airline" },
  { id: "saa", name: "South African Airways", lat: -26.13, lng: 28.24, logo: airlineLogo("SA"), type: "airline" },
  { id: "marriott", name: "Marriott", lat: 38.98, lng: -77.1, logo: hotelLogo("marriott.com"), type: "hotel" },
  { id: "despegar", name: "Despegar", lat: -34.6, lng: -58.38, logo: hotelLogo("despegar.com"), type: "hotel" },
  { id: "traveloka", name: "Traveloka", lat: -6.21, lng: 106.85, logo: hotelLogo("traveloka.com"), type: "hotel" },
];

const ROUTES: [string, string][] = [
  ["airalgerie", "airfrance"],
  ["airfrance", "emirates"],
  ["emirates", "agoda"],
  ["emirates", "dida"],
  ["pkfare", "dida"],
  ["ctrip", "agoda"],
  ["airfrance", "british"],
  ["priceline", "airfrance"],
  ["hotelplanner", "priceline"],
  ["hoteldo", "expedia"],
  ["kaluah", "airfrance"],
  ["tunisair", "airfrance"],
  ["eturia", "airfrance"],
  ["turkish", "egyptair"],
  ["paximum", "turkish"],
  ["qatar", "saudia"],
  ["dotw", "emirates"],
  ["ostrovok", "lufthansa"],
  ["tth", "tbo"],
  ["travelbullz", "agoda"],
  ["jumbo", "hotelbeds"],
  ["abreu", "iberia"],
  ["sunhotels", "nordbeds"],
  ["delta", "airfrance"],
  ["united", "lufthansa"],
  ["aircanada", "british"],
  ["latam", "iberia"],
  ["copa", "avianca"],
  ["despegar", "aerolineas"],
  ["jal", "korean"],
  ["qantas", "emirates"],
  ["hawaiian", "alaska"],
  ["airnz", "qantas"],
  ["ethiopian", "egyptair"],
  ["ram", "airalgerie"],
  ["saa", "ethiopian"],
  ["traveloka", "agoda"],
  ["marriott", "priceline"],
  ["expedia", "united"],
  ["alaska", "expedia"],
];

type Arc = {
  fromId: string;
  toId: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
};

const byId = new Map(partners.map((partner) => [partner.id, partner]));

const arcs: Arc[] = ROUTES.map(([fromId, toId]) => {
  const from = byId.get(fromId);
  const to = byId.get(toId);
  if (!from || !to) throw new Error(`Unknown route ${fromId} -> ${toId}`);
  return {
    fromId,
    toId,
    startLat: from.lat,
    startLng: from.lng,
    endLat: to.lat,
    endLng: to.lng,
  };
});

let focusPartner: (id: string | null) => void = () => {};

function initials(name: string) {
  return name.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase();
}

function createPartnerElement(datum: object) {
  const partner = datum as Partner;
  const backdrop = (datum as Partner & { backdrop?: boolean }).backdrop === true;
  const color = PIN_COLOR[partner.type];
  const root = document.createElement("div");
  root.dataset.backdrop = backdrop ? "true" : "false";
  root.style.pointerEvents = backdrop ? "none" : "auto";
  root.style.width = "0";
  root.style.height = "0";

  const pin = document.createElement("button");
  pin.type = "button";
  pin.setAttribute("aria-label", partner.name);
  const pinSize = backdrop ? 22 : 30;
  pin.style.width = `${pinSize}px`;
  pin.style.height = `${pinSize}px`;
  pin.style.marginLeft = `${-pinSize / 2}px`;
  pin.style.marginTop = `${-pinSize / 2}px`;
  pin.style.display = "grid";
  pin.style.placeItems = "center";
  pin.style.padding = "0";
  pin.style.borderRadius = "999px";
  pin.style.border = `${backdrop ? 1.5 : 2}px solid ${color}`;
  pin.style.background = "#ffffff";
  pin.style.boxShadow = backdrop ? "0 4px 12px rgba(0,0,0,0.35)" : `0 0 12px ${color}`;
  pin.style.color = "#0b1f3a";
  pin.style.cursor = "pointer";
  pin.style.pointerEvents = "auto";
  pin.style.position = "relative";
  pin.style.transform = "scale(1)";
  pin.style.transformOrigin = "center";
  pin.style.transition = "transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1)";
  pin.style.font = "700 9px ui-sans-serif, system-ui, sans-serif";

  const letters = document.createElement("span");
  letters.textContent = initials(partner.name);

  const image = document.createElement("img");
  image.alt = "";
  image.width = 16;
  image.height = 16;
  image.style.width = "18px";
  image.style.height = "18px";
  image.style.objectFit = "contain";
  image.style.borderRadius = "4px";
  image.style.display = "none";
  if (partner.logo) {
    image.src = partner.logo;
    image.onload = () => {
      image.style.display = "block";
      letters.style.display = "none";
    };
    image.onerror = () => {
      image.style.display = "none";
      letters.style.display = "block";
    };
  }

  const tip = document.createElement("span");
  tip.textContent = partner.mappings
    ? `${partner.name} · ${partner.mappings.toLocaleString("en-US")}`
    : partner.name;
  tip.style.position = "absolute";
  tip.style.left = "50%";
  tip.style.bottom = "calc(100% + 8px)";
  tip.style.transform = "translateX(-50%)";
  tip.style.padding = "4px 8px";
  tip.style.borderRadius = "6px";
  tip.style.background = "#0b1f3a";
  tip.style.color = "#ffffff";
  tip.style.font = "600 12px ui-sans-serif, system-ui, sans-serif";
  tip.style.whiteSpace = "nowrap";
  tip.style.opacity = "0";
  tip.style.pointerEvents = "none";
  tip.style.transition = "opacity 160ms ease";

  pin.append(image, letters, tip);
  const show = (on: boolean) => {
    pin.style.transform = on ? "scale(1.35)" : "scale(1)";
    tip.style.opacity = on ? "1" : "0";
    focusPartner(on ? partner.id : null);
  };
  pin.addEventListener("pointerenter", (event) => {
    if (event.pointerType === "touch") return;
    show(true);
  });
  pin.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "touch") return;
    show(false);
  });
  pin.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "touch") return;
    show(tip.style.opacity !== "1");
  });

  root.append(pin);
  return root;
}

function setPinVisibility(el: HTMLElement, isVisible: boolean) {
  el.style.opacity = isVisible ? "1" : "0";
  el.style.pointerEvents = isVisible ? "auto" : "none";
}

export default function WorldPartnersGlobe({ backdrop = false }: { backdrop?: boolean }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    focusPartner = setActiveId;
    return () => {
      focusPartner = () => {};
    };
  }, []);

  useEffect(() => {
    const node = boxRef.current;
    if (!node) return;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const points = useMemo(
    () => (backdrop ? partners.map((partner) => ({ ...partner, backdrop: true })) : partners),
    [backdrop],
  );
  const offsetX = 0;
  const offsetY = 0;

  return (
    <div className={backdrop ? "h-full w-full" : undefined}>
      <div ref={boxRef} className={backdrop ? "h-full w-full" : "relative h-[520px] w-full sm:h-[620px]"}>
        {size.width > 0 ? (
          <Globe
            ref={globeRef}
            width={size.width}
            height={size.height}
            backgroundColor={backdrop ? "rgba(0,0,0,0)" : NIGHT}
            globeOffset={[offsetX, offsetY]}
            globeImageUrl={NIGHT_EARTH}
            showAtmosphere
            atmosphereColor={backdrop ? "#9ecbff" : "#60a5fa"}
            atmosphereAltitude={backdrop ? 0.12 : 0.16}
            htmlElementsData={points}
            htmlLat={(datum) => (datum as Partner).lat}
            htmlLng={(datum) => (datum as Partner).lng}
            htmlAltitude={0.012}
            htmlElement={createPartnerElement}
            htmlElementVisibilityModifier={setPinVisibility}
            arcsData={arcs}
            arcStartLat={(datum) => (datum as Arc).startLat}
            arcStartLng={(datum) => (datum as Arc).startLng}
            arcEndLat={(datum) => (datum as Arc).endLat}
            arcEndLng={(datum) => (datum as Arc).endLng}
            arcColor={(datum: { fromId?: string; toId?: string }) => {
              const arc = datum;
              const linked = activeId != null && (arc.fromId === activeId || arc.toId === activeId);
              if (activeId == null) return "rgba(198, 220, 255, 0.72)";
              return linked ? "rgba(255,255,255,0.96)" : "rgba(255,255,255,0.12)";
            }}
            arcAltitude={0.28}
            arcStroke={(datum) => {
              const arc = datum as Arc;
              const linked = activeId != null && (arc.fromId === activeId || arc.toId === activeId);
              if (activeId == null) return backdrop ? 0.45 : 0.35;
              return linked ? 1.15 : 0.12;
            }}
            arcDashLength={0.55}
            arcDashGap={0.9}
            arcDashAnimateTime={2800}
            onGlobeReady={() => {
              const globe = globeRef.current;
              if (!globe) return;
              globe.pointOfView({ lat: 18, lng: 12, altitude: backdrop ? 1.55 : 2.15 }, 0);
              const controls = globe.controls();
              controls.autoRotate = true;
              controls.autoRotateSpeed = backdrop ? 0.08 : 0.4;
              controls.enablePan = false;
              controls.enableZoom = false;
              controls.enableRotate = true;
              controls.addEventListener("start", () => {
                controls.autoRotate = false;
                focusPartner(null);
              });
              controls.addEventListener("end", () => {
                controls.autoRotate = true;
              });
            }}
          />
        ) : null}
      </div>
      {backdrop ? null : (
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-1 text-[13px] text-slate-400">
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-[#3b82f6]" />
          Hotels
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-[#10b981]" />
          Airlines
        </span>
        <span className="sm:ml-auto">Largest names in the catalogue</span>
      </div>
      )}
    </div>
  );
}
