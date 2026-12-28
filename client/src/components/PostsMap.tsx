import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { Link } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import type { PostDto } from "../types-shared";
import { countdown } from "../lib/format";

const icon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

interface Props {
  posts: PostDto[];
  height?: number;
  detailBase?: string; // e.g. "/app/posts" — marker popup links here
}

export default function PostsMap({ posts, height = 420, detailBase = "/app/posts" }: Props) {
  const withCoords = posts.filter((p) => typeof p.latitude === "number" && typeof p.longitude === "number");
  const center: [number, number] = withCoords.length
    ? [withCoords[0].latitude, withCoords[0].longitude]
    : [20.5937, 78.9629];

  return (
    <div className="overflow-hidden rounded-xl border border-stone-300">
      <MapContainer center={center} zoom={12} style={{ height, width: "100%" }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {withCoords.map((p) => (
          <Marker key={p.id} position={[p.latitude, p.longitude]} icon={icon}>
            <Popup>
              <div className="text-sm">
                <strong>{p.title}</strong>
                <br />
                {p.isVeg ? "Veg" : "Non-veg"} · {p.servings} servings
                <br />
                <span className="text-orange-600">{countdown(p.pickupDeadline)}</span>
                <br />
                <Link to={`${detailBase}/${p.id}`} className="text-green-700 underline">
                  View details →
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
