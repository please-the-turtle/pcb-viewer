export type Point = readonly [number, number];
export type BoardLayer = "F" | "B";
export type LayerView = BoardLayer | "FB";
export type FillRule = "nonzero" | "evenodd";

export interface BoundingBox {
  minx: number;
  miny: number;
  maxx: number;
  maxy: number;
}

export interface Drawing {
  type?: "segment" | "rect" | "circle" | "arc" | "curve" | "polygon";
  start?: Point;
  end?: Point;
  center?: Point;
  cpa?: Point;
  cpb?: Point;
  radius?: number;
  startangle?: number;
  endangle?: number;
  width?: number;
  filled?: boolean | 0 | 1;
  svgpath?: string;
  polygons?: Point[][];
  pos?: Point;
  angle?: number;
  text?: string;
  height?: number;
  thickness?: number;
  justify?: Point;
  attr?: string[];
  ref?: number;
  val?: number;
  fillrule?: FillRule;
}

export interface Pad {
  layers: BoardLayer[];
  pos: Point;
  size: Point;
  angle: number;
  shape: "rect" | "oval" | "circle" | "roundrect" | "chamfrect" | "custom";
  pin1?: number;
  svgpath?: string;
  polygons?: Point[][];
  radius?: number;
  chamfpos?: number;
  chamfratio?: number;
  type: "th" | "smd";
  drillshape?: "circle" | "oblong" | "rect";
  drillsize?: Point;
  offset?: Point;
  net?: string;
}

export interface FootprintDrawing {
  layer: BoardLayer;
  drawing: Drawing;
}

export interface Footprint {
  ref: string;
  center: Point;
  bbox: {
    pos: Point;
    angle: number;
    relpos: Point;
    size: Point;
  };
  pads: Pad[];
  drawings: FootprintDrawing[];
  layer: BoardLayer;
}

export interface Track {
  start: Point;
  end: Point;
  center?: Point;
  radius?: number;
  startangle?: number;
  endangle?: number;
  width: number;
  net?: string;
  drillsize?: number;
}

export interface Zone {
  svgpath?: string;
  fillrule?: FillRule;
  polygons?: Point[][];
  net?: string;
}

export interface FontCharacter {
  w: number;
  l: Point[][];
}

export interface BomData {
  both?: unknown[];
  F?: unknown[];
  B?: unknown[];
  skipped?: number[];
  fields?: Record<string, string[]>;
}

export interface PcbData {
  edges_bbox: BoundingBox;
  edges: Drawing[];
  drawings: {
    silkscreen: Record<BoardLayer, Drawing[]>;
    fabrication: Record<BoardLayer, Drawing[]>;
  };
  footprints: Footprint[];
  tracks?: Partial<Record<BoardLayer, Track[]>>;
  zones?: Partial<Record<BoardLayer, Zone[]>>;
  nets?: string[];
  metadata: {
    title: string;
    revision: string;
    company?: string;
    date?: string;
    variant?: string;
  };
  bom?: BomData;
  font_data?: Record<string, FontCharacter>;
}

export interface PcbColors {
  background: string;
  board: string;
  edge: string;
  padFront: string;
  padBack: string;
  padHole: string;
  silkFront: string;
  silkBack: string;
  fabrication: string;
  trackFront: string;
  trackBack: string;
  zoneFront: string;
  zoneBack: string;
  selected: string;
  highlighted: string;
  pin1: string;
}

export interface RendererOptions {
  layerView: LayerView;
  showPads: boolean;
  showTracks: boolean;
  showZones: boolean;
  showSilkscreen: boolean;
  showFabrication: boolean;
  showFootprintDrawings: boolean;
  showReferences: boolean;
  showValues: boolean;
  highlightPin1: "none" | "all" | "selected";
  redrawOnDrag: boolean;
  colors: Partial<PcbColors>;
  selectedFootprintId?: number | null;
  highlightedNet?: string | null;
}

export interface ViewportState {
  scale: number;
  x: number;
  y: number;
}
