import type {
  BoardLayer,
  PcbColors,
  PcbData,
  RendererOptions,
  Track,
  Zone,
} from "../types";
import { Viewport } from "./Viewport";
import { GeometryRenderer } from "../renderers/GeometryRenderer";
import { TextRenderer } from "../renderers/TextRenderer";
import { FootprintRenderer } from "../renderers/FootprintRenderer";

const DEFAULT_COLORS: PcbColors = {
  background: "#18202a",
  board: "#25313d",
  edge: "#d8dee9",
  padFront: "#d6a34a",
  padBack: "#5ba6b8",
  padHole: "#18202a",
  silkFront: "#f0eee7",
  silkBack: "#a9c5d2",
  fabrication: "#8b98a5",
  trackFront: "#c58d42",
  trackBack: "#4b9eae",
  zoneFront: "rgba(190, 125, 43, .48)",
  zoneBack: "rgba(48, 142, 164, .42)",
  selected: "#ffcc55",
  highlighted: "#ff5d73",
  pin1: "#ffffff",
};

export const DEFAULT_RENDERER_OPTIONS: RendererOptions = {
  layerView: "FB",
  showPads: true,
  showTracks: true,
  showZones: true,
  showSilkscreen: true,
  showFabrication: false,
  showFootprintDrawings: true,
  showReferences: true,
  showValues: true,
  highlightPin1: "selected",
  redrawOnDrag: true,
  colors: {},
  selectedFootprintId: null,
  highlightedNet: null,
};

export class PcbRenderer {
  readonly viewport = new Viewport();
  private options: RendererOptions;
  private colors: PcbColors;
  private textRenderer: TextRenderer;
  private ctx: CanvasRenderingContext2D;
  private width = 1;
  private height = 1;

  private readonly canvas: HTMLCanvasElement;
  private data: PcbData;

