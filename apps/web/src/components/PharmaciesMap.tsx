import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Pharmacy } from '../types';
import 'leaflet/dist/leaflet.css';

const MADRID_CENTER: [number, number] = [40.4168, -3.7038];

const markerIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

type Point = { id: string; lat: number; lng: number };

function FitBounds({ points }: { points: Point[] }) {
  const map = useMap();

  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 14);
      return;
    }
    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [40, 40] });
  }, [map, points]);

  return null;
}

function FlyTo({ point }: { point: Point | undefined }) {
  const map = useMap();

  useEffect(() => {
    if (!point) return;
    map.setView([point.lat, point.lng], 16, { animate: true });
  }, [map, point]);

  return null;
}

export function PharmaciesMap({
  pharmacies,
  selectedId,
  onSelect,
  onOpen
}: {
  pharmacies: Pharmacy[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onOpen: (pharmacy: Pharmacy) => void;
}) {
  const points = useMemo(
    () =>
      pharmacies
        .filter((p) => p.lat != null && p.lng != null)
        .map((p) => ({ id: p.id, lat: p.lat as number, lng: p.lng as number })),
    [pharmacies]
  );

  const selectedPoint = points.find((p) => p.id === selectedId);

  if (points.length === 0) {
    return (
      <div className="card map-empty">
        <p className="muted">Ninguna farmacia de la lista tiene coordenadas.</p>
      </div>
    );
  }

  return (
    <div className="card map-wrap">
      <MapContainer
        center={MADRID_CENTER}
        zoom={12}
        scrollWheelZoom={false}
        className="map-canvas"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds points={points} />
        <FlyTo point={selectedPoint} />
        {pharmacies
          .filter((p) => p.lat != null && p.lng != null)
          .map((pharmacy) => (
            <Marker
              key={pharmacy.id}
              position={[pharmacy.lat as number, pharmacy.lng as number]}
              icon={markerIcon}
              eventHandlers={{ click: () => onSelect(pharmacy.id) }}
            >
              <Popup>
                <strong>{pharmacy.name}</strong>
                <div className="muted">
                  {pharmacy.address} · CP {pharmacy.cp}
                </div>
                <button
                  type="button"
                  className="btn small popup-btn"
                  onClick={() => onOpen(pharmacy)}
                >
                  Ver ficha
                </button>
              </Popup>
            </Marker>
          ))}
      </MapContainer>
    </div>
  );
}
