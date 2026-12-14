"use client";

import React, { useEffect, useId, useState } from "react";
import { useTheme } from "@/components/layout/ThemeProvider";

interface MermaidDiagramProps {
  chart: string;
  caption?: string;
}

export function MermaidDiagram({ chart, caption }: MermaidDiagramProps) {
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
        fontFamily: "var(--font-inter), system-ui, sans-serif",
      });
      try {
        const { svg: rendered } = await mermaid.render(
          `mermaid-${id}-${theme}`,
          chart.trim()
        );
        if (active) setSvg(rendered);
      } catch {
        // fallback if syntax error
      }
    });
    return () => {
      active = false;
    };
  }, [chart, theme, id]);

  return (
    <figure className="my-7 rounded-lg border border-hairline bg-surface p-4">
      <div className="flex justify-center overflow-x-auto">
        {svg ? (
          <div
            className="max-w-full [&>svg]:max-w-full [&>svg]:h-auto"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <div className="py-8 text-xs text-muted">Rendering diagram...</div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-3 text-center text-xs text-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

