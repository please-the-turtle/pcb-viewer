import type { Drawing, FontCharacter, Point } from "../types";

export class TextRenderer {
  private readonly font: Record<string, FontCharacter>;

  constructor(font: Record<string, FontCharacter> = {}) {
    this.font = font;
  }

  draw(
    ctx: CanvasRenderingContext2D,
    item: Drawing,
    color: string,
    isFlipView: boolean,
  ): void {
    if (!item.text || !item.pos) return;

    ctx.save();
    ctx.translate(...item.pos);
    ctx.rotate(((item.angle ?? 0) * Math.PI) / 180);

    const hasMirroredAttr = item.attr?.includes("mirrored") ?? false;
    if (isFlipView && !hasMirroredAttr) {
      ctx.scale(-1, 1);
    }

    if (item.svgpath) {
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = item.thickness ?? 0.15;
      const path = new Path2D(item.svgpath);
      if (item.fillrule) ctx.fill(path, item.fillrule);
      else ctx.stroke(path);
      ctx.restore();
      return;
    }

    if (item.polygons) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const polygon of item.polygons) {
        if (!polygon.length) continue;
        ctx.moveTo(...polygon[0]);
        for (let i = 1; i < polygon.length; i++) ctx.lineTo(...polygon[i]);
        ctx.closePath();
      }
      ctx.fill("evenodd");
      ctx.restore();
      return;
    }

    const height = item.height ?? 1;
    const stroke = item.thickness ?? height * 0.12;
    const chars = Array.from(item.text);
    const widths = chars.map((ch) => this.font[ch]?.w ?? height * 0.65);
    const totalWidth = widths.reduce((a, b) => a + b, 0) * height;
    const [jx, jy] = item.justify ?? [-1, -1];
    let x = jx === 0 ? -totalWidth / 2 : jx === 1 ? -totalWidth : 0;
    const y = jy === 0 ? height / 2 : jy === 1 ? height : 0;
    ctx.translate(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = stroke;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (item.attr?.includes("italic")) ctx.transform(1, 0, -0.22, 1, 0, 0);
    chars.forEach((char, index) => {
      const glyph = this.font[char];
      if (glyph) {
        for (const line of glyph.l) this.drawPolyline(ctx, line, height);
        x += widths[index] * height;
        ctx.translate(widths[index] * height, 0);
      } else {
        x += widths[index] * height;
        ctx.translate(widths[index] * height, 0);
      }
    });
    ctx.restore();
  }

  private drawPolyline(
    ctx: CanvasRenderingContext2D,
    points: Point[],
    height: number,
  ): void {
    if (points.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(points[0][0] * height, points[0][1] * height);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i][0] * height, points[i][1] * height);
    }
    ctx.stroke();
  }
}
