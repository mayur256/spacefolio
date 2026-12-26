import { useEffect } from "react";
import HeroOverlay from "@/components/HeroOverlay";
import { useUniverseStore } from "@/store/universeStore";

// Tracks page scroll for the whole page and shows the hero while it's in view.
// The 3D scene reads the same store, since both islands share one zustand module.
export default function HeroSection() {
  const { scrollProgress, setScrollProgress, stage, setStage } =
    useUniverseStore();

  useEffect(() => {
    const handleScroll = () => {
      const scrollHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress = Math.min(window.scrollY / scrollHeight, 1);
      setScrollProgress(progress);

      if (progress > 0.3) {
        setStage("skills");
      } else {
        setStage("hero");
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [setScrollProgress, setStage]);

  const heroOpacity = scrollProgress > 0.5 ? 0 : 1;

  return stage === "hero" ? <HeroOverlay opacity={heroOpacity} /> : null;
}
