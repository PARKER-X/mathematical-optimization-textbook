"use client";

import React, { useEffect, useId, useState } from "react";
import { useTheme } from "@/components/layout/ThemeProvider";

interface MermaidDiagramProps {
  id?: string;
  chart: string;
  caption?: string;
}

export function MermaidDiagram({ id: anchor, chart, caption }: MermaidDiagramProps) {
  const { theme } = useTheme();
  const id = useId().replace(/:/g, "");
  const [svg, setSvg] = useState<string>("");

  useEffect(() => {
    let active = true;
    import("mermaid").then(async ({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        theme: theme === "dark" ? "dark" : "neutral",
        securityLevel: "loose",
        suppressErrorRendering: true,
        fontFamily: "var(--font-inter), system-ui, sans-serif",
      });
      try {
        const trimmed = chart.trim();
        await mermaid.parse(trimmed);
        const { svg: rendered } = await mermaid.render(
          `mermaid-${id}-${theme}`,
          trimmed
        );
        if (active) setSvg(rendered);
      } catch {
        // Fallback: keep clean UI without injecting Mermaid's error bomb SVG
      }
    });
    return () => {
      active = false;
    };
  }, [chart, theme, id]);

  return (
    <figure id={anchor} className="not-prose scroll-mt-20 brutal-card my-7 p-4">
      <div className="flex justify-center overflow-x-auto">
        {svg ? (
          <div
            className="max-w-full [&>svg]:max-w-full [&>svg]:h-auto"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <div className="py-6 font-mono text-xs text-muted">
            Rendering diagram...
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-3 text-center font-mono text-xs text-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
