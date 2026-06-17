import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { GeoPosition, GeoStatus } from "../hooks/useGeoLocation";
import { Navigation, MapPin, Signal, WifiOff, ZoomIn, ZoomOut } from "lucide-react";

export interface PassengerStop {
  id: string;
  name: string;
  stop: string;
  boarded: boolean;
  lat: number;
  lng: number;
}

interface LiveMapProps {
  position: GeoPosition | null;
  status: GeoStatus;
  stops: PassengerStop[];
  fullHeight?: boolean;
}

export function buildStopPositions(
  base: GeoPosition,
  passengers: { id: string; name: string; stop: string; boarded: boolean }[]
): PassengerStop[] {
  const offsets: [number, number][] = [
    [0.004, 0.007],
    [0.009, 0.005],
    [0.013, 0.010],
    [0.017, 0.006],
    [0.021, 0.013],
    [0.026, 0.009],
    [0.030, 0.015],
    [0.033, 0.004],
  ];
  return passengers.map((p, i) => {
    const [dlat, dlng] = offsets[i % offsets.length];
    return { ...p, lat: base.lat + dlat, lng: base.lng + dlng };
  });
}

// ── Tile math ────────────────────────────────────────────────────────────────
const TILE_SIZE = 256;

function latLngToPixel(lat: number, lng: number, zoom: number) {
  const n = Math.pow(2, zoom) * TILE_SIZE;
  const x = ((lng + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
}

// ── Tile image (cached per URL) ───────────────────────────────────────────────
const tileCache = new Map<string, HTMLImageElement>();

function getTile(x: number, y: number, z: number): HTMLImageElement {
  const key = `${z}/${x}/${y}`;
  if (tileCache.has(key)) return tileCache.get(key)!;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
  tileCache.set(key, img);
  return img;
}

// ── Main canvas map ───────────────────────────────────────────────────────────
interface CanvasMapProps {
  center: { lat: number; lng: number };
  stops: PassengerStop[];
  driverHeading: number | null;
}

function CanvasMap({ center, stops, driverHeading }: CanvasMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(14);
  const offsetRef = useRef({ x: 0, y: 0 }); // pan offset in pixels
  const dragRef = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const prevCenterRef = useRef(center);

  // Re-center on driver when position changes significantly
  useEffect(() => {
    const prev = prevCenterRef.current;
    const dlat = Math.abs(center.lat - prev.lat);
    const dlng = Math.abs(center.lng - prev.lng);
    if (dlat > 0.0001 || dlng > 0.0001) {
      // Smoothly slide offset toward 0 instead of hard re-center
      offsetRef.current = { x: 0, y: 0 };
      prevCenterRef.current = center;
    }
  }, [center]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);

    const cp = latLngToPixel(center.lat, center.lng, zoom);
    const ox = offsetRef.current.x;
    const oy = offsetRef.current.y;

    // ── Draw tiles ────────────────────────────────────────────────────────────
    const tileCountX = Math.pow(2, zoom);
    const tileCountY = Math.pow(2, zoom);

    const firstTileX = Math.floor((cp.x - W / 2 - ox) / TILE_SIZE) - 1;
    const firstTileY = Math.floor((cp.y - H / 2 - oy) / TILE_SIZE) - 1;
    const lastTileX = Math.ceil((cp.x + W / 2 - ox) / TILE_SIZE) + 1;
    const lastTileY = Math.ceil((cp.y + H / 2 - oy) / TILE_SIZE) + 1;

    let pendingTiles = 0;
    for (let tx = firstTileX; tx <= lastTileX; tx++) {
      for (let ty = firstTileY; ty <= lastTileY; ty++) {
        const wrappedX = ((tx % tileCountX) + tileCountX) % tileCountX;
        const wrappedY = Math.max(0, Math.min(tileCountY - 1, ty));
        const img = getTile(wrappedX, wrappedY, zoom);
        const screenX = W / 2 + tx * TILE_SIZE - cp.x + ox;
        const screenY = H / 2 + ty * TILE_SIZE - cp.y + oy;
        if (img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, screenX, screenY, TILE_SIZE, TILE_SIZE);
        } else {
          ctx.fillStyle = "#e8ede9";
          ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
          if (!img.onload) {
            pendingTiles++;
            img.onload = () => { scheduleRedraw(); };
          }
        }
      }
    }

    // ── Helper: world → screen ────────────────────────────────────────────────
    const toScreen = (lat: number, lng: number) => {
      const p = latLngToPixel(lat, lng, zoom);
      return { sx: W / 2 + p.x - cp.x + ox, sy: H / 2 + p.y - cp.y + oy };
    };

    // ── Route polyline (dashed green, pending stops) ──────────────────────────
    const pending = stops.filter(s => !s.boarded);
    if (pending.length > 0) {
      const driverScreen = toScreen(center.lat, center.lng);
      ctx.beginPath();
      ctx.moveTo(driverScreen.sx, driverScreen.sy);
      for (const s of pending) {
        const { sx, sy } = toScreen(s.lat, s.lng);
        ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = "#00b14f";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // ── Stop markers ──────────────────────────────────────────────────────────
    stops.forEach((stop, i) => {
      const { sx, sy } = toScreen(stop.lat, stop.lng);
      const color = stop.boarded ? "#9ca3af" : "#00b14f";
      const bgColor = stop.boarded ? "#f3f4f6" : "#ecfdf5";

      // Pin body
      ctx.beginPath();
      ctx.arc(sx, sy - 14, 10, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = stop.boarded ? 0.6 : 1;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Pin tip
      ctx.beginPath();
      ctx.moveTo(sx - 5, sy - 8);
      ctx.lineTo(sx + 5, sy - 8);
      ctx.lineTo(sx, sy - 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = stop.boarded ? 0.6 : 1;
      ctx.fill();
      ctx.globalAlpha = 1;

      // Stop number
      ctx.fillStyle = bgColor;
      ctx.font = "bold 9px system-ui";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), sx, sy - 14);
    });

    // ── Driver bus marker ─────────────────────────────────────────────────────
    const { sx: dsx, sy: dsy } = toScreen(center.lat, center.lng);
    const angle = ((driverHeading ?? 45) * Math.PI) / 180;

    // Pulse ring
    ctx.beginPath();
    ctx.arc(dsx, dsy, 20, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(16,185,129,0.3)";
    ctx.lineWidth = 3;
    ctx.stroke();

    // White circle bg
    ctx.beginPath();
    ctx.arc(dsx, dsy, 14, 0, Math.PI * 2);
    ctx.fillStyle = "white";
    ctx.shadowColor = "rgba(16,185,129,0.4)";
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Direction arrow
    ctx.save();
    ctx.translate(dsx, dsy);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fillStyle = "#00b14f";
    ctx.fill();
    ctx.restore();

    // ── Attribution ───────────────────────────────────────────────────────────
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.font = "10px system-ui";
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText("© OpenStreetMap", W - 4, H - 4);
  }, [center, zoom, stops, driverHeading]);

  const scheduleRedraw = useCallback(() => {
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    animFrameRef.current = requestAnimationFrame(draw);
  }, [draw]);

  useEffect(() => {
    scheduleRedraw();
  }, [scheduleRedraw]);

  // Resize observer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(entries => {
      const entry = entries[0];
      canvas.width = entry.contentRect.width;
      canvas.height = entry.contentRect.height;
      scheduleRedraw();
    });
    ro.observe(canvas.parentElement!);
    return () => ro.disconnect();
  }, [scheduleRedraw]);

  // Drag to pan
  const onMouseDown = (e: React.MouseEvent) => {
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      ox: offsetRef.current.x,
      oy: offsetRef.current.y,
    };
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current) return;
    offsetRef.current = {
      x: dragRef.current.ox + (e.clientX - dragRef.current.startX),
      y: dragRef.current.oy + (e.clientY - dragRef.current.startY),
    };
    scheduleRedraw();
  };
  const onMouseUp = () => { dragRef.current = null; };

  // Touch pan
  const touchStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, ox: offsetRef.current.x, oy: offsetRef.current.y };
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const t = e.touches[0];
    offsetRef.current = {
      x: touchStartRef.current.ox + (t.clientX - touchStartRef.current.x),
      y: touchStartRef.current.oy + (t.clientY - touchStartRef.current.y),
    };
    scheduleRedraw();
  };

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        style={{ width: "100%", height: "100%", cursor: "grab", display: "block" }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={() => { touchStartRef.current = null; }}
      />
      {/* Zoom controls */}
      <div className="absolute top-2 right-2 flex flex-col gap-1">
        <button
          onClick={() => { setZoom(z => Math.min(18, z + 1)); offsetRef.current = { x: 0, y: 0 }; }}
          className="w-7 h-7 rounded bg-white shadow border border-gray-200 flex items-center justify-center hover:bg-gray-50 text-gray-700"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => { setZoom(z => Math.max(10, z - 1)); offsetRef.current = { x: 0, y: 0 }; }}
          className="w-7 h-7 rounded bg-white shadow border border-gray-200 flex items-center justify-center hover:bg-gray-50 text-gray-700"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
      </div>
      {/* Re-center button */}
      <button
        onClick={() => { offsetRef.current = { x: 0, y: 0 }; scheduleRedraw(); }}
        className="absolute bottom-7 right-2 w-7 h-7 rounded bg-white shadow border border-gray-200 flex items-center justify-center hover:bg-gray-50"
        title="Re-center on driver"
      >
        <Navigation className="w-3.5 h-3.5 text-primary" />
      </button>
    </div>
  );
}

