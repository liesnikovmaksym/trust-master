import {
  ArrowLeft,
  ArrowRight,
  BrickWall,
  Camera,
  Check,
  Clock,
  Copy,
  FileText,
  Grid2x2,
  Info,
  Layers,
  Link2,
  LockKeyhole,
  MapPin,
  MessageCircle,
  Menu,
  PaintRoller,
  Phone,
  Repeat2,
  Search,
  SendHorizontal,
  ShieldCheck,
  Star,
  TriangleAlert,
  UserRound,
  UsersRound,
  Wallet,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';

// Іконки інтерфейсу з бібліотеки Lucide: один набір, одна товщина лінії, колір від тексту
const icons = {
  check: Check,
  shield: ShieldCheck,
  lock: LockKeyhole,
  doc: FileText,
  camera: Camera,
  wallet: Wallet,
  user: UserRound,
  pin: MapPin,
  clock: Clock,
  star: Star,
  phone: Phone,
  arrow: ArrowRight,
  back: ArrowLeft,
  menu: Menu,
  close: X,
  repeat: Repeat2,
  info: Info,
  alert: TriangleAlert,
  search: Search,
  chat: MessageCircle,
  send: SendHorizontal,
  users: UsersRound,
  link: Link2,
  copy: Copy,
  // категорії робіт
  tile: Grid2x2,
  plumbing: Wrench,
  electric: Zap,
  paint: PaintRoller,
  floor: Layers,
  drywall: BrickWall,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

export function Icon({ name, size = 20, title, className }: { name: IconName | string; size?: number; title?: string; className?: string }) {
  const Svg = icons[name as IconName] ?? Info;
  return (
    <Svg
      size={size}
      strokeWidth={1.75}
      className={className}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      aria-label={title}
    />
  );
}
