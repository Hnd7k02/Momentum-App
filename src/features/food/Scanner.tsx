import { useEffect, useRef, useState } from 'react';
import { validCode } from '../../core/food/gtin';
import { useWords } from '../../i18n/v5';
import { remember } from '../../storage/services/foodService';
import { lookup } from '../../storage/services/products';
import { useFlow } from './context';
import { Field } from './GoalFields';
export function Scanner() {
  const { page, data, open, write } = useFlow(),
    { w, language } = useWords();
  const video = useRef<HTMLVideoElement>(null),
    stop = useRef(() => {}),
    ticket = useRef(0);
  const [closed, setClosed] = useState(false),
    [code, setCode] = useState(''),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  function accept(value: string) {
    stop.current();
    ticket.current++;
    setBusy(false);
    setCode(value);
    if (!validCode(value)) return setMessage(w('check'));
    const own = data.library.find(({ food }) => food.source !== 'meal' && food.code === value);
    if (own) return open({ ...page, kind: 'product', food: own.food, amount: own.last });
    setMessage('');
  }
  useEffect(() => {
    const el = video.current!,
      canvas = document.createElement('canvas');
    let ended = false,
      stream: MediaStream | undefined,
      timer = 0;
    function close() {
      ended = true;
      setClosed(true);
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
      el.srcObject = null;
      canvas.width = 0;
    }
    stop.current = close;
    const hide = () => {
      if (document.hidden) {
        close();
        setMessage(w('camera'));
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
            setMessage(w('camera'));
            return;
          }
          timer = window.setTimeout(tick, 220);
        }
        tick();
      } catch {
        if (!ended) {
          close();
          setMessage(w('camera'));
        }
      }
    }
    setClosed(false);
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
    setBusy(false);
    setCode('');
    setMessage('');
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
      if (ticket.current === id) setMessage(w('photoFail'));
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  async function online() {
    const id = ++ticket.current;
    setBusy(true);
    try {
      const [hit] = await lookup('code', code, language);
      if (id !== ticket.current) return;
      if (hit) {
        // Make an explicitly looked-up barcode findable later, even before logging.
        write(() => remember(hit.food));
        open({ ...page, kind: 'product', food: hit.food });
      } else setMessage(w('unknown'));
    } catch (e) {
      if (id === ticket.current)
        setMessage(w(e instanceof Error && e.message === 'limited' ? 'limited' : 'offline'));
    } finally {
      if (id === ticket.current) setBusy(false);
    }
  }
  return (
    <>
      <div className="finder" hidden={closed}>
        <video autoPlay muted playsInline ref={video} />
      </div>
      {message && <p role="status">{message}</p>}
      <section className="card">
        <Field label={w('barcode')} value={code} change={(v) => accept(v.trim())} />
        <label className="food-row food-photo">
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
          <p>
            {w('privacy')} {w('scanRemember')}
          </p>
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
