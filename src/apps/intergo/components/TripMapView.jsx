import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, MapPin } from 'lucide-react';
import { IG, CATEGORY_META } from '../lib/theme';

export default function TripMapView({ viagem, itens = [] }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);

  const [dayFilter, setDayFilter] = useState('all');

  const geoItems = itens.filter((it) => it.lat != null && it.lng != null && !Number.isNaN(Number(it.lat)) && !Number.isNaN(Number(it.lng)));
  const visibleItems = dayFilter === 'all' ? geoItems : geoItems.filter((it) => it.dia === Number(dayFilter));
  const uniqueDays = Array.from(new Set(geoItems.map((i) => i.dia))).sort((a, b) => a - b);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const centerLat = viagem?.lat ?? geoItems[0]?.lat ?? -15.79;
      const centerLng = viagem?.lng ?? geoItems[0]?.lng ?? -47.88;
      const map = L.map(mapContainerRef.current, {
        center: [centerLat, centerLng],
        zoom: 11,
        zoomControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 18,
      }).addTo(map);

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;
    const group = layerGroupRef.current;
    group.clearLayers();

    const coords = [];
    visibleItems.forEach((it, idx) => {
      const lat = Number(it.lat);
      const lng = Number(it.lng);
      coords.push([lat, lng]);
      const meta = CATEGORY_META[it.categoria] || CATEGORY_META.ponto_turistico;

      const icon = L.divIcon({
        className: 'intergo-pin',
        html: `<div style="
          width:30px;height:30px;border-radius:50%;
          background:${meta.color};color:#fff;border:2.5px solid #fff;
          box-shadow:0 4px 12px rgba(15,23,42,0.32);
          display:flex;align-items:center;justify-content:center;
          font-size:12px;font-weight:900;
        ">${idx + 1}</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });

      const popupHtml = `
        <div style="min-width:160px;font-family:sans-serif">
          <div style="font-size:11px;font-weight:800;color:${meta.color}">Dia ${it.dia} · ${it.horario || ''} · ${meta.label}</div>
          <div style="font-size:13px;font-weight:800;color:#0F172A;margin:3px 0">${it.titulo}</div>
          ${it.endereco ? `<div style="font-size:11px;color:#64748B;margin-bottom:4px">${it.endereco}</div>` : ''}
          ${it.codigo_reserva ? `<div style="font-size:11px;font-weight:700;color:#0369A1">Reserva: ${it.codigo_reserva}</div>` : ''}
          <a href="https://www.google.com/maps/search/?api=1&query=${lat},${lng}" target="_blank" rel="noreferrer" style="display:inline-block;margin-top:6px;font-size:11px;font-weight:800;color:#0284C7;text-decoration:none">Abrir no Google Maps →</a>
        </div>
      `;

      L.marker([lat, lng], { icon }).bindPopup(popupHtml).addTo(group);
    });

    if (coords.length > 1) {
      L.polyline(coords, { color: '#0284C7', weight: 3, dashArray: '6 6', opacity: 0.75 }).addTo(group);
    }

    if (coords.length === 1) {
      map.setView(coords[0], 13);
    } else if (coords.length > 1) {
      map.fitBounds(coords, { padding: [32, 32], maxZoom: 14 });
    }

    setTimeout(() => map.invalidateSize(), 120);
  }, [viagem?.id, dayFilter, itens]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div style={{ animation: 'igFadeUp 0.25s ease' }}>
      {/* Filtro por dia */}
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 10, marginBottom: 8 }}>
        <button
          type="button"
          onClick={() => setDayFilter('all')}
          style={{
            padding: '6px 12px', borderRadius: 99, flexShrink: 0, cursor: 'pointer',
            border: `1px solid ${dayFilter === 'all' ? IG.blue : IG.border}`,
            backgroundColor: dayFilter === 'all' ? IG.blue : '#FFFFFF',
            color: dayFilter === 'all' ? '#FFFFFF' : IG.textSecondary,
            fontSize: '0.72rem', fontWeight: 800,
          }}
        >
          Todos ({geoItems.length})
        </button>
        {uniqueDays.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDayFilter(String(d))}
            style={{
              padding: '6px 12px', borderRadius: 99, flexShrink: 0, cursor: 'pointer',
              border: `1px solid ${dayFilter === String(d) ? IG.blue : IG.border}`,
              backgroundColor: dayFilter === String(d) ? IG.blue : '#FFFFFF',
              color: dayFilter === String(d) ? '#FFFFFF' : IG.textSecondary,
              fontSize: '0.72rem', fontWeight: 800,
            }}
          >
            Dia {d}
          </button>
        ))}
      </div>

      {/* Container do Mapa Leaflet */}
      <div style={{
        backgroundColor: '#FFFFFF',
        border: `1px solid ${IG.border}`,
        borderRadius: 20,
        padding: 6,
        marginBottom: 14,
        boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
      }}>
        <div ref={mapContainerRef} style={{ width: '100%', height: 310, borderRadius: 15 }} />
      </div>

      {/* Lista rápida dos pontos mapeados */}
      {visibleItems.length === 0 ? (
        <div style={{
          padding: '18px', borderRadius: 16, backgroundColor: '#FFFFFF',
          border: `1px dashed ${IG.borderStrong}`, textAlign: 'center', color: IG.muted, fontSize: '0.78rem',
        }}>
          Nenhum ponto com coordenadas neste dia. Ao criar um local, adicione latitude/longitude ou use um roteiro-modelo!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {visibleItems.map((it, idx) => {
            const meta = CATEGORY_META[it.categoria] || CATEGORY_META.ponto_turistico;
            return (
              <div
                key={it.id}
                style={{
                  backgroundColor: '#FFFFFF', border: `1px solid ${IG.border}`,
                  borderRadius: 15, padding: '10px 12px',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span style={{
                    width: 26, height: 26, borderRadius: '50%', flexShrink: 0,
                    backgroundColor: meta.color, color: '#FFF',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '0.72rem', fontWeight: 900,
                  }}>
                    {idx + 1}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 800, color: IG.text, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {it.titulo}
                    </div>
                    <div style={{ fontSize: '0.68rem', color: IG.muted, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <MapPin size={10} /> Dia {it.dia} · {it.endereco || meta.label}
                    </div>
                  </div>
                </div>

                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${it.lat},${it.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    padding: '6px 9px', borderRadius: 9, backgroundColor: IG.blueSoft,
                    color: IG.blueDark, fontSize: '0.68rem', fontWeight: 800, textDecoration: 'none',
                    display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0,
                  }}
                >
                  Maps <ExternalLink size={11} />
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