  constructor(
    canvas: HTMLCanvasElement,
    data: PcbData,
    options: Partial<RendererOptions> = {},
  ) {
    this.canvas = canvas;
    this.data = data;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) throw new Error("CanvasRenderingContext2D is not available");
    this.ctx = ctx;
    this.options = { ...DEFAULT_RENDERER_OPTIONS, ...options };
    this.colors = { ...DEFAULT_COLORS, ...options.colors };
    this.textRenderer = new TextRenderer(data.font_data);
  }

  setData(data: PcbData): void {
    this.data = data;
    this.textRenderer = new TextRenderer(data.font_data);
  }

  setSize(width: number, height: number, dpr = 1): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setOptions(options: Partial<RendererOptions>): void {
    this.options = { ...this.options, ...options };
    this.colors = { ...DEFAULT_COLORS, ...this.options.colors };
  }

  fit(): void {
    this.viewport.fit(this.data.edges_bbox, this.width, this.height, 24);
  }

  render(): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = this.colors.background;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.restore();

    const view = this.viewport.current;
    ctx.save();
    ctx.setTransform(
      (window.devicePixelRatio || 1) * view.scale,
      0,
      0,
      (window.devicePixelRatio || 1) * view.scale,
      (window.devicePixelRatio || 1) * view.x,
      (window.devicePixelRatio || 1) * view.y,
    );

    this.drawEdges();

    const layers: BoardLayer[] =
      this.options.layerView === "FB" ? ["B", "F"] : [this.options.layerView];

    for (const layer of layers) this.drawLayer(layer);
    ctx.restore();
  }

  private drawEdges(): void {
    for (const drawing of this.data.edges ?? []) {
      if (drawing.text !== undefined)
        this.textRenderer.draw(this.ctx, drawing, this.colors.edge);
      else
        GeometryRenderer.draw(
          this.ctx,
          drawing,
          this.colors.edge,
          this.viewport.current.scale,
        );
    }
  }

  private drawLayer(layer: BoardLayer): void {
    const ctx = this.ctx;
    const isFront = layer === "F";

    if (this.options.showZones) {
      for (const zone of this.data.zones?.[layer] ?? [])
        this.drawZone(zone, layer);
    }

    if (this.options.showTracks) {
      for (const track of this.data.tracks?.[layer] ?? [])
        this.drawTrack(track, layer);
    }

    const footprints = new FootprintRenderer(
      ctx,
      this.colors,
      this.textRenderer,
    );
    this.data.footprints.forEach((footprint, id) => {
      footprints.draw(
        footprint,
        id,
        layer,
        this.viewport.current.scale,
        this.options,
      );
    });

    const drawings = this.data.drawings;
    if (this.options.showFabrication) {
      for (const item of drawings?.fabrication?.[layer] ?? [])
        this.drawDrawing(item, this.colors.fabrication);
    }
    if (this.options.showSilkscreen) {
      for (const item of drawings?.silkscreen?.[layer] ?? []) {
        if (!this.options.showReferences && item.ref) continue;
        if (!this.options.showValues && item.val) continue;
        this.drawDrawing(
          item,
          isFront ? this.colors.silkFront : this.colors.silkBack,
        );
      }
    }
  }

  private drawDrawing(item: import("../types").Drawing, color: string): void {
    if (item.text !== undefined) this.textRenderer.draw(this.ctx, item, color);
    else
      GeometryRenderer.draw(this.ctx, item, color, this.viewport.current.scale);
  }

  private drawZone(zone: Zone, layer: BoardLayer): void {
    const color =
      zone.net && zone.net === this.options.highlightedNet
        ? this.colors.highlighted
        : layer === "F"
          ? this.colors.zoneFront
          : this.colors.zoneBack;
    this.ctx.save();
    this.ctx.fillStyle = color;
    if (zone.svgpath)
      this.ctx.fill(new Path2D(zone.svgpath), zone.fillrule ?? "nonzero");
    else if (zone.polygons)
      GeometryRenderer.drawPolygons(
        this.ctx,
        zone.polygons,
        true,
        zone.fillrule ?? "evenodd",
      );
    this.ctx.restore();
  }

  private drawTrack(track: Track, layer: BoardLayer): void {
    const ctx = this.ctx;
    const highlighted = Boolean(
      this.options.highlightedNet && track.net === this.options.highlightedNet,
    );
    ctx.save();
    ctx.strokeStyle = highlighted
      ? this.colors.highlighted
      : layer === "F"
        ? this.colors.trackFront
        : this.colors.trackBack;
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = track.width;
    ctx.lineCap = "round";
    ctx.beginPath();
    if (track.center && track.radius !== undefined) {
      ctx.arc(
        track.center[0],
        track.center[1],
        track.radius,
        ((track.startangle ?? 0) * Math.PI) / 180,
        ((track.endangle ?? 360) * Math.PI) / 180,
      );
    } else {
      ctx.moveTo(...track.start);
      ctx.lineTo(...track.end);
    }
    ctx.stroke();
    if (track.drillsize) {
      ctx.beginPath();
      ctx.arc(
        track.start[0],
        track.start[1],
        track.drillsize / 2,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }

  hitTest(boardX: number, boardY: number, tolerancePx = 8): number[] {
    const tolerance = tolerancePx / this.viewport.current.scale;
    const hits: number[] = [];
    this.data.footprints.forEach((fp, id) => {
      const b = fp.bbox;
      const [rx, ry] = b.relpos;
      const [w, h] = b.size;
      const angle = (b.angle * Math.PI) / 180;
      const dx = boardX - b.pos[0];
      const dy = boardY - b.pos[1];
      const localX = dx * Math.cos(angle) + dy * Math.sin(angle);
      const localY = -dx * Math.sin(angle) + dy * Math.cos(angle);
      const left = rx,
        top = ry;
      if (
        localX >= left - tolerance &&
        localX <= left + w + tolerance &&
        localY >= top - tolerance &&
        localY <= top + h + tolerance
      ) {
        hits.push(id);
        return;
      }
      for (const pad of fp.pads ?? []) {
        const px = boardX - pad.pos[0],
          py = boardY - pad.pos[1];
        const a = (-pad.angle * Math.PI) / 180;
        const lx = px * Math.cos(a) - py * Math.sin(a);
        const ly = px * Math.sin(a) + py * Math.cos(a);
        if (
          Math.abs(lx) <= pad.size[0] / 2 + tolerance &&
          Math.abs(ly) <= pad.size[1] / 2 + tolerance
        ) {
          hits.push(id);
          break;
        }
      }
    });
    return hits;
  }

  destroy(): void {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }
}
