import type {
  BoardLayer,
  Footprint,
  PcbColors,
  RendererOptions,
} from "../types";
import { GeometryRenderer } from "./GeometryRenderer";
import { PadRenderer } from "./PadRenderer";
import { TextRenderer } from "./TextRenderer";

export class FootprintRenderer {
  private readonly pads = new PadRenderer();
  private readonly ctx: CanvasRenderingContext2D;
  private readonly colors: PcbColors;
  private readonly text: TextRenderer;

  constructor(
    ctx: CanvasRenderingContext2D,
    colors: PcbColors,
    text: TextRenderer,
  ) {
    this.ctx = ctx;
    this.colors = colors;
    this.text = text;
  }

  draw(
    footprint: Footprint,
    id: number,
    layer: BoardLayer,
    scale: number,
    options: RendererOptions,
  ): void {
    const selected = options.selectedFootprintId === id;
    const highlight = selected ? this.colors.selected : undefined;

    if (options.showFootprintDrawings) {
      for (const entry of footprint.drawings ?? []) {
        if (entry.layer !== layer) continue;
        GeometryRenderer.draw(
          this.ctx,
          entry.drawing,
          highlight ??
            (layer === "F" ? this.colors.silkFront : this.colors.silkBack),
          scale,
        );
      }
    }

    if (options.showPads) {
      for (const pad of footprint.pads ?? []) {
        if (!pad.layers?.includes(layer)) continue;
        const netHighlighted = Boolean(
          options.highlightedNet && pad.net === options.highlightedNet,
        );
        const color =
          highlight ??
          (netHighlighted
            ? this.colors.highlighted
            : layer === "F"
              ? this.colors.padFront
              : this.colors.padBack);
        this.pads.draw(this.ctx, pad, color, this.colors.padHole);

        if (
          pad.pin1 &&
          (options.highlightPin1 === "all" ||
            (options.highlightPin1 === "selected" && selected))
        ) {
          this.ctx.save();
          this.ctx.strokeStyle = this.colors.pin1;
          this.ctx.lineWidth = 0.12;
          this.ctx.beginPath();
          this.ctx.arc(
            pad.pos[0],
            pad.pos[1],
            Math.max(pad.size[0], pad.size[1]) * 0.62,
            0,
            Math.PI * 2,
          );
          this.ctx.stroke();
          this.ctx.restore();
        }
      }
    }

    // Footprint reference/value strings are represented in the shared drawing arrays
    // in the upstream pcbdata format, not synthesized here.
    void this.text;
  }
}
