"use client";

import {
  FLIGHT_CHILD_AGE,
  FLIGHT_INFANT_AGE,
  HOTEL_BABY_AGE,
  HOTEL_CHILD_AGE,
  encodeHotelParty,
  flightSearchParams,
  type FlightParty,
  type HotelRoomDraft,
} from "@/lib/booking/party";

function Stepper({
  label,
  hint,
  value,
  min,
  max,
  dark,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  dark?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className="min-w-[9.5rem] flex-1">
      <span className={`text-[11px] font-semibold tracking-wide uppercase ${dark ? "text-white/50" : "text-ink-500"}`}>{label}</span>
      <span className={`mt-0.5 block text-[11px] ${dark ? "text-white/45" : "text-ink-400"}`}>{hint}</span>
      <div className={`mt-1 flex h-11 items-center rounded-xl border ${dark ? "border-white/10 bg-white/5" : "border-ink-200 bg-white"}`}>
        <button
          type="button"
          aria-label={`Moins ${label}`}
          disabled={value <= min}
          onClick={() => onChange(value - 1)}
          className={`h-full w-11 text-[18px] disabled:opacity-30 ${dark ? "text-white" : "text-ink-700 disabled:text-ink-300"}`}
        >
          −
        </button>
        <span className={`flex-1 text-center text-[15px] font-semibold ${dark ? "text-white" : "text-ink-950"}`}>{value}</span>
        <button
          type="button"
          aria-label={`Plus ${label}`}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
          className={`h-full w-11 text-[18px] disabled:opacity-30 ${dark ? "text-white" : "text-ink-700 disabled:text-ink-300"}`}
        >
          +
        </button>
      </div>
    </div>
  );
}

function AgeInput({
  label,
  value,
  min,
  max,
  dark,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  dark?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <label className={`flex w-28 flex-col text-[12px] ${dark ? "text-white/70" : "text-ink-600"}`}>
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (!Number.isInteger(next)) return;
          onChange(Math.min(max, Math.max(min, next)));
        }}
        className={dark ? "bk-hero-input mt-1 block w-full" : "bk-control mt-1 block w-full"}
      />
    </label>
  );
}

function resizeAges(ages: number[], next: number, fallback: number): number[] {
  if (next > ages.length) return [...ages, ...Array.from({ length: next - ages.length }, () => fallback)];
  return ages.slice(0, next);
}