// ── Status badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: GeoStatus }) {
  const configs: Record<GeoStatus, { label: string; color: string; icon: React.ReactNode }> = {
    idle:      { label: "Initializing",    color: "bg-muted text-muted-foreground",    icon: <Signal className="w-3 h-3" /> },
    acquiring: { label: "Acquiring GPS…",  color: "bg-yellow-100 text-yellow-700",     icon: <Signal className="w-3 h-3" /> },
    active:    { label: "GPS Live",        color: "bg-emerald-100 text-emerald-700",   icon: <Navigation className="w-3 h-3" /> },
    simulated: { label: "Demo Mode",       color: "bg-blue-100 text-blue-700",         icon: <MapPin className="w-3 h-3" /> },
    denied:    { label: "GPS Denied",      color: "bg-amber-100 text-amber-700",       icon: <WifiOff className="w-3 h-3" /> },
    error:     { label: "GPS Error",       color: "bg-red-100 text-red-700",           icon: <WifiOff className="w-3 h-3" /> },
  };
  const { label, color, icon } = configs[status];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${color}`}>
      {icon}{label}
    </span>
  );
}

// ── Public component ──────────────────────────────────────────────────────────
export function LiveMap({ position, status, stops, fullHeight }: LiveMapProps) {
  const center = position
    ? { lat: position.lat, lng: position.lng }
    : { lat: 41.8827, lng: -87.6233 };

  if (fullHeight) {
    // Full-height mode: just the canvas, no chrome — used on MapPage
    return (
      <div className="relative w-full h-full">
        {!position ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/40 gap-3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-muted-foreground">Acquiring GPS signal…</p>
          </div>
        ) : (
          <CanvasMap center={center} stops={stops} driverHeading={position.heading} />
        )}
        {/* Status badge overlay */}
        <div className="absolute top-3 left-3 z-10 pointer-events-none">
          <StatusBadge status={status} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-1">
        <span className="text-sm font-medium text-foreground flex items-center gap-1.5">
          <Navigation className="w-4 h-4 text-primary" />
          Live Route Map
        </span>
        <StatusBadge status={status} />
      </div>

      <div
        className="relative rounded-xl overflow-hidden border border-primary/20 shadow-lg shadow-primary/10"
        style={{ height: 320 }}
      >
        {!position ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/40 gap-3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-muted-foreground">Acquiring GPS signal…</p>
          </div>
        ) : (
          <CanvasMap
            center={center}
            stops={stops}
            driverHeading={position.heading}
          />
        )}
      </div>

      <div className="flex items-center gap-4 px-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-primary inline-block" />
          Driver
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-primary/80 inline-block" />
          Pending stop
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-gray-400 inline-block" />
          Boarded
        </span>
        <span className="flex items-center gap-1.5 ml-auto">
          <span className="inline-block w-5 border-t-2 border-dashed border-primary/70" />
          Route ahead
        </span>
      </div>
    </div>
  );
}
