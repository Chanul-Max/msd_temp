import { useMemo } from "react";
import { ArrowLeft, Navigation, Clock, Users } from "lucide-react";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { LiveMap, buildStopPositions } from "./LiveMap";
import { useGeoLocation } from "../hooks/useGeoLocation";
import { motion } from "motion/react";

interface Passenger {
  id: string;
  name: string;
  stop: string;
  boarded: boolean;
}

interface MapPageProps {
  turnTime: string;
  passengers: Passenger[];
  onBack: () => void;
}

export function MapPage({ turnTime, passengers, onBack }: MapPageProps) {
  const { position, status } = useGeoLocation();

  const stops = useMemo(() => {
    const base = position ?? { lat: 41.8827, lng: -87.6233, accuracy: 10, heading: 45, speed: 8 };
    return buildStopPositions(base, passengers);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position?.lat.toFixed(3), position?.lng.toFixed(3), passengers]);

  const boardedCount = passengers.filter(p => p.boarded).length;
  const pendingCount = passengers.length - boardedCount;

  return (
    <motion.div
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 40 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="min-h-screen bg-gradient-to-br from-primary/20 via-primary/12 to-primary/8 flex flex-col relative overflow-hidden"
    >
      {/* Background blobs */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_30%,rgba(16,185,129,0.15),transparent_50%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_70%,rgba(16,185,129,0.10),transparent_50%)] pointer-events-none" />

      {/* Header */}
      <div className="relative z-10 flex items-center gap-4 px-4 pt-4 pb-3 bg-background/70 backdrop-blur-sm border-b border-primary/15 shadow-sm">
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="rounded-full hover:bg-primary/10 text-primary"
        >
          <ArrowLeft className="w-5 h-5" />
        </Button>

        <div className="flex-1 min-w-0">
          <h1 className="text-lg font-bold text-primary leading-tight">Live GPS Tracking</h1>
          <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
            <Clock className="w-3 h-3 flex-shrink-0" />
            {turnTime}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <Badge className="bg-primary/15 text-primary border-primary/30 text-xs gap-1">
            <Users className="w-3 h-3" />
            {boardedCount}/{passengers.length}
          </Badge>
          {pendingCount > 0 && (
            <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-xs">
              {pendingCount} pending
            </Badge>
          )}
        </div>
      </div>

      {/* Map — fills remaining height */}
      <div className="relative z-10 flex-1 flex flex-col p-4 gap-4 min-h-0">
        <div className="flex-1 min-h-0 rounded-2xl overflow-hidden border border-primary/20 shadow-xl shadow-primary/10">
          <LiveMap position={position} status={status} stops={stops} fullHeight />
        </div>

        {/* Stop list summary at the bottom */}
        <div className="bg-background/80 backdrop-blur-sm rounded-xl border border-primary/15 shadow-md p-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1.5">
            <Navigation className="w-3 h-3 text-primary" />
            Route stops
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {stops.map((stop, i) => (
              <div
                key={stop.id}
                className={`flex-shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                  stop.boarded
                    ? "bg-muted text-muted-foreground border-border line-through"
                    : "bg-primary/10 text-primary border-primary/30"
                }`}
              >
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  stop.boarded ? "bg-gray-300 text-gray-500" : "bg-primary text-white"
                }`}>
                  {i + 1}
                </span>
                {stop.stop}
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
