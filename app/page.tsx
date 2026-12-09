"use client";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { FLOORS, PROJECT, apartmentsForFloor, type Apartment } from "@/lib/data";
import type { LightMode } from "@/components/BuildingScene";
import type { Room } from "@/components/Panorama";

const BuildingScene = dynamic(() => import("@/components/BuildingScene"), { ssr: false, loading: () => <div className="loading">Raising the towers…</div> });
const Panorama = dynamic(() => import("@/components/Panorama"), { ssr: false, loading: () => <div className="loading">Preparing your tour…</div> });

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

export default function Home() {
  const [floor, setFloor] = useState(10);
  const [mode, setMode] = useState<LightMode>("sunset");
  const apartments = useMemo(() => apartmentsForFloor(floor), [floor]);
  const [aptId, setAptId] = useState<string | null>(null);
  const apt: Apartment = apartments.find((a) => a.id === aptId) ?? apartments[0];
  const [hover, setHover] = useState<Apartment | null>(null);
  const [room, setRoom] = useState<Room>("living");
  const [form, setForm] = useState({ name: "", email: "", phone: "", date: "", message: "" });
  const [status, setStatus] = useState<{ kind: "idle" | "sending" | "ok" | "err"; text: string }>({ kind: "idle", text: "" });

  const pickFloor = (f: number) => { setFloor(f); setAptId(null); };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus({ kind: "sending", text: "Sending your request…" });
    try {
      const res = await fetch(`${API}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, apartment: `Level ${floor} · ${apt.code} (${apt.type})` }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not send. Please try again.");
      setStatus({ kind: "ok", text: "Thank you — your viewing request is in. A confirmation email is on its way to you." });
      setForm({ name: "", email: "", phone: "", date: "", message: "" });
    } catch (err) {
      setStatus({ kind: "err", text: err instanceof Error ? err.message : "Could not send. Please try again." });
    }
  }

  return (
    <main>
      {/* ---------- HERO / 3D ---------- */}
      <header className="hero">
        <BuildingScene selectedFloor={floor} mode={mode} onSelectFloor={pickFloor} />
        <nav className="topbar">
          <div className="brand"><span className="mark">A</span> {PROJECT.name}</div>
          <div className="navlinks">
            <button onClick={() => scrollTo("about")}>About</button>
            <button onClick={() => scrollTo("explore")}>Residences</button>
            <button onClick={() => scrollTo("tour")}>360° Tour</button>
            <button onClick={() => scrollTo("contact")}>Contact</button>
            <button className="cta" onClick={() => scrollTo("contact")}>Book a viewing</button>
          </div>
        </nav>
        <div className="heroCopy">
          <p className="eyebrow">{PROJECT.location}</p>
          <h1>{PROJECT.name}</h1>
          <p className="tagline">{PROJECT.tagline}</p>
          <p className="hint">Drag to orbit · Scroll to zoom · Click any floor on the towers</p>
          <div className="heroActions">
            <button className="cta big" onClick={() => scrollTo("explore")}>Explore Level {floor}</button>
            <div className="modeSwitch" role="group" aria-label="Lighting">
              {(["day", "sunset", "night"] as LightMode[]).map((m) => (
                <button key={m} className={mode === m ? "on" : ""} onClick={() => setMode(m)}>{m}</button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* ---------- FLOOR PICKER + FLOOR VIEW ---------- */}
      <section id="explore" className="section">
        <p className="eyebrow dark">Step 1 · Choose your level</p>
        <h2>Level {floor} <span className="muted">— {floor >= 15 ? "Sky Collection" : floor >= 9 ? "Canopy Collection" : "Garden Collection"}</span></h2>
        <div className="exploreGrid">
          <div className="floorPicker" aria-label="Floor picker">
            {FLOORS.map((f) => (
              <button key={f} className={f === floor ? "floorBtn on" : "floorBtn"} onClick={() => pickFloor(f)}>
                Level {f}{f === 18 ? " · Penthouse" : ""}
              </button>
            ))}
          </div>

          <div>
            <div className="floorPlan" aria-label={`Top-down plan of Level ${floor}`}>
              {apartments.map((a, i) => (
                <button
                  key={a.id}
                  className={`unit u${i} ${a.id === apt.id ? "sel" : ""} ${a.available ? "" : "sold"}`}
                  onMouseEnter={() => setHover(a)} onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(a)} onBlur={() => setHover(null)}
                  onClick={() => setAptId(a.id)}
                >
                  <strong>{a.code}</strong><span>{a.type}</span>
                  <span>{a.available ? a.price : "Sold"}</span>
                </button>
              ))}
              <div className="core">Lift &amp; stair core</div>
            </div>
            <div className="aptCard" aria-live="polite">
              {(() => { const a = hover ?? apt; return (
                <>
                  <h3>{a.code} · {a.type}</h3>
                  <ul>
                    <li><b>{a.area.toLocaleString("en-IN")}</b> sq.ft.</li>
                    <li><b>{a.beds}</b> bedrooms</li>
                    <li><b>{a.baths}</b> bathrooms</li>
                    <li><b>{a.balconies}</b> balconies</li>
                    <li>{a.facing}</li>
                    <li className={a.available ? "avail" : "soldTxt"}>{a.available ? `Available · ${a.price}` : "Sold"}</li>
                  </ul>
                  <button className="cta" onClick={() => { setAptId(a.id); scrollTo("plan"); }}>View floor plan</button>
                </>
              ); })()}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- APARTMENT PLAN ---------- */}
      <section id="plan" className="section alt">
        <p className="eyebrow dark">Step 2 · Inside the residence</p>
        <h2>{apt.code} — {apt.type}</h2>
        <div className="planGrid">
          <svg viewBox="0 0 640 440" className="planSvg" role="img" aria-label={`Floor plan of apartment ${apt.code}`}>
            <rect x="10" y="10" width="620" height="420" fill="#f7f2e8" stroke="#4a4238" strokeWidth="4" />
            <rect x="10" y="10" width="300" height="210" fill="#e9dfc9" stroke="#8a7a5f" />
            <rect x="310" y="10" width="320" height="150" fill="#dfe6e3" stroke="#8a7a5f" />
            <rect x="310" y="160" width="170" height="140" fill="#e4d8e8" stroke="#8a7a5f" />
            <rect x="480" y="160" width="150" height="140" fill="#d8e4ee" stroke="#8a7a5f" />
            <rect x="10" y="220" width="180" height="120" fill="#eee3d2" stroke="#8a7a5f" />
            <rect x="190" y="220" width="120" height="120" fill="#dfe6e3" stroke="#8a7a5f" />
            <rect x="310" y="300" width="320" height="130" fill="#cfe0c8" stroke="#8a7a5f" />
            <rect x="10" y="340" width="300" height="90" fill="#e8e0d2" stroke="#8a7a5f" />
            <g fontFamily="Georgia, serif" fontSize="19" fill="#33291d" textAnchor="middle">
              <text x="160" y="105">Living + Dining</text><text x="160" y="132" fontSize="14">22′ × 15′</text>
              <text x="470" y="80">Primary Bedroom</text><text x="470" y="105" fontSize="14">14′ × 12′</text>
              <text x="395" y="235">{apt.beds >= 3 ? "Bedroom 2" : "Study"}</text>
              <text x="555" y="235">{apt.beds >= 4 ? "Bedroom 4" : apt.beds === 3 ? "Bedroom 3" : "Bedroom 2"}</text>
              <text x="100" y="285">Kitchen</text>
              <text x="250" y="285">Bath</text>
              <text x="470" y="370">Sky Balcony</text>
              <text x="160" y="390">Foyer · Utility</text>
            </g>
          </svg>
          <div>
            <ul className="specs">
              <li><span>Saleable area</span><b>{apt.area.toLocaleString("en-IN")} sq.ft.</b></li>
              <li><span>Bedrooms / Baths</span><b>{apt.beds} / {apt.baths}</b></li>
              <li><span>Balconies</span><b>{apt.balconies}</b></li>
              <li><span>Facing</span><b>{apt.facing}</b></li>
              <li><span>Level</span><b>{floor} of 18</b></li>
              <li><span>Price</span><b>{apt.available ? apt.price : "Sold"}</b></li>
            </ul>
            <p className="muted">11 ft ceilings, full-height glazing, Italian marble in living spaces, engineered oak in bedrooms, VRV climate control and a private lift lobby for Signature residences.</p>
            <div className="row">
              <button className="cta big" onClick={() => scrollTo("contact")}>Book a viewing</button>
              <button className="ghost" onClick={() => scrollTo("tour")}>Take the 360° tour</button>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- 360 TOUR ---------- */}
      <section id="tour" className="section">
        <p className="eyebrow dark">Step 3 · Walk through it</p>
        <h2>360° room tour</h2>
        <div className="tabs" role="tablist" aria-label="Rooms">
          {([["living", "Living + Kitchen"], ["bedroom", "Primary Bedroom"], ["balcony", "Sky Balcony"]] as [Room, string][]).map(([r, label]) => (
            <button key={r} role="tab" aria-selected={room === r} className={room === r ? "tab on" : "tab"} onClick={() => setRoom(r)}>{label}</button>
          ))}
        </div>
        <Panorama room={room} />
        <p className="hint dark">Drag inside the view to look around.</p>
      </section>

      {/* ---------- ABOUT ---------- */}
      <section id="about" className="section alt">
        <p className="eyebrow dark">About</p>
        <h2>A private sky, above the Financial District</h2>
        <p className="lede">Aurelle Heights pairs an 18-storey west tower with a 14-storey east tower over a landscaped podium — a 25 m lap pool, clubhouse, co-work lounge, kids&apos; grove and a sunset deck on Level 18. Four residences per floor, no shared walls between living rooms, and every home corner-lit.</p>
        <div className="stats">
          <div><b>2</b><span>Towers</span></div>
          <div><b>128</b><span>Residences</span></div>
          <div><b>72%</b><span>Open landscape</span></div>
          <div><b>2028</b><span>Possession</span></div>
        </div>
      </section>

      {/* ---------- CONTACT ---------- */}
      <section id="contact" className="section">
        <p className="eyebrow dark">Step 4 · See it in person</p>
        <h2>Book a viewing</h2>
        <p className="muted">You are enquiring about <b>Level {floor} · {apt.code} ({apt.type})</b>. We reply within one business day.</p>
        <form className="form" onSubmit={submit}>
          <label>Full name<input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" /></label>
          <label>Email<input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" /></label>
          <label>Phone<input required type="tel" pattern="[0-9+ -]{8,15}" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 …" /></label>
          <label>Preferred date<input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
          <label className="wide">Message<textarea rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Anything we should know? (optional)" /></label>
          <button className="cta big wide" disabled={status.kind === "sending"}>{status.kind === "sending" ? "Sending…" : "Request viewing"}</button>
          {status.text && <p className={`status ${status.kind} wide`} role="status">{status.text}</p>}
        </form>
      </section>

      <footer>
        <div className="brand"><span className="mark">A</span> {PROJECT.name}</div>
        <p>{PROJECT.location} · Experience centre open 10 AM – 7 PM, all days</p>
        <p className="muted small">Concept project created for the Olentra Technologies Software Engineer Intern assignment. Prices and availability are illustrative.</p>
      </footer>
    </main>
  );
}
