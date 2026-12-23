import { useEffect, useRef, useState } from 'react';
import { ChevronRightIcon, PencilIcon, SearchIcon } from '../../components/Icons';
import { validCode } from '../../core/food/gtin';
import { useWords } from '../../i18n/v5';
import { remember } from '../../storage/services/foodService';
import { lookup } from '../../storage/services/products';
import { useFlow } from './context';
import { FormField, type Word } from './FormField';
import './product.css';

/** Why the camera is off, in a word and with what to do about it. */
type Rest = 'codeRead' | 'codeUnknown' | 'cameraOff' | 'cameraPaused' | 'photoEmpty';
const next: Partial<Record<Rest, Word>> = {
  codeUnknown: 'codeUnknownNext',
  cameraOff: 'cameraOffNext',
  photoEmpty: 'photoEmptyNext',
};

export function Scanner() {
  const { page, data, open, write } = useFlow(),
    { w, language } = useWords();
  const video = useRef<HTMLVideoElement>(null),
    stop = useRef(() => {}),
    ticket = useRef(0);
  /** Every turn of the camera is one run; between two runs `rest` says why it is off. */
  const [run, setRun] = useState(0),
    [rest, setRest] = useState<Rest | null>(null),
    [slow, setSlow] = useState(false);
  const [code, setCode] = useState(''),
    [error, setError] = useState<Word>(),
    [message, setMessage] = useState<'' | 'limited' | 'offline'>(''),
    [busy, setBusy] = useState(false);

  /** Another number: whatever is still being looked up no longer counts. */
  function take(value: string) {
    ticket.current++;
    setBusy(false);
    setCode(value);
    setError(value.length > 13 ? 'codeLength' : undefined);
    setMessage('');
    // What the panel says of the number before is not said of this one.
    setRest((why) => (why === 'codeRead' || why === 'codeUnknown' ? 'cameraPaused' : why));
    const own = data.library.find(({ food }) => food.source !== 'meal' && food.code === value);
    if (own) open({ ...page, kind: 'product', food: own.food, amount: own.last ?? (own.food.source === 'OFF' ? own.food.packageAmount : undefined) });
  }
  function read(value: string) {
    stop.current();
    take(value);
    setRest('codeRead');
  }
  useEffect(() => {
    const el = video.current!,
      canvas = document.createElement('canvas');
    let ended = false,
      stream: MediaStream | undefined,
      timer = 0;
    const hint = window.setTimeout(() => setSlow(true), 8000);
    function close() {
      ended = true;
      clearTimeout(timer);
      clearTimeout(hint);
      stream?.getTracks().forEach((t) => t.stop());
      el.srcObject = null;
      canvas.width = 0;
    }
    stop.current = close;
    const pause = (why: Rest) => {
      if (ended) return;
      close();
      setRest(why);
    };
    const hide = () => document.hidden && pause('cameraPaused');
    const leave = () => pause('cameraPaused');
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', leave);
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
        const tick = () => {
          if (ended) return;
          try {
            const value = decode(el, canvas);
            if (validCode(value)) return read(value);
          } catch {
            return pause('cameraOff');
          }
          timer = window.setTimeout(tick, 220);
        };
        tick();
      } catch {
        pause('cameraOff');
      }
    }
    setRest(null);
    setSlow(false);
    void start();
    return () => {
      ticket.current++;
      close();
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', leave);
    };
  }, [run]);
  async function photo(file: File) {
    stop.current();
    take('');
    setRest('cameraPaused');
    const id = ++ticket.current,
      url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const value = (await import('./reader')).decode(img, document.createElement('canvas'));
      if (!validCode(value)) throw Error();
      if (ticket.current === id) read(value);
    } catch {
      if (ticket.current === id) setRest('photoEmpty');
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  async function online() {
    stop.current();
    setRest((why) => why ?? 'cameraPaused');
    const id = ++ticket.current;
    setBusy(true);
    setMessage('');
    try {
      const [hit] = await lookup('code', code, language);
      if (id !== ticket.current) return;
      if (hit) {
        // Make an explicitly looked-up barcode findable later, even before logging.
        write(() => remember(hit.food));
        open({ ...page, kind: 'product', food: hit.food, amount: hit.food.packageAmount });
      } else setRest('codeUnknown');
    } catch (e) {
      if (id === ticket.current) setMessage(e instanceof Error && e.message === 'limited' ? 'limited' : 'offline');
    } finally {
      if (id === ticket.current) setBusy(false);
    }
  }
  const valid = validCode(code),
    unknown = rest === 'codeUnknown';
  const enter = () => open({ ...page, kind: 'manual', code: valid ? code : undefined });
  return (
    <div className="food-page">
      <section className="finder" data-rest={rest ?? undefined}>
        <div className="finder__view" hidden={!!rest}>
          <video autoPlay muted playsInline ref={video} />
        </div>
        <p role="status">
          {rest ? (
            <>
              <b>{w(rest)}</b> {next[rest] && <span>{w(next[rest]!)}</span>}
            </>
          ) : (
            w(slow ? 'holdStill' : 'holdCode')
          )}
        </p>
        {rest && (
          <button className="food-outline" onClick={() => setRun(run + 1)}>
            {w('scanAgain')}
          </button>
        )}
      </section>
      <section
        className="card form"
        onBlur={(event) => {
          if (event.target instanceof HTMLInputElement && code && !valid)
            setError(/^(\d{8}|\d{12,13})$/.test(code) ? 'codeDigit' : 'codeLength');
        }}
      >
        <FormField
          label={w('codeNumber')}
          value={code}
          mode="numeric"
          error={error}
          change={take}
        />
        {message && <p role="alert">{w(message)}</p>}
        {valid && (
          <>
            <button className="primary" disabled={busy} onClick={unknown ? enter : online}>
              {w(unknown ? 'enterYourself' : busy ? 'loading' : 'online')}
            </button>
            {!unknown && <p>{w('codePrivacy')}</p>}
          </>
        )}
      </section>
      <section className="card finder-ways">
        <label>
          <PhotoIcon />
          <span>
            {w('photo')}
            <small>{w('photoStays')}</small>
          </span>
          <ChevronRightIcon size={16} />
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              // The same picture again is a new choice.
              e.target.value = '';
              if (file) void photo(file);
            }}
          />
        </label>
        {!unknown && (
          <button onClick={enter}>
            <PencilIcon />
            <span>{w('enterYourself')}</span>
            <ChevronRightIcon size={16} />
          </button>
        )}
        <button onClick={() => open({ ...page, kind: 'search' })}>
          <SearchIcon />
          <span>{w('searchByName')}</span>
          <ChevronRightIcon size={16} />
        </button>
      </section>
    </div>
  );
}

function PhotoIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM4 17l5-5 4 4 2.5-2.5L20 18M16 8.5h.1" />
    </svg>
  );
}
