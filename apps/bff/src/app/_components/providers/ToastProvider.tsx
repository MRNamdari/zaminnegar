"use client";

import { useEffect, useRef } from "react";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

export function ToastProvider() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;

    const bringLayerToFront = () => {
      if (layer.matches(":popover-open")) {
        layer.hidePopover();
      }
      layer.showPopover();
    };

    bringLayerToFront();

    const observer = new MutationObserver(() => {
      if (document.querySelector("dialog[open]")) {
        bringLayerToFront();
      }
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["open"],
      subtree: true,
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={layerRef} popover="manual" className="toast-layer">
      <ToastContainer
        position="top-right"
        autoClose={3000}
        rtl
        theme="colored"
        newestOnTop
        closeOnClick
        pauseOnHover
        className="text-sm"
      />
    </div>
  );
}