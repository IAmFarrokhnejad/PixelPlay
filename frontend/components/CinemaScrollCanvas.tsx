"use client";

import React, { useEffect, useRef, useState } from "react";
import { useScroll, useSpring } from "framer-motion";
import styles from "./CinemaScrollCanvas.module.css";
import CinemaHero from "./CinemaHero";

const FRAME_COUNT = 220;

export default function CinemaScrollCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [images, setImages] = useState<HTMLImageElement[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [progress, setProgress] = useState(0);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001
  });

  // Preload images
  useEffect(() => {
    let loadedCount = 0;
    const loadedImages: HTMLImageElement[] = [];
    
    // Create placeholders to maintain order
    for (let i = 0; i < FRAME_COUNT; i++) {
      loadedImages.push(new Image());
    }
    
    for (let i = 1; i <= FRAME_COUNT; i++) {
      const img = new Image();
      const paddedIndex = i.toString().padStart(3, "0");
      img.src = `/images/ezgif-frame-${paddedIndex}.jpg`;
      img.onload = () => {
        loadedCount++;
        setProgress(loadedCount / FRAME_COUNT);
        if (loadedCount === FRAME_COUNT) {
          setImages(loadedImages);
          setLoaded(true);
        }
      };
      loadedImages[i - 1] = img;
    }
  }, []);

  // Update canvas on scroll
  useEffect(() => {
    if (!loaded || !canvasRef.current || images.length === 0) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const render = (prog: number) => {
      const frameIndex = Math.min(
        FRAME_COUNT - 1,
        Math.max(0, Math.floor(prog * FRAME_COUNT))
      );
      
      const img = images[frameIndex];
      if (!img || !img.complete || !img.naturalWidth) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      
      const { width, height } = canvas;
      
      // Portrait screens show the entire frame; landscape keeps the cinematic fill.
      const scale = width <= height
        ? Math.min(width / img.naturalWidth, height / img.naturalHeight)
        : Math.max(width / img.naturalWidth, height / img.naturalHeight);
      const drawWidth = img.naturalWidth * scale;
      const drawHeight = img.naturalHeight * scale;
      const offsetX = (width - drawWidth) / 2;
      const offsetY = (height - drawHeight) / 2;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#0a0502";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
    };

    const unsubscribe = smoothProgress.on("change", render);
    
    const handleResize = () => {
      const bounds = canvas.getBoundingClientRect();
      // Keep high-density screens sharp without an unbounded canvas allocation.
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(bounds.width * pixelRatio));
      const height = Math.max(1, Math.round(bounds.height * pixelRatio));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      render(smoothProgress.get());
    };

    // Includes layout changes and mobile browser chrome expanding/collapsing.
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(canvas);
    window.addEventListener("resize", handleResize);
    handleResize();
    
    return () => {
      unsubscribe();
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, [loaded, images, smoothProgress]);

  return (
    <>
      {!loaded && (
        <div className="fixed inset-0 flex flex-col items-center justify-center w-full px-4 text-center bg-background text-[#e8d5a5] z-50">
          <div className="relative flex items-center justify-center w-24 h-24 mb-8">
            <div className="absolute inset-0 border-t-2 border-r-2 border-[#e8d5a5] rounded-full animate-spin"></div>
            <div className="absolute inset-2 border-b-2 border-l-2 border-[#e8d5a5]/50 rounded-full animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
          </div>
          <div className="w-64 max-w-full h-1 bg-[#2a1b12] rounded-full overflow-hidden">
            <div 
              className="h-full bg-[#e8d5a5] transition-all duration-300 ease-out rounded-full"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
          <p className="mt-4 text-sm font-sans tracking-widest uppercase">Preparing the Grand Experience</p>
        </div>
      )}

      <div ref={containerRef} className={`${styles.sequence} relative w-full bg-background`}>
        <div className={`${styles.stage} sticky top-0 w-full overflow-hidden`}>
          {/* Canvas for the Image Sequence */}
          <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none" />
        </div>
        {/* Foreground only: the existing canvas and scroll sequence stay unchanged. */}
        <CinemaHero />
      </div>
    </>
  );
}
