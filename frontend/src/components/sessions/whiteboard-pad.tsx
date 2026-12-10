import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Download, Eraser, Paintbrush, Trash2, Undo2, Wifi, WifiOff } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { useSocket } from '@/hooks/use-socket';
import { api } from '@/lib/api';
import type { WhiteboardStroke } from '@/types';

const COLORS = ['#4F46E5', '#111827', '#059669', '#DC2626', '#D97706'];

interface WhiteboardPadProps {
  sessionId: string;
  initialStrokes?: WhiteboardStroke[] | null;
}

/**
 * Simple collaborative HTML5 canvas whiteboard synced in real time via Socket.IO.
 */
export function WhiteboardPad({ sessionId, initialStrokes }: WhiteboardPadProps) {
  const { socket, isConnected } = useSocket();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [strokes, setStrokes] = useState<WhiteboardStroke[]>(
    Array.isArray(initialStrokes) ? initialStrokes : [],
  );
  const [activeStroke, setActiveStroke] = useState<WhiteboardStroke | null>(null);
  const [color, setColor] = useState(COLORS[0]);
  const [isEraser, setIsEraser] = useState(false);

  // Sync incoming initial strokes when session reloads
  useEffect(() => {
    if (Array.isArray(initialStrokes)) {
      setStrokes(initialStrokes);
    }
  }, [initialStrokes]);

  // Join Socket.IO whiteboard room and listen for partner updates
  useEffect(() => {
    if (!socket || !sessionId) return;

    socket.emit(
      'whiteboard:join',
      { sessionId },
      (ack?: { ok: boolean; strokes?: WhiteboardStroke[] }) => {
        if (ack?.ok && Array.isArray(ack.strokes)) {
          setStrokes(ack.strokes);
        }
      },
    );

    const onRemoteUpdate = (payload: { sessionId: string; strokes: WhiteboardStroke[] }) => {
      if (payload.sessionId === sessionId && Array.isArray(payload.strokes)) {
        setStrokes(payload.strokes);
      }
    };

    socket.on('whiteboard:updated', onRemoteUpdate);
    return () => {
      socket.off('whiteboard:updated', onRemoteUpdate);
    };
  }, [socket, sessionId]);

  // Redraw canvas whenever strokes change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const all = activeStroke ? [...strokes, activeStroke] : strokes;
    for (const s of all) {
      if (s.points.length < 2) continue;
      ctx.beginPath();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo(s.points[0].x * canvas.width, s.points[0].y * canvas.height);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x * canvas.width, s.points[i].y * canvas.height);
      }
      ctx.stroke();
    }
  }, [strokes, activeStroke]);

  const saveAndBroadcast = (nextStrokes: WhiteboardStroke[]) => {
    if (socket && isConnected) {
      socket.emit('whiteboard:sync', { sessionId, strokes: nextStrokes });
    } else {
      api.patch(`/sessions/${sessionId}/whiteboard`, { strokes: nextStrokes }).catch(() => {});
    }
  };

  const getNormalizedPoint = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const point = getNormalizedPoint(e);
    setActiveStroke({
      color: isEraser ? '#FFFFFF' : color,
      width: isEraser ? 16 : 3,
      points: [point, point],
    });
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!activeStroke) return;
    const point = getNormalizedPoint(e);
    setActiveStroke((prev) =>
      prev ? { ...prev, points: [...prev.points, point] } : null,
    );
  };

  const handlePointerUp = () => {
    if (!activeStroke) return;
    const next = [...strokes, activeStroke];
    setStrokes(next);
    setActiveStroke(null);
    saveAndBroadcast(next);
  };

  const handleUndo = () => {
    if (strokes.length === 0) return;
    const next = strokes.slice(0, -1);
    setStrokes(next);
    saveAndBroadcast(next);
  };

  const handleClear = () => {
    setStrokes([]);
    saveAndBroadcast([]);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `skillswap-whiteboard-${sessionId.slice(0, 8)}.png`;
    link.click();
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Paintbrush className="h-4 w-4 text-primary-600" />
            <CardTitle className="text-base">Live Collaborative Whiteboard</CardTitle>
            <Badge variant={isConnected ? 'success' : 'secondary'} className="gap-1 text-[10px]">
              {isConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              {isConnected ? 'Live Sync' : 'Auto Save'}
            </Badge>
          </div>
          <p className="text-xs text-surface-500 dark:text-surface-400">
            Draw diagrams, wireframes, or math steps together in real time (mouse or touch).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-surface-200 bg-white px-2 py-1 dark:border-surface-700 dark:bg-surface-900">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Select color ${c}`}
                onClick={() => {
                  setColor(c);
                  setIsEraser(false);
                }}
                className={`h-4 w-4 rounded-full border transition-transform ${
                  !isEraser && color === c ? 'scale-125 border-surface-900' : 'border-transparent'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <Button
            size="sm"
            variant={isEraser ? 'secondary' : 'outline'}
            onClick={() => setIsEraser((v) => !v)}
          >
            <Eraser className="h-3.5 w-3.5" />
            Eraser
          </Button>
          <Button size="sm" variant="outline" onClick={handleUndo} disabled={strokes.length === 0}>
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </Button>
          <Button size="sm" variant="outline" onClick={handleClear} disabled={strokes.length === 0}>
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </Button>
          <Button size="sm" onClick={handleDownloadPng}>
            <Download className="h-3.5 w-3.5" />
            PNG
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        <div className="overflow-hidden rounded-xl border border-surface-200 bg-white dark:border-surface-700">
          <canvas
            ref={canvasRef}
            width={800}
            height={380}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="h-[240px] w-full cursor-crosshair touch-none bg-white sm:h-[340px]"
          />
        </div>
      </CardContent>
    </Card>
  );
}
