import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./components/ui/card";
import { Input } from "./components/ui/input";
import { Label } from "./components/ui/label";
import { Button } from "./components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "./components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from "./components/ui/alert-dialog";
import { Badge } from "./components/ui/badge";
import { DriverProfile } from "./components/DriverProfile";
import { ActiveTurn, Passenger } from "./components/ActiveTurn";
import { CompletedTurnDetails } from "./components/CompletedTurnDetails";
import { MapPage } from "./components/MapPage";
import { Bus, Clock, User, Play, CheckCircle } from "lucide-react";
import { motion } from "motion/react";

interface Turn {
  id: string;
  time: string;
  status: "pending" | "active" | "completed";
}

const INITIAL_PASSENGERS: Passenger[] = [
  { id: "1", name: "John Smith",    stop: "Main Street",       boarded: false },
  { id: "2", name: "Sarah Johnson", stop: "Park Avenue",       boarded: false },
  { id: "3", name: "Michael Brown", stop: "Central Station",   boarded: false },
  { id: "4", name: "Emily Davis",   stop: "Market Square",     boarded: false },
  { id: "5", name: "David Wilson",  stop: "University Campus", boarded: false },
  { id: "6", name: "Lisa Anderson", stop: "Shopping Mall",     boarded: false },
];

export default function App() {
  const [busNo, setBusNo] = useState("BUS-4521");
  const [busRoute, setBusRoute] = useState("Route 42 - Downtown Express");
  const [activeTurn, setActiveTurn] = useState<string | null>(null);
  const [viewingCompletedTurn, setViewingCompletedTurn] = useState<string | null>(null);
  const [showMapPage, setShowMapPage] = useState(false);
  const [passengers, setPassengers] = useState<Passenger[]>(INITIAL_PASSENGERS);
  const [turns, setTurns] = useState<Turn[]>([
    { id: "1", time: "6:00 - 10:00",   status: "completed" },
    { id: "2", time: "10:30 - 14:30",  status: "pending" },
    { id: "3", time: "15:00 - 19:00",  status: "pending" },
    { id: "4", time: "19:30 - 23:00",  status: "pending" },
  ]);
  const [errorDialog, setErrorDialog] = useState<{ open: boolean; message: string }>({ open: false, message: "" });

  const driverData = {
    name: "James Anderson",
    id: "DRV-2024-1523",
    phone: "+1 (555) 123-4567",
    email: "james.anderson@buscompany.com",
    address: "123 Oak Street, Springfield, IL 62701",
    licenseNumber: "CDL-A-987654321",
    experience: "8 years",
    rating: 4.8,
    totalTrips: 1247,
  };

  const canStartTurn = (turnId: string): { canStart: boolean; errorMessage?: string } => {
    const turnIndex = turns.findIndex(t => t.id === turnId);

    for (let i = 0; i < turnIndex; i++) {
      if (turns[i].status !== "completed") {
        const incompleteTurn = turns[i];
        return {
          canStart: false,
          errorMessage: `You must complete the "${incompleteTurn.time}" journey before starting this one.`,
        };
      }
    }

    return { canStart: true };
  };

  const startTurn = (turnId: string) => {
    const validation = canStartTurn(turnId);

    if (!validation.canStart) {
      setErrorDialog({ open: true, message: validation.errorMessage || "Cannot start this turn" });
      return;
    }

    setActiveTurn(turnId);
    setViewingCompletedTurn(null);
    setPassengers(INITIAL_PASSENGERS);
    setTurns(prev => prev.map(t => t.id === turnId ? { ...t, status: "active" } : t));
  };

  const endTurn = () => {
    if (activeTurn) {
      setTurns(prev => prev.map(t => t.id === activeTurn ? { ...t, status: "completed" } : t));
      setActiveTurn(null);
      setShowMapPage(false);
    }
  };

  const viewCompletedTurn = (turnId: string) => {
    setViewingCompletedTurn(turnId);
  };

  const backToActiveTurn = () => {
    setViewingCompletedTurn(null);
  };

  const togglePassenger = (id: string) => {
    setPassengers(prev => prev.map(p => p.id === id ? { ...p, boarded: !p.boarded } : p));
  };

  const getStatusColor = (status: Turn["status"]) => {
    switch (status) {
      case "active":    return "bg-gradient-to-r from-primary to-primary/90 text-primary-foreground shadow-md shadow-primary/30";
      case "completed": return "bg-primary/15 text-primary border-primary/30 shadow-sm";
      case "pending":   return "bg-muted text-muted-foreground border-border";
    }
  };

  // ── Map page — full-screen takeover ──────────────────────────────────────────
  if (showMapPage && activeTurn) {
    return (
      <MapPage
        turnTime={turns.find(t => t.id === activeTurn)?.time || ""}
        passengers={passengers}
        onBack={() => setShowMapPage(false)}
      />
    );
  }

  // ── Main dashboard ────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-white p-6 relative overflow-hidden">

      <div className="max-w-7xl mx-auto space-y-6 relative z-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-primary via-primary to-primary/70 bg-clip-text text-transparent drop-shadow-sm">
              Driver Home
            </h1>
            <p className="text-muted-foreground mt-1">Manage your bus turns and schedule</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2 border-primary/40 hover:border-primary hover:bg-primary/10 hover:shadow-lg hover:shadow-primary/20 transition-all text-primary">
                <User className="w-4 h-4" />
                Profile
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" aria-describedby={undefined}>
              <DialogHeader>
                <DialogTitle>Driver Profile</DialogTitle>
              </DialogHeader>
              <DriverProfile driverData={driverData} />
            </DialogContent>
          </Dialog>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left — Bus info & schedule */}
          <div className="space-y-6">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
              <Card className="border-primary/30 shadow-xl shadow-primary/10 border-l-4 border-l-primary">
                <CardHeader className="bg-gradient-to-r from-primary/15 to-primary/10 border-b border-primary/20">
                  <CardTitle className="flex items-center gap-2 text-primary">
                    <Bus className="w-5 h-5 text-primary drop-shadow-sm" />
                    Bus Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="busNo" className="text-primary">Bus Number</Label>
                    <Input
                      id="busNo"
                      value={busNo}
                      onChange={e => setBusNo(e.target.value)}
                      className="bg-input-background border-primary/30 focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="busRoute" className="text-primary">Bus Route</Label>
                    <Input
                      id="busRoute"
                      value={busRoute}
                      onChange={e => setBusRoute(e.target.value)}
                      className="bg-input-background border-primary/30 focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
              <Card className="border-primary/30 shadow-xl shadow-primary/10 border-l-4 border-l-primary">
                <CardHeader className="bg-gradient-to-r from-primary/15 to-primary/10 border-b border-primary/20">
                  <CardTitle className="flex items-center gap-2 text-primary">
                    <Clock className="w-5 h-5 text-primary drop-shadow-sm" />
                    Bus Turn Schedule
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    {turns.map((turn, index) => (
                      <motion.div
                        key={turn.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 + index * 0.1 }}
                        className={`p-4 rounded-lg border transition-all ${
                          turn.status === "active"
                            ? "border-primary bg-gradient-to-r from-primary/10 to-primary/5 shadow-lg shadow-primary/20"
                            : turn.status === "completed"
                            ? "border-border hover:border-primary/40 hover:shadow-md cursor-pointer"
                            : "border-border hover:border-primary/40 hover:shadow-md"
                        }`}
                        onClick={() => {
                          if (turn.status === "completed") {
                            viewCompletedTurn(turn.id);
                          }
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Clock className="w-5 h-5 text-primary drop-shadow-sm" />
                            <span className="font-medium">{turn.time}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge className={getStatusColor(turn.status)}>
                              {turn.status === "active"    && <Play className="w-3 h-3 mr-1" />}
                              {turn.status === "completed" && <CheckCircle className="w-3 h-3 mr-1" />}
                              {turn.status.charAt(0).toUpperCase() + turn.status.slice(1)}
                            </Badge>
                            {turn.status === "pending" && (
                              <Button
                                size="sm"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startTurn(turn.id);
                                }}
                                disabled={activeTurn !== null}
                                className="bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-md shadow-primary/30 hover:shadow-lg hover:shadow-primary/40 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Start Turn
                              </Button>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Right — Active turn / completed / empty */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
            {viewingCompletedTurn ? (
              <CompletedTurnDetails
                turnTime={turns.find(t => t.id === viewingCompletedTurn)?.time || ""}
                onBack={backToActiveTurn}
              />
            ) : activeTurn ? (
              <ActiveTurn
                turnTime={turns.find(t => t.id === activeTurn)?.time || ""}
                passengers={passengers}
                onEndTurn={endTurn}
                onOpenMap={() => setShowMapPage(true)}
                onPassengerToggle={togglePassenger}
              />
            ) : (
              <Card className="border-dashed border-2 border-primary/30 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent shadow-lg shadow-primary/10">
                <CardContent className="flex flex-col items-center justify-center h-full min-h-[500px] text-center">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center mb-4 shadow-lg shadow-primary/20">
                    <Clock className="w-10 h-10 text-primary drop-shadow-sm" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">No Active Turn</h3>
                  <p className="text-muted-foreground max-w-sm">
                    Start a turn from your schedule to begin tracking passengers and manage your route. Click on completed turns to view journey details.
                  </p>
                </CardContent>
              </Card>
            )}
          </motion.div>
        </div>
      </div>

      <AlertDialog open={errorDialog.open} onOpenChange={(open) => setErrorDialog({ ...errorDialog, open })}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cannot Start Turn</AlertDialogTitle>
            <AlertDialogDescription>
              {errorDialog.message}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex justify-end">
            <AlertDialogAction onClick={() => setErrorDialog({ ...errorDialog, open: false })}>
              OK
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
