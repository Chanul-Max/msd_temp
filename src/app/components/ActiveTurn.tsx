import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Checkbox } from "./ui/checkbox";
import { ScrollArea } from "./ui/scroll-area";
import { Badge } from "./ui/badge";
import { Users, MapPin, Clock, CheckCircle2, Navigation } from "lucide-react";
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
        {/* Progress bar */}
        <div>
          <div className="flex items-center justify-between text-sm text-muted-foreground mb-2">
            <span>Progress</span>
            <span>{Math.round((boardedCount / totalCount) * 100)}%</span>
          </div>
          <div className="h-2 bg-muted rounded-full overflow-hidden shadow-inner">
            <motion.div
              className="h-full bg-gradient-to-r from-primary to-primary/80 shadow-lg shadow-primary/50"
              initial={{ width: 0 }}
              animate={{ width: `${(boardedCount / totalCount) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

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

        {/* Passenger list */}
        <ScrollArea className="h-[340px] pr-4">
          <div className="space-y-3">
            {passengers.map((passenger, index) => (
              <motion.div
                key={passenger.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`flex items-center gap-3 p-4 rounded-lg border transition-all ${
                  passenger.boarded
                    ? "bg-primary/10 border-primary/40 shadow-md shadow-primary/10"
                    : "bg-card border-border hover:border-primary/30 hover:shadow-md hover:shadow-primary/5"
                }`}
              >
                <Checkbox
                  checked={passenger.boarded}
                  onCheckedChange={() => onPassengerToggle(passenger.id)}
                  className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                />
                <div className="flex-1">
                  <p className={`font-medium ${passenger.boarded ? "line-through text-muted-foreground" : ""}`}>
                    {passenger.name}
                  </p>
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {passenger.stop}
                  </p>
                </div>
                {passenger.boarded ? (
                  <CheckCircle2 className="w-5 h-5 text-primary" />
                ) : (
                  <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                    Stop {index + 1}
                  </span>
                )}
              </motion.div>
            ))}
          </div>
        </ScrollArea>

        <Button
          onClick={onEndTurn}
          className="w-full bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-lg shadow-primary/30 hover:shadow-xl hover:shadow-primary/40 transition-all"
          size="lg"
        >
          End Turn
        </Button>
      </CardContent>
    </Card>
  );
}
