import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Eraser } from 'lucide-react';

/**
 * Finger / mouse / stylus signature box.
 * ref.current.toDataURL() returns a PNG cropped to the drawn strokes, or null when empty.
 */
const SignaturePad = forwardRef(function SignaturePad({ onChange }, ref) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const last = useRef(null);
  const bounds = useRef(null);
  const [empty, setEmpty] = useState(true);

  const setup = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    const { width, height } = c.getBoundingClientRect();
    c.width = Math.round(width * ratio);
    c.height = Math.round(height * ratio);
    const ctx = c.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#081633';
    ctx.lineWidth = 2.4;
    bounds.current = null;
    setEmpty(true);
    onChange?.(false);
  }, [onChange]);

  useEffect(() => {
    setup();
    // Rotating a phone resizes the box; a resized canvas loses its drawing, so start over.
    let w = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth !== w) {
        w = window.innerWidth;
        setup();
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [setup]);

  const point = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const grow = (p) => {
    const b = bounds.current || { x1: p.x, y1: p.y, x2: p.x, y2: p.y };
    bounds.current = { x1: Math.min(b.x1, p.x), y1: Math.min(b.y1, p.y), x2: Math.max(b.x2, p.x), y2: Math.max(b.y2, p.y) };
  };

  const down = (e) => {
    e.preventDefault();
    canvasRef.current.setPointerCapture?.(e.pointerId);
    drawing.current = true;
    const p = point(e);
    last.current = p;
    grow(p);
    const ctx = canvasRef.current.getContext('2d');
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.2, 0, Math.PI * 2);
    ctx.fillStyle = '#081633';
    ctx.fill();
  };

  const move = (e) => {
    if (!drawing.current) return;
    e.preventDefault();
    const ctx = canvasRef.current.getContext('2d');
    const events = e.nativeEvent.getCoalescedEvents?.() || [e.nativeEvent];
    for (const ev of events) {
      const p = point(ev);
      ctx.beginPath();
      ctx.moveTo(last.current.x, last.current.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      last.current = p;
      grow(p);
    }
    if (empty) {
      setEmpty(false);
      onChange?.(true);
    }
  };

  const up = () => {
    if (drawing.current && empty && bounds.current) {
      setEmpty(false);
      onChange?.(true);
    }
    drawing.current = false;
  };

  useImperativeHandle(ref, () => ({
    clear: setup,
    isEmpty: () => empty,
    toDataURL() {
      const c = canvasRef.current;
      const b = bounds.current;
      if (empty || !b) return null;
      const ratio = c.width / c.getBoundingClientRect().width;
      const pad = 8;
      const x = Math.max(0, (b.x1 - pad) * ratio);
      const y = Math.max(0, (b.y1 - pad) * ratio);
      const w = Math.min(c.width - x, (b.x2 - b.x1 + pad * 2) * ratio);
      const h = Math.min(c.height - y, (b.y2 - b.y1 + pad * 2) * ratio);
      // Keep the stored image small: at most 600 px wide.
      const scale = Math.min(1, 600 / w);
      const out = document.createElement('canvas');
      out.width = Math.max(1, Math.round(w * scale));
      out.height = Math.max(1, Math.round(h * scale));
      out.getContext('2d').drawImage(c, x, y, w, h, 0, 0, out.width, out.height);
      return out.toDataURL('image/png');
    },
  }));

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
        aria-label="Signature box: draw your signature with your finger or mouse"
        role="img"
        className="block h-44 w-full cursor-crosshair touch-none rounded-2xl bg-white ring-1 ring-navy-900/15 sm:h-48"
      />
      <div className="pointer-events-none absolute inset-x-6 bottom-10 border-b border-dashed border-navy-900/20" />
      {empty && <p className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-sm text-navy-800/35">Sign here with your finger</p>}
      <button
        type="button"
        onClick={setup}
        className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-cream px-3 py-1.5 text-xs font-medium text-navy-800/70 hover:text-navy-900"
      >
        <Eraser className="h-3.5 w-3.5" /> Clear
      </button>
    </div>
  );
});

export default SignaturePad;
