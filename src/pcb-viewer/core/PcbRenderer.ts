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

// Оставляем оригинальные цвета без изменений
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
  private currentRenderData: PcbData;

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
    this.currentRenderData = data;
  }

  setData(data: PcbData): void {
    this.data = data;
    this.currentRenderData = data;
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

  // В PcbRenderer.ts замените логику render() и drawLayer()

  render(): void {
    const ctx = this.ctx;

    // Очистка фона
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = this.colors.background;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.restore();

    const isFlipView = this.options.layerView === "B";
    this.currentRenderData = this.data; // Данные не трансформируем!

    const view = this.viewport.current;
    ctx.save();

    // Базовая трансформация viewport
    ctx.setTransform(
      (window.devicePixelRatio || 1) * view.scale,
      0,
      0,
      (window.devicePixelRatio || 1) * view.scale,
      (window.devicePixelRatio || 1) * view.x,
      (window.devicePixelRatio || 1) * view.y,
    );

    // ДЛЯ B-СЛОЯ: применяем глобальное зеркалирование canvas (как в IBOM)
    if (isFlipView) {
      const centerX =
        (this.data.edges_bbox.minx + this.data.edges_bbox.maxx) / 2;
      ctx.translate(centerX * 2, 0);
      ctx.scale(-1, 1);
    }

    // Передаем isFlipView в drawEdges
    this.drawEdges(this.currentRenderData, isFlipView);

    const layers: BoardLayer[] = isFlipView
      ? ["B"]
      : this.options.layerView === "FB"
        ? ["B", "F"]
        : [this.options.layerView];

    for (const layer of layers) {
      this.drawLayer(layer, this.currentRenderData, isFlipView);
    }

    ctx.restore();
  }

  private drawLayer(
    layer: BoardLayer,
    data: PcbData,
    isFlipView: boolean,
  ): void {
    const ctx = this.ctx;
    const isFront = layer === "F";

    const activeColors = isFlipView
      ? {
          ...this.colors,
          padBack: this.colors.padFront,
          silkBack: this.colors.silkFront,
          trackBack: this.colors.trackFront,
          zoneBack: this.colors.zoneFront,
        }
      : this.colors;

    if (this.options.showZones) {
      for (const zone of data.zones?.[layer] ?? [])
        this.drawZone(zone, layer, activeColors);
    }

    if (this.options.showTracks) {
      for (const track of data.tracks?.[layer] ?? [])
        this.drawTrack(track, layer, activeColors);
    }

    const footprints = new FootprintRenderer(
      ctx,
      activeColors,
      this.textRenderer,
    );
    data.footprints.forEach((footprint, id) => {
      if (footprint.layer === layer) {
        footprints.draw(
          footprint,
          id,
          layer,
          this.viewport.current.scale,
          this.options,
        );
      }
    });

    const drawings = data.drawings;
    if (this.options.showFabrication) {
      for (const item of drawings?.fabrication?.[layer] ?? [])
        this.drawDrawing(item, activeColors.fabrication, isFlipView);
    }

    if (this.options.showSilkscreen) {
      for (const item of drawings?.silkscreen?.[layer] ?? []) {
        if (!this.options.showReferences && item.ref) continue;
        if (!this.options.showValues && item.val) continue;
        const silkColor = isFlipView
          ? activeColors.silkFront
          : isFront
            ? activeColors.silkFront
            : activeColors.silkBack;
        this.drawDrawing(item, silkColor, isFlipView);
      }
    }
  }

  private drawDrawing(
    item: import("../types").Drawing,
    color: string,
    isFlipView: boolean,
  ): void {
    if (item.text !== undefined) {
      // Передаем флаг isFlipView в TextRenderer
      this.textRenderer.draw(this.ctx, item, color, isFlipView);
    } else {
      GeometryRenderer.draw(this.ctx, item, color, this.viewport.current.scale);
    }
  }

  private drawEdges(data: PcbData, isFlipView: boolean): void {
    for (const drawing of data.edges ?? []) {
      if (drawing.text !== undefined)
        this.textRenderer.draw(this.ctx, drawing, this.colors.edge, isFlipView);
      else
        GeometryRenderer.draw(
          this.ctx,
          drawing,
          this.colors.edge,
          this.viewport.current.scale,
        );
    }
  }

  private drawZone(zone: Zone, layer: BoardLayer, colors: PcbColors): void {
    const color =
      zone.net && zone.net === this.options.highlightedNet
        ? colors.highlighted
        : layer === "F"
          ? colors.zoneFront
          : colors.zoneBack;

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

  private drawTrack(track: Track, layer: BoardLayer, colors: PcbColors): void {
    const ctx = this.ctx;
    const highlighted = Boolean(
      this.options.highlightedNet && track.net === this.options.highlightedNet,
    );
    ctx.save();
    ctx.strokeStyle = highlighted
      ? colors.highlighted
      : layer === "F"
        ? colors.trackFront
        : colors.trackBack;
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
    const data = this.currentRenderData;
    const tolerance = tolerancePx / this.viewport.current.scale;
    const hits: number[] = [];

    const isFlipView = this.options.layerView === "B";
    const centerX = (this.data.edges_bbox.minx + this.data.edges_bbox.maxx) / 2;

    // Инвертируем координаты клика для Flip View
    const testX = isFlipView ? centerX * 2 - boardX : boardX;
    const testY = boardY;

    // Определяем текущий активный слой для фильтрации
    // Если FB, то проверяем оба слоя, иначе только выбранный
    const currentLayers: BoardLayer[] =
      this.options.layerView === "FB"
        ? ["F", "B"]
        : [this.options.layerView as BoardLayer];

    data.footprints.forEach((fp, id) => {
      // Проверяем, виден ли футпринт на текущем слое/слоях
      if (!currentLayers.includes(fp.layer)) return;

      const b = fp.bbox;
      const [rx, ry] = b.relpos;
      const [w, h] = b.size;
      const angle = (b.angle * Math.PI) / 180;

      const dx = testX - b.pos[0];
      const dy = testY - b.pos[1];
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

      // Проверка попадания в пэды
      for (const pad of fp.pads ?? []) {
        // Проверяем, что пэд виден на хотя бы одном из текущих слоев
        const isPadVisible = pad.layers?.some((layer) =>
          currentLayers.includes(layer),
        );
        if (!isPadVisible) continue;

        const px = testX - pad.pos[0],
          py = testY - pad.pos[1];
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
