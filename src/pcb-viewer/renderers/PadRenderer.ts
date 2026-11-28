import type { Pad } from "../types";

const rad = (d: number) => d * Math.PI / 180;

export class PadRenderer {
  draw(ctx: CanvasRenderingContext2D, pad: Pad, color: string, holeColor: string): void {
    ctx.save();
    ctx.translate(...pad.pos);
    ctx.rotate(rad(pad.angle));
    if (pad.offset) ctx.translate(...pad.offset);

    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    const [w, h] = pad.size;

    if (pad.svgpath) {
      ctx.fill(new Path2D(pad.svgpath));
    } else if (pad.polygons) {
      this.drawPolygons(ctx, pad.polygons);
    } else {
      ctx.beginPath();
      switch (pad.shape) {
        case "circle":
          ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
          break;
        case "oval":
          ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
          break;
        case "roundrect": {
          const r = Math.min(pad.radius ?? Math.min(w, h) * 0.25, w / 2, h / 2);
          ctx.roundRect(-w / 2, -h / 2, w, h, r);
          break;
        }
        case "chamfrect":
          this.chamferedRect(ctx, w, h, pad.chamfpos ?? 15, Math.min(w, h) * (pad.chamfratio ?? 0.2));
          break;
        default:
          ctx.rect(-w / 2, -h / 2, w, h);
      }
      ctx.fill();
    }

    if (pad.type === "th" && pad.drillsize) {
      ctx.fillStyle = holeColor;
      const [dw, dh] = pad.drillsize;
      ctx.beginPath();
      switch (pad.drillshape ?? "circle") {
        case "rect":
          ctx.rect(-dw / 2, -dh / 2, dw, dh);
          break;
        case "oblong":
          ctx.ellipse(0, 0, dw / 2, dh / 2, 0, 0, Math.PI * 2);
          break;
        default:
          ctx.arc(0, 0, dw / 2, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  private drawPolygons(ctx: CanvasRenderingContext2D, polygons: readonly (readonly (readonly [number, number])[])[]): void {
    ctx.beginPath();
    for (const polygon of polygons) {
      if (polygon.length < 2) continue;
      ctx.moveTo(polygon[0][0], polygon[0][1]);
      for (let i = 1; i < polygon.length; i++) ctx.lineTo(polygon[i][0], polygon[i][1]);
      ctx.closePath();
    }
    ctx.fill("evenodd");
  }

  private chamferedRect(ctx: CanvasRenderingContext2D, w: number, h: number, mask: number, c: number): void {
    const x = w / 2, y = h / 2;
    const tl = Boolean(mask & 1), tr = Boolean(mask & 2), bl = Boolean(mask & 4), br = Boolean(mask & 8);
    ctx.moveTo(-x + (tl ? c : 0), -y);
    ctx.lineTo(x - (tr ? c : 0), -y);
    if (tr) ctx.lineTo(x, -y + c); else ctx.lineTo(x, -y);
    ctx.lineTo(x, y - (br ? c : 0));
    if (br) ctx.lineTo(x - c, y); else ctx.lineTo(x, y);
    ctx.lineTo(-x + (bl ? c : 0), y);
    if (bl) ctx.lineTo(-x, y - c); else ctx.lineTo(-x, y);
    ctx.lineTo(-x, -y + (tl ? c : 0));
    if (tl) ctx.lineTo(-x + c, -y);
    ctx.closePath();
  }
}
