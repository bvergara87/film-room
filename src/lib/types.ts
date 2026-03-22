export interface Clip {
  id: string;
  name: string;
  url: string;
  thumbnailUrl?: string;
  createdAt: string;
  analysis?: PlayAnalysis;
}

export interface PlayAnalysis {
  summary: string;
  formation: {
    offense: string;
    defense: string;
  };
  playType: string;
  keyPlayers: KeyPlayer[];
  result: string;
  yardage?: number;
  diagram: PlayDiagram;
}

export interface KeyPlayer {
  position: string;
  role: string;
  description: string;
}

export interface PlayDiagram {
  offensePlayers: DiagramPlayer[];
  defensePlayers: DiagramPlayer[];
  ballCarrierPath?: { x: number; y: number }[];
  routes?: Route[];
}

export interface DiagramPlayer {
  id: string;
  x: number;
  y: number;
  label: string;
  position: string;
}

export interface Route {
  playerId: string;
  path: { x: number; y: number }[];
  type: "run" | "pass" | "block";
}

export interface Project {
  id: string;
  name: string;
  clips: Clip[];
  createdAt: string;
}
