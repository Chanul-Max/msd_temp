import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { Users, Clock, Navigation } from "lucide-react";
import { motion } from "motion/react";

export interface Passenger {
  id: string;
  name: string;
  stop: string;
  boarded: boolean;
}

interface ActiveTurnProps {
  turnTime: string;
  passengers: Passenger[];
  onEndTurn: () => void;
  onOpenMap: () => void;
  onPassengerToggle: (id: string) => void;
}

export function ActiveTurn({ turnTime, passengers, onEndTurn, onOpenMap, onPassengerToggle }: ActiveTurnProps) {
  const boardedCount = passengers.filter(p => p.boarded).length;
  const totalCount = passengers.length;

  return (
    <Card className="w-full max-w-2xl mx-auto border-primary/30 shadow-2xl shadow-primary/20 border-t-4 border-t-primary">
      <CardHeader className="bg-gradient-to-r from-primary via-primary to-primary/90 text-primary-foreground shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-2xl flex items-center gap-2">
              <Users className="w-6 h-6" />
              Active Turn
            </CardTitle>
            <CardDescription className="text-primary-foreground/80 flex items-center gap-2 mt-1">
              <Clock className="w-4 h-4" />
              {turnTime}
            </CardDescription>
          </div>
          <Badge variant="secondary" className="bg-white text-primary border-none shadow-md">
            {boardedCount}/{totalCount} Boarded
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-6 space-y-5">
        {/* GPS Tracking CTA */}
        <button
          onClick={onOpenMap}
          className="w-full flex items-center justify-between p-4 rounded-xl border-2 border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 hover:border-primary/60 transition-all group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center group-hover:bg-primary/25 transition-colors">
              <Navigation className="w-5 h-5 text-primary" />
            </div>
            <div className="text-left">
              <p className="font-semibold text-primary text-sm">Live GPS Tracking</p>
              <p className="text-xs text-muted-foreground">View route map &amp; passenger stops</p>
            </div>
          </div>
          <div className="flex items-center gap-1 text-xs font-medium text-primary bg-primary/10 px-3 py-1 rounded-full group-hover:bg-primary/20 transition-colors">
            Open map →
          </div>
        </button>

        {/* Passengers Subtitle */}
        <h4 className="text-lg font-bold text-gray-900 mt-4">Passengers</h4>

        {/* Passenger list */}
        <ScrollArea className="h-[340px] pr-4">
          <div className="space-y-3">
            {passengers.map((passenger, index) => (
              <motion.div
                key={passenger.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="bg-white border border-gray-200 rounded-lg p-4"
              >
                <p className="font-bold text-gray-900">
                  {passenger.name}
                </p>
              </motion.div>
            ))}
          </div>
        </ScrollArea>

        <Button
          onClick={onEndTurn}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-md transition-all"
          size="lg"
        >
          End Turn
        </Button>
      </CardContent>
    </Card>
  );
}
