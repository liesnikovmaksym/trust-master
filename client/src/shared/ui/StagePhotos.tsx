import { useRef } from 'react';
import type { PhotoPhase, StagePhoto } from '@/shared/api/types';
import { Icon } from './Icon';
import s from './StagePhotos.module.scss';

export const PHASES: { phase: PhotoPhase; label: string }[] = [
  { phase: 'BEFORE', label: 'До' },
  { phase: 'DURING', label: 'Під час' },
  { phase: 'AFTER', label: 'Після' },
];

export interface DraftPhoto {
  key: string;
  phase: PhotoPhase;
  dataUrl: string;
}

export const MAX_PHOTOS = 9;

// Зменшуємо фото в браузері, щоб на сервер ішло до ~300 КБ, а не 5 МБ з телефона.
export async function shrink(file: File, max = 1600): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * k);
  canvas.height = Math.round(img.height * k);
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  return canvas.toDataURL('image/jpeg', 0.82);
}

export const photoUrl = (id: string) => `/api/photos/${id}`;
export const reviewPhotoUrl = (id: string) => `/api/review-photos/${id}`;

export function PhotoPicker({ value, onChange }: { value: DraftPhoto[]; onChange: (v: DraftPhoto[]) => void }) {
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});
  const left = MAX_PHOTOS - value.length;

  const add = async (phase: PhotoPhase, files: FileList | null) => {
    if (!files?.length) return;
    const picked = Array.from(files)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, left);
    const urls = await Promise.all(picked.map((f) => shrink(f)));
    onChange([...value, ...urls.map((dataUrl, i) => ({ key: `${Date.now()}-${i}`, phase, dataUrl }))]);
  };

  return (
    <div className={s.picker}>
      <span className={s.label}>Фото етапу</span>
      <div className={s.groups}>
        {PHASES.map(({ phase, label }) => {
          const list = value.filter((p) => p.phase === phase);
          return (
            <div key={phase} className={s.group}>
              <span className={s.phase}>{label}</span>
              <div className={s.row}>
                {list.map((p) => (
                  <div key={p.key} className={s.thumb}>
                    <img src={p.dataUrl} alt={`Фото ${label.toLowerCase()}`} />
                    <button type="button" aria-label="Прибрати фото" onClick={() => onChange(value.filter((x) => x.key !== p.key))}>
                      <Icon name="close" size={14} />
                    </button>
                  </div>
                ))}
                <button type="button" className={s.add} disabled={left <= 0} onClick={() => inputs.current[phase]?.click()}>
                  <Icon name="camera" size={18} />
                  <span>Додати</span>
                </button>
                <input
                  ref={(el) => {
                    inputs.current[phase] = el;
                  }}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  hidden
                  onChange={(e) => {
                    add(phase, e.target.files);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
      <span className={s.hint}>До {MAX_PHOTOS} фото на етап. Замовник побачить їх у журналі угоди.</span>
    </div>
  );
}

export function PhotoGallery({ photos }: { photos: StagePhoto[] }) {
  if (!photos.length) return null;
  return (
    <div className={s.gallery}>
      {PHASES.map(({ phase, label }) => {
        const list = photos.filter((p) => p.phase === phase);
        if (!list.length) return null;
        return (
          <div key={phase} className={s.group}>
            <span className={s.phase}>{label}</span>
            <div className={s.row}>
              {list.map((p) => (
                <a key={p.id} className={s.thumb} href={photoUrl(p.id)} target="_blank" rel="noreferrer">
                  <img src={photoUrl(p.id)} alt={`Фото ${label.toLowerCase()}`} loading="lazy" />
                </a>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
