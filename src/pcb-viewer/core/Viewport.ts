import type { BoundingBox, Point, ViewportState } from "../types";

export class Viewport {
  private state: ViewportState = { scale: 1, x: 0, y: 0 };
  private readonly minScale = 0.02;
  private readonly maxScale = 100;

  get current(): Readonly<ViewportState> {
    return this.state;
  }

  set(scale: number, x: number, y: number): void {
    this.state = {
      scale: Math.max(this.minScale, Math.min(this.maxScale, scale)),
      x,
      y
    };
  }

  fit(bounds: BoundingBox, width: number, height: number, padding = 24): void {
    const boardWidth = Math.max(bounds.maxx - bounds.minx, 1e-9);
    const boardHeight = Math.max(bounds.maxy - bounds.miny, 1e-9);
    const scale = Math.max(
      this.minScale,
      Math.min(this.maxScale,
        Math.min(
          Math.max(1, width - padding * 2) / boardWidth,
          Math.max(1, height - padding * 2) / boardHeight
        )
      )
    );
    this.set(
      scale,
      (width - boardWidth * scale) / 2 - bounds.minx * scale,
      (height - boardHeight * scale) / 2 - bounds.miny * scale
    );
  }

  zoomAt(point: Point, factor: number): void {
    const old = this.state;
    const scale = Math.max(this.minScale, Math.min(this.maxScale, old.scale * factor));
    const ratio = scale / old.scale;
    this.set(scale, point[0] - (point[0] - old.x) * ratio, point[1] - (point[1] - old.y) * ratio);
  }

  pan(dx: number, dy: number): void {
    this.set(this.state.scale, this.state.x + dx, this.state.y + dy);
  }

  screenToBoard(point: Point): Point {
    const s = this.state;
    return [(point[0] - s.x) / s.scale, (point[1] - s.y) / s.scale];
  }

  boardToScreen(point: Point): Point {
    const s = this.state;
    return [point[0] * s.scale + s.x, point[1] * s.scale + s.y];
  }
}
