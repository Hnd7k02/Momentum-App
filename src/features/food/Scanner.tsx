import { useEffect, useRef, useState } from 'react';
import { validCode } from '../../core/food/gtin';
import { useWords } from '../../i18n/v5';
import { lookup } from '../../storage/services/products';
import { useFlow } from './context';
import { Field } from './Goals';
export function Scanner() {
  const { page, data, open } = useFlow(),
    { w, language } = useWords();
  const video = useRef<HTMLVideoElement>(null),
    stop = useRef(() => {}),
    ticket = useRef(0);
  const [code, C] = useState(''),
    [message, M] = useState(''),
    [busy, B] = useState(false);
  function accept(value: string) {
    stop.current();
    ticket.current++;
    B(false);
    C(value);
    if (!validCode(value)) return M(w('check'));
    const own = data.library.find(({ food }) => food.source !== 'meal' && food.code === value);
    if (own) return open({ ...page, kind: 'product', food: own.food, amount: own.last });
    M('');
  }
  useEffect(() => {
    const el = video.current!,
      canvas = document.createElement('canvas');
    let ended = false,
      stream: MediaStream | undefined,
      timer = 0;
    function close() {
      ended = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      el.srcObject = null;
      canvas.width = 0;
    }
    stop.current = close;
    const hide = () => {
      if (document.hidden) {
        close();
        M(w('camera'));
      }
    };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', close);
    async function start() {
      try {
        if (!isSecureContext || document.hidden) throw Error();
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (ended) return close();
        el.srcObject = stream;
        await el.play();
        const { decode } = await import('./reader');
        function tick() {
          if (ended) return;
          try {
            const value = decode(el, canvas);
            if (validCode(value)) return accept(value);
          } catch {
            close();
            M(w('camera'));
            return;
          }
          timer = window.setTimeout(tick, 220);
        }
        tick();
      } catch {
        if (!ended) {
          close();
          M(w('camera'));
        }
      }
    }
    void start();
    return () => {
      ticket.current++;
      close();
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', close);
    };
  }, []);
  async function photo(file: File) {
    stop.current();
    const id = ++ticket.current,
      url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const value = (await import('./reader')).decode(img, document.createElement('canvas'));
      if (!validCode(value)) throw Error();
      if (ticket.current === id) accept(value);
    } catch {
      if (ticket.current === id) M(w('photoFail'));
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  async function online() {
    const id = ++ticket.current;
    B(true);
    try {
      const [hit] = await lookup('code', code, language);
      if (id !== ticket.current) return;
      if (hit) open({ ...page, kind: 'product', food: hit.food });
      else M(w('unknown'));
    } catch (e) {
      if (id === ticket.current) M(w(e instanceof Error && e.message === 'limited' ? 'limited' : 'offline'));
    } finally {
      if (id === ticket.current) B(false);
    }
  }
  return (
    <>
      <div className="finder">
        <video autoPlay muted playsInline ref={video} />
      </div>
      {message && <p role="status">{message}</p>}
      <section className="card">
        <Field label={w('barcode')} value={code} change={(v) => accept(v.trim())} />
        <label className="food-row">
          {w('photo')}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void photo(f);
            }}
          />
        </label>
      </section>
      {validCode(code) && (
        <>
          <p>{w('privacy')}</p>
          <button className="primary" disabled={busy} onClick={online}>
            {w(busy ? 'loading' : 'online')}
          </button>
        </>
      )}
      <button
        className="link"
        onClick={() => open({ ...page, kind: 'manual', code: validCode(code) ? code : undefined })}
      >
        {w('manual')}
      </button>
      <button className="link" onClick={() => open({ ...page, kind: 'search' })}>
        {w('search')}
      </button>
    </>
  );
}
