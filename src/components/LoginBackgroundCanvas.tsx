import React, { useEffect, useRef } from 'react';

export default function LoginBackgroundCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high DPI displays
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (canvas) {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
      }
    };

    window.addEventListener('resize', handleResize);

    // Particle class
    class Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      baseRadius: number;
      color: string;
      glowColor: string;

      constructor() {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        // Slow movement speed
        this.vx = (Math.random() - 0.5) * 0.4;
        this.vy = (Math.random() - 0.5) * 0.4;
        this.baseRadius = Math.random() * 2 + 1.2;
        this.radius = this.baseRadius;
        const isBlue = Math.random() > 0.5;
        this.color = isBlue ? 'rgba(9, 132, 227, 0.75)' : 'rgba(0, 206, 201, 0.75)';
        this.glowColor = isBlue ? 'rgba(9, 132, 227, 0.12)' : 'rgba(0, 206, 201, 0.12)';
      }

      update(mouseX: number, mouseY: number) {
        this.x += this.vx;
        this.y += this.vy;

        // Bounce on boundaries
        if (this.x < 0 || this.x > width) this.vx *= -1;
        if (this.y < 0 || this.y > height) this.vy *= -1;

        // Mouse hover ripple with square distance check (highly performant)
        const dx = mouseX - this.x;
        const dy = mouseY - this.y;
        const distSq = dx * dx + dy * dy;
         if (distSq < 22500) { // 150 * 150
          const distance = Math.sqrt(distSq);
          this.radius = this.baseRadius + (150 - distance) * 0.04;
        } else {
          this.radius = this.baseRadius;
        }
      }

      draw(c: CanvasRenderingContext2D) {
        // Hardware accelerated glow using second path instead of slow CPU filter shadowBlur
        c.beginPath();
        c.arc(this.x, this.y, this.radius + 4, 0, Math.PI * 2);
        c.fillStyle = this.glowColor;
        c.fill();

        c.beginPath();
        c.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        c.fillStyle = this.color;
        c.fill();
      }
    }

    // Initialize particles: Throttled counts to avoid visual cluster and frame-drops
    const particleCount = Math.min(28, Math.floor((width * height) / 45000));
    const particles: Particle[] = [];
    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    // Mouse coordinates
    let mouse = { x: -9999, y: -9999 };
    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    const handleMouseLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mouseleave', handleMouseLeave, { passive: true });

    // Animation Loop
    let animationFrameId: number;
    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      // Draw grid with optimized stroke operations
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.012)';
      ctx.lineWidth = 1;
      const gridSize = 60;
      ctx.beginPath();
      for (let x = 0; x < width; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Update and draw particles
      const len = particles.length;
      for (let i = 0; i < len; i++) {
        particles[i].update(mouse.x, mouse.y);
        particles[i].draw(ctx);
      }

      // Draw connection lines with early distance bypass checks
      for (let i = 0; i < len; i++) {
        const pi = particles[i];
        for (let j = i + 1; j < len; j++) {
          const pj = particles[j];
          const dx = pi.x - pj.x;
          if (Math.abs(dx) > 120) continue; // quickly discard far particles
          const dy = pi.y - pj.y;
          if (Math.abs(dy) > 120) continue; // quickly discard far particles

          const distSq = dx * dx + dy * dy;
          if (distSq < 14400) { // 120 * 120
            const dist = Math.sqrt(distSq);
            const alpha = (1 - dist / 120) * 0.22;
            ctx.beginPath();
            ctx.moveTo(pi.x, pi.y);
            ctx.lineTo(pj.x, pj.y);
            ctx.strokeStyle = `rgba(0, 206, 201, ${alpha})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }

        // Connect particles to mouse
        if (mouse.x > 0 && mouse.y > 0) {
          const dx = pi.x - mouse.x;
          if (Math.abs(dx) < 180) {
            const dy = pi.y - mouse.y;
            if (Math.abs(dy) < 180) {
              const distSq = dx * dx + dy * dy;
              if (distSq < 32400) { // 180 * 180
                const dist = Math.sqrt(distSq);
                const alpha = (1 - dist / 180) * 0.35;
                ctx.beginPath();
                ctx.moveTo(pi.x, pi.y);
                ctx.lineTo(mouse.x, mouse.y);
                ctx.strokeStyle = `rgba(9, 132, 227, ${alpha})`;
                ctx.lineWidth = 0.9;
                ctx.stroke();
              }
            }
          }
        }
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      style={{ zIndex: 1 }}
    />
  );
}
