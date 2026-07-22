'use client';
import { useEffect, useRef } from 'react';
import Navbar from '../components/Navbar';
import styles from './page.module.css';

export default function LandingPage() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    let particles = [];
    for(let i=0; i<80; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5
      });
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = 'rgba(0, 212, 255, 0.15)';
      ctx.strokeStyle = 'rgba(0, 212, 255, 0.1)';
      
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if(p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if(p.y < 0 || p.y > canvas.height) p.vy *= -1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
        ctx.fill();
      });

      for(let i=0; i<particles.length; i++) {
        for(let j=i+1; j<particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx*dx + dy*dy);
          if(dist < 150) {
            ctx.beginPath();
            ctx.globalAlpha = 1 - dist/150;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
      }
      requestAnimationFrame(draw);
    };
    draw();
  }, []);

  return (
    <div className={styles.container}>
      <canvas ref={canvasRef} className={styles.canvas}></canvas>
      <Navbar>
        <button className="btn-ghost" onClick={() => window.location.href='/auth'}>Sign In</button>
        <button className="btn-primary" onClick={() => window.location.href='/auth'}>Get Started</button>
      </Navbar>
      
      <main className={styles.hero}>
        <div className={styles.badge}><span className={styles.dot}>●</span> NETWORK SIMULATION ACTIVE</div>
        <h1 className={styles.title}>Simulate the Attack.<br/>Understand the Breach.</h1>
        <p className={styles.subtitle}>Define topologies, deploy attacks, and watch the spread in real-time. Cy-Graph uses actual graph traversal to model enterprise threats.</p>
        <div className={styles.actions}>
          <button className="btn-primary" onClick={() => window.location.href='/auth'}>Start Simulating →</button>
        </div>
      </main>
    </div>
  );
}