import type { Drawing, FillRule, Point } from "../types";

const rad = (degrees: number) => degrees * Math.PI / 180;

export class GeometryRenderer {
  static draw(ctx: CanvasRenderingContext2D, item: Drawing, color: string, scale: number): void {
    if (item.type === undefined && item.text !== undefined) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = Math.max(item.width ?? 0.12, 0.01);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (item.svgpath) {
      const path = new Path2D(item.svgpath);
      if (item.type === "polygon" ? (item.filled ?? true) : Boolean(item.filled)) ctx.fill(path, item.fillrule ?? "nonzero");
      else ctx.stroke(path);
      ctx.restore();
      return;
    }

    if (item.polygons) {
      this.drawPolygons(ctx, item.polygons, Boolean(item.filled ?? true), item.fillrule ?? "evenodd");
      ctx.restore();
      return;
    }

    ctx.beginPath();
    switch (item.type) {
      case "segment":
        if (item.start && item.end) {
          ctx.moveTo(...item.start);
          ctx.lineTo(...item.end);
        }
        break;
      case "rect":
        if (item.start && item.end) {
          ctx.rect(item.start[0], item.start[1], item.end[0] - item.start[0], item.end[1] - item.start[1]);
        }
        break;
      case "circle":
        if (item.start && item.radius !== undefined) {
          ctx.arc(item.start[0], item.start[1], item.radius, 0, Math.PI * 2);
        }
        break;
      case "arc":
        if (item.start && item.radius !== undefined) {
          ctx.arc(item.start[0], item.start[1], item.radius, rad(item.startangle ?? 0), rad(item.endangle ?? 360));
        }
        break;
      case "curve":
        if (item.start && item.end && item.cpa && item.cpb) {
          ctx.moveTo(...item.start);
          ctx.bezierCurveTo(...item.cpa, ...item.cpb, ...item.end);
        }
        break;
      default:
        ctx.restore();
        return;
    }
    if (item.filled) ctx.fill();
    else ctx.stroke();
    ctx.restore();
  }

  static drawPolygons(ctx: CanvasRenderingContext2D, polygons: Point[][], filled = true, rule: FillRule = "evenodd"): void {
    ctx.beginPath();
    for (const polygon of polygons) {
      if (polygon.length < 2) continue;
      ctx.moveTo(...polygon[0]);
      for (let i = 1; i < polygon.length; i++) ctx.lineTo(...polygon[i]);
      ctx.closePath();
    }
    if (filled) ctx.fill(rule);
    else ctx.stroke();
  }
}
