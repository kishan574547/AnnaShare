import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import LocationPicker from "../components/LocationPicker";
import { api, ApiError } from "../lib/api";

// Defaults: map opens on a central India view; donor taps to drop the pin.
const DEFAULT_LAT = 20.5937;
const DEFAULT_LNG = 78.9629;

export default function NewPost() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [isVeg, setIsVeg] = useState(true);
  const [servings, setServings] = useState("50");
  const [preparedAt, setPreparedAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [deadline, setDeadline] = useState(() => {
    const d = new Date(Date.now() + 4 * 3_600_000);
    return d.toISOString().slice(0, 16);
  });
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState(DEFAULT_LAT);
  const [lng, setLng] = useState(DEFAULT_LNG);
  const [pinMoved, setPinMoved] = useState(false);
  const [safety, setSafety] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!pinMoved) return setError("Tap the map to drop the pickup pin.");
    setBusy(true);
    try {
      const res = await api<{ id: string }>("/api/posts", {
        method: "POST",
        body: {
          title,
          isVeg,
          servings: Number(servings),
          preparedAt: new Date(preparedAt).toISOString(),
          pickupDeadline: new Date(deadline).toISOString(),
          address,
          latitude: lat,
          longitude: lng,
          safetyDeclared: safety,
        },
      });
      navigate(`/app/posts/${res.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not publish post");
    } finally {
      setBusy(false);
    }
  }

  const input = "w-full rounded-md border border-stone-300 px-3 py-2";
  return (
    <Layout>
      <h1 className="text-2xl font-bold">New food post</h1>
      <p className="mt-1 text-sm text-stone-500">
        Only post food that is still safe to eat. NGOs see an approximate pin —
        the exact address is shared only after they claim.
      </p>
      <form onSubmit={submit} className="mt-4 max-w-xl space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium">What food is it?</label>
          <input required minLength={3} maxLength={120} value={title}
            onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Vegetable biryani, 40 plates"
            className={input} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Type</label>
            <select value={isVeg ? "veg" : "nonveg"}
              onChange={(e) => setIsVeg(e.target.value === "veg")}
              className={input}>
              <option value="veg">Vegetarian</option>
              <option value="nonveg">Non-vegetarian</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Servings</label>
            <input required type="number" min={1} max={10000} value={servings}
              onChange={(e) => setServings(e.target.value)} className={input} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium">Prepared at</label>
            <input required type="datetime-local" value={preparedAt}
              onChange={(e) => setPreparedAt(e.target.value)} className={input} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Pickup deadline</label>
            <input required type="datetime-local" value={deadline}
              onChange={(e) => setDeadline(e.target.value)} className={input} />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Pickup address (exact — shared only with the claiming NGO)</label>
          <input required minLength={5} maxLength={300} value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Hostel name, building, street, area" className={input} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">Pickup location pin</label>
          <LocationPicker
            lat={lat}
            lng={lng}
            onChange={(a, b) => {
              setLat(a); setLng(b); setPinMoved(true);
            }}
          />
        </div>
        <label className="flex items-start gap-2 rounded-lg border border-stone-300 bg-white p-3 text-sm">
          <input type="checkbox" checked={safety} onChange={(e) => setSafety(e.target.checked)} className="mt-0.5" />
          <span>
            <strong>Food safety declaration:</strong> I confirm this food was prepared
            safely, has been stored correctly, is still fit for human consumption,
            and I accept responsibility for its safety.
          </span>
        </label>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button disabled={busy || !safety || !pinMoved}
          className="w-full rounded-lg bg-green-600 py-3 font-semibold text-white hover:bg-green-700 disabled:opacity-50">
          {busy ? "Publishing…" : "Publish post"}
        </button>
      </form>
    </Layout>
  );
}