export function HotelPartyFields({
  rooms,
  onChange,
  tone = "light",
}: {
  rooms: HotelRoomDraft[];
  onChange: (rooms: HotelRoomDraft[]) => void;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  function setRoomCount(count: number) {
    if (count > rooms.length) {
      onChange([
        ...rooms,
        ...Array.from({ length: count - rooms.length }, () => ({
          adults: 1,
          childAges: [] as number[],
          babyAges: [] as number[],
        })),
      ]);
      return;
    }
    onChange(rooms.slice(0, count));
  }

  function patch(index: number, room: HotelRoomDraft) {
    onChange(rooms.map((current, i) => (i === index ? room : current)));
  }

  return (
    <div className={dark ? "md:col-span-12" : "rounded-xl border border-ink-100 bg-sand-50 p-3 md:col-span-12"}>
      <Stepper
        label="Chambres"
        hint="une occupation par chambre"
        value={rooms.length}
        min={1}
        max={4}
        dark={dark}
        onChange={setRoomCount}
      />
      {rooms.map((room, index) => (
        <div key={index} className={`mt-3 border-t pt-3 ${dark ? "border-white/10" : "border-ink-100"}`}>
          {rooms.length > 1 ? (
            <p className={`mb-2 text-[12px] font-semibold ${dark ? "text-white" : "text-ink-700"}`}>Chambre {index + 1}</p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            <Stepper
              label="Adultes"
              hint="par chambre"
              value={room.adults}
              min={1}
              max={6}
              dark={dark}
              onChange={(adults) => patch(index, { ...room, adults })}
            />
            <Stepper
              label="Enfants"
              hint={`${HOTEL_CHILD_AGE.min}–${HOTEL_CHILD_AGE.max} ans`}
              value={room.childAges.length}
              min={0}
              max={4}
              dark={dark}
              onChange={(count) => patch(index, { ...room, childAges: resizeAges(room.childAges, count, 7) })}
            />
            <Stepper
              label="Bébés"
              hint={`${HOTEL_BABY_AGE.min}–${HOTEL_BABY_AGE.max} an`}
              value={room.babyAges.length}
              min={0}
              max={3}
              dark={dark}
              onChange={(count) => patch(index, { ...room, babyAges: resizeAges(room.babyAges, count, 1) })}
            />
          </div>
          {room.childAges.length + room.babyAges.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-3">
              {room.childAges.map((age, ageIndex) => (
                <AgeInput
                  key={`child-${ageIndex}`}
                  label={`Âge enfant ${ageIndex + 1}`}
                  value={age}
                  min={HOTEL_CHILD_AGE.min}
                  max={HOTEL_CHILD_AGE.max}
                  dark={dark}
                  onChange={(next) =>
                    patch(index, {
                      ...room,
                      childAges: room.childAges.map((current, i) => (i === ageIndex ? next : current)),
                    })
                  }
                />
              ))}
              {room.babyAges.map((age, ageIndex) => (
                <AgeInput
                  key={`baby-${ageIndex}`}
                  label={`Âge bébé ${ageIndex + 1}`}
                  value={age}
                  min={HOTEL_BABY_AGE.min}
                  max={HOTEL_BABY_AGE.max}
                  dark={dark}
                  onChange={(next) =>
                    patch(index, {
                      ...room,
                      babyAges: room.babyAges.map((current, i) => (i === ageIndex ? next : current)),
                    })
                  }
                />
              ))}
            </div>
          ) : null}
        </div>
      ))}
      {dark ? null : (
      <p className="mt-3 text-[12px] leading-5 text-ink-500">
        Contrat hôtel : une occupation par chambre, avec les adultes et les âges des enfants.
        Un bébé est un âge 0 ou 1 dans cette liste. Le prix affiché est celui renvoyé par AlyaTrip.
      </p>
      )}
      <input type="hidden" name="occupancy" value={encodeHotelParty(rooms)} />
      <input type="hidden" name="adults" value={String(rooms[0]?.adults ?? 2)} />
    </div>
  );
}

export function FlightPartyFields({
  party,
  onChange,
  tone = "light",
}: {
  party: FlightParty;
  onChange: (party: FlightParty) => void;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  const params = flightSearchParams(party);
  return (
    <div className={dark ? "md:col-span-12" : "rounded-xl border border-ink-100 bg-sand-50 p-3 md:col-span-12"}>
      <div className="flex flex-wrap gap-3">
        <Stepper
          label="Adultes"
          hint="12 ans et plus"
          value={party.adults}
          min={1}
          max={9}
          dark={dark}
          onChange={(adults) => onChange({ ...party, adults })}
        />
        <Stepper
          label="Enfants"
          hint={`${FLIGHT_CHILD_AGE.min}–${FLIGHT_CHILD_AGE.max} ans`}
          value={party.children}
          min={0}
          max={6}
          dark={dark}
          onChange={(children) =>
            onChange({
              ...party,
              children,
              childrenAges: resizeAges(party.childrenAges, children, 7),
            })
          }
        />
        <Stepper
          label="Bébés"
          hint="moins de 2 ans"
          value={party.infants}
          min={0}
          max={4}
          dark={dark}
          onChange={(infants) =>
            onChange({
              ...party,
              infants,
              infantAges: resizeAges(party.infantAges, infants, 1),
            })
          }
        />
      </div>
      {party.childrenAges.length + party.infantAges.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-3">
          {party.childrenAges.map((age, index) => (
            <AgeInput
              key={`child-${index}`}
              label={`Âge enfant ${index + 1}`}
              value={age}
              min={FLIGHT_CHILD_AGE.min}
              max={FLIGHT_CHILD_AGE.max}
              dark={dark}
              onChange={(next) =>
                onChange({
                  ...party,
                  childrenAges: party.childrenAges.map((current, i) => (i === index ? next : current)),
                })
              }
            />
          ))}
          {party.infantAges.map((age, index) => (
            <AgeInput
              key={`baby-${index}`}
              label={`Âge bébé ${index + 1}`}
              value={age}
              min={FLIGHT_INFANT_AGE.min}
              max={FLIGHT_INFANT_AGE.max}
              dark={dark}
              onChange={(next) =>
                onChange({
                  ...party,
                  infantAges: party.infantAges.map((current, i) => (i === index ? next : current)),
                })
              }
            />
          ))}
        </div>
      ) : null}
      {dark ? null : (
      <p className="mt-3 text-[12px] leading-5 text-ink-500">
        Contrat vol : adultes 12 ans et plus, enfants 2–11 ans, bébés de moins de 2 ans.
        Les âges partent seulement si leur nombre est égal au décompte. Le tarif n’est pas calculé ici.
      </p>
      )}
      {Object.entries(params).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
    </div>
  );
}
