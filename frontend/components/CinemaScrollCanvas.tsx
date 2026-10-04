"use client";

import React, { useEffect, useRef, useState } from "react";
import { useScroll, useTransform, motion, useSpring } from "framer-motion";
import styles from "./CinemaScrollCanvas.module.css";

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

  // Transitions for Beat A — 0–15%
  const opacityA = useTransform(smoothProgress, [0, 0.05, 0.1, 0.15], [0, 1, 1, 0]);
  const yA = useTransform(smoothProgress, [0, 0.05, 0.1, 0.15], [20, 0, 0, -20]);

  // Transitions for Beat B — 25–40%
  const opacityB = useTransform(smoothProgress, [0.25, 0.3, 0.35, 0.4], [0, 1, 1, 0]);
  const yB = useTransform(smoothProgress, [0.25, 0.3, 0.35, 0.4], [20, 0, 0, -20]);

  // Transitions for Beat C — 50–65%
  const opacityC = useTransform(smoothProgress, [0.5, 0.55, 0.6, 0.65], [0, 1, 1, 0]);
  const yC = useTransform(smoothProgress, [0.5, 0.55, 0.6, 0.65], [20, 0, 0, -20]);

  // Transitions for Beat D — 75–95%
  const opacityD = useTransform(smoothProgress, [0.75, 0.8, 0.9, 0.95], [0, 1, 1, 0]);
  const yD = useTransform(smoothProgress, [0.75, 0.8, 0.9, 0.95], [20, 0, 0, -20]);

  // Indicator fading out
  const indicatorOpacity = useTransform(smoothProgress, [0, 0.1], [1, 0]);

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
          
          {/* Scroll Indicator */}
          <motion.div 
            style={{ opacity: indicatorOpacity }}
            className={`${styles.indicator} absolute left-1/2 -translate-x-1/2 flex flex-col items-center justify-center text-[#e8d5a5] z-10`}
          >
            <span className="whitespace-nowrap text-xs font-sans uppercase tracking-[0.3em] mb-4">Scroll to Explore</span>
            <div className="w-px h-12 bg-linear-to-b from-[#e8d5a5] to-transparent"></div>
          </motion.div>

          {/* Text Overlays */}
          
          {/* Beat A: The Grand Lobby */}
          <motion.div
            style={{ opacity: opacityA, y: yA }}
            className={`${styles.overlay} absolute inset-0 flex flex-col items-center justify-center text-center z-10 pointer-events-none`}
          >
            <h1 className={`${styles.title} font-serif text-[#e8d5a5] drop-shadow-2xl`}>PixelPlay</h1>
            <p className={`${styles.description} font-sans text-foreground max-w-2xl font-light tracking-wide drop-shadow-lg`}>
              Your personal cinema, powered by AI recommendations.
            </p>
          </motion.div>

          {/* Beat B: The Hallway of Posters */}
          <motion.div
            style={{ opacity: opacityB, y: yB }}
            className={`${styles.overlay} absolute inset-0 flex flex-col items-start justify-center z-10 pointer-events-none`}
          >
            <h2 className={`${styles.subtitle} font-serif text-[#e8d5a5] max-w-3xl drop-shadow-2xl`}>
              EVERY GENRE<br />LIVES HERE
            </h2>
            <p className={`${styles.description} font-sans text-foreground max-w-xl font-light tracking-wide drop-shadow-lg`}>
              From Adventure Epics to Noir Mysteries, carved into history.
            </p>
          </motion.div>

          {/* Beat C: The Gilded Concession & Doors */}
          <motion.div
            style={{ opacity: opacityC, y: yC }}
            className={`${styles.overlay} absolute inset-0 flex flex-col items-end justify-center text-right z-10 pointer-events-none`}
          >
            <h2 className={`${styles.subtitle} font-serif text-[#e8d5a5] max-w-3xl drop-shadow-2xl`}>
              THE GRAND<br />EXPERIENCE
            </h2>
            <p className={`${styles.description} font-sans text-foreground max-w-xl font-light tracking-wide drop-shadow-lg`}>
              Savor the moments before the curtain rises.
            </p>
          </motion.div>

          {/* Beat D: The Projection Booth */}
          <motion.div
            style={{ opacity: opacityD, y: yD }}
            className={`${styles.overlay} absolute inset-0 flex flex-col items-center justify-center text-center z-10 pointer-events-auto`}
          >
            <h2 className={`${styles.title} font-serif text-[#e8d5a5] drop-shadow-2xl`}>
              THE MAGIC AWAITS
            </h2>
            <p className={`${styles.description} font-sans text-foreground max-w-2xl font-light tracking-wide drop-shadow-lg`}>
              Step into the light.
            </p>
            <button className={`${styles.button} min-h-11 max-w-full px-6 py-3 sm:px-8 sm:py-4 border border-[#e8d5a5]/50 text-[#e8d5a5] font-sans tracking-[0.2em] uppercase text-sm hover:bg-[#e8d5a5] hover:text-background transition-colors duration-500 backdrop-blur-sm cursor-pointer`}>
              Book Tickets
            </button>
          </motion.div>

        </div>
      </div>
    </>
  );
}
