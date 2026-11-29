"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from "react";
import type {
  CSSProperties,
  PointerEvent as ReactPointerEvent,
  WheelEvent as ReactWheelEvent,
} from "react";
import type { Footprint, PcbData, RendererOptions } from "../types";
import { PcbRenderer } from "../core/PcbRenderer";

export interface PcbViewerHandle {
  fit: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  clearSelection: () => void;
}

export interface PcbViewerProps {
  pcbdata: PcbData;
  options?: Partial<RendererOptions>;
  className?: string;
  style?: CSSProperties;
  selectedFootprintId?: number | null;
  onFootprintClick?: (footprint: Footprint, id: number) => void;
  onSelectionChange?: (footprint: Footprint | null, id: number | null) => void;
  onViewportChange?: (viewport: {
    scale: number;
    x: number;
    y: number;
  }) => void;
  selectionTolerance?: number;
  panButton?: 0 | 1 | 2;
}

export const PcbViewer = forwardRef<PcbViewerHandle, PcbViewerProps>(
  function PcbViewer(
    {
      pcbdata,
      options,
      className,
      style,
      selectedFootprintId,
      onFootprintClick,
      onSelectionChange,
      onViewportChange,
      selectionTolerance = 8,
      panButton = 0,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const rendererRef = useRef<PcbRenderer | null>(null);
    const selectedRef = useRef<number | null>(
      selectedFootprintId ?? options?.selectedFootprintId ?? null,
    );
    const dragRef = useRef<{
      pointerId: number;
      x: number;
      y: number;
      moved: boolean;
    } | null>(null);
    const clickCandidatesRef = useRef<number[]>([]);
    const clickIndexRef = useRef(0);

    const effectiveOptions = useMemo(
      () => ({
        ...options,
        selectedFootprintId:
          selectedFootprintId ?? options?.selectedFootprintId ?? null,
      }),
      [options, selectedFootprintId],
    );

    const render = useCallback(() => rendererRef.current?.render(), []);

    useImperativeHandle(
      ref,
      () => ({
        fit() {
          rendererRef.current?.fit();
          render();
        },
        zoomIn() {
          const r = rendererRef.current;
          if (!r) return;
          r.viewport.zoomAt([r["width"] / 2, r["height"] / 2], 1.25);
          render();
        },
        zoomOut() {
          const r = rendererRef.current;
          if (!r) return;
          r.viewport.zoomAt([r["width"] / 2, r["height"] / 2], 0.8);
          render();
        },
        clearSelection() {
          selectedRef.current = null;
          const r = rendererRef.current;
          if (r) {
            r.setOptions({ selectedFootprintId: null });
            render();
          }
          onSelectionChange?.(null, null);
        },
      }),
      [onSelectionChange, render],
    );

    useEffect(() => {
      const container = containerRef.current;
      const canvas = canvasRef.current;

      if (!container || !canvas) return;

      const renderer = new PcbRenderer(canvas, pcbdata, effectiveOptions);
      rendererRef.current = renderer;

      const updateSize = () => {
        const rect = container.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;

        renderer.setSize(rect.width, rect.height, dpr);
        renderer.fit();
        renderer.render();
      };

      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const { width, height } = entry.contentRect;
          if (width > 0 && height > 0) {
            requestAnimationFrame(() => {
              const dpr = window.devicePixelRatio || 1;
              renderer.setSize(width, height, dpr);
              renderer.render();
            });
          }
        }
      });

      observer.observe(container);
      updateSize();

      return () => {
        observer.disconnect();
        renderer.destroy();
        rendererRef.current = null;
      };
    }, [pcbdata]);

    useEffect(() => {
      const renderer = rendererRef.current;
      if (!renderer) return;
      renderer.setOptions(effectiveOptions);
      renderer.render();
    }, [effectiveOptions, render]);

    const pointerPosition = (event: ReactPointerEvent<HTMLCanvasElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      return [event.clientX - rect.left, event.clientY - rect.top] as const;
    };

    const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
      if (event.button !== panButton) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      dragRef.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        moved: false,
      };
    };

    const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) drag.moved = true;
      if (drag.moved) {
        const renderer = rendererRef.current;
        renderer?.viewport.pan(dx, dy);
        renderer?.render();
        drag.x = event.clientX;
        drag.y = event.clientY;
        const v = renderer?.viewport.current;
        if (v) onViewportChange?.(v);
      }
    };

    const handlePointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      dragRef.current = null;
      if (drag.moved) return;

      const renderer = rendererRef.current;
      if (!renderer) return;
      const [sx, sy] = pointerPosition(event);
      const [bx, by] = renderer.viewport.screenToBoard([sx, sy]);
      const candidates = renderer.hitTest(bx, by, selectionTolerance);
      if (!candidates.length) {
        selectedRef.current = null;
        renderer.setOptions({ selectedFootprintId: null });
        renderer.render();
        onSelectionChange?.(null, null);
        return;
      }

      if (candidates.join(",") === clickCandidatesRef.current.join(",")) {
        clickIndexRef.current = (clickIndexRef.current + 1) % candidates.length;
      } else {
        clickCandidatesRef.current = candidates;
        clickIndexRef.current = 0;
      }
      const id = candidates[clickIndexRef.current];
      const footprint = pcbdata.footprints[id];
      selectedRef.current = id;
      renderer.setOptions({ selectedFootprintId: id });
      renderer.render();
      onFootprintClick?.(footprint, id);
      onSelectionChange?.(footprint, id);
    };

    const handleWheel = (event: ReactWheelEvent<HTMLCanvasElement>) => {
      event.preventDefault();
      const [x, y] = pointerPosition(
        event as unknown as ReactPointerEvent<HTMLCanvasElement>,
      );
      const renderer = rendererRef.current;
      if (!renderer) return;
      renderer.viewport.zoomAt([x, y], Math.exp(-event.deltaY * 0.001));
      renderer.render();
      onViewportChange?.(renderer.viewport.current);
    };

    return (
      <div ref={containerRef}>
        <canvas
          ref={canvasRef}
          className={className}
          style={{
            display: "block",
            width: "100%",
            height: "100%",
            touchAction: "none",
            cursor: dragRef.current ? "grabbing" : "grab",
            ...style,
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragRef.current = null;
          }}
          onWheel={handleWheel}
          aria-label="Interactive PCB viewer"
          role="img"
        />
      </div>
    );
  },
);
