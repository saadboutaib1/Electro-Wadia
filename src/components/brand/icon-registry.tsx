import {
  AppWindow,
  Banknote,
  BatteryCharging,
  BellRing,
  Bug,
  Cable,
  Cctv,
  CircuitBoard,
  Cpu,
  Download,
  Fan,
  Gamepad2,
  Gpu,
  HardDrive,
  Headphones,
  Keyboard,
  Laptop,
  Lightbulb,
  type LucideIcon,
  MemoryStick,
  MessageCircle,
  Microchip,
  Monitor,
  Package,
  PcCase,
  PlugZap,
  Router,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Store,
  Thermometer,
  Truck,
  Wrench,
  Zap,
} from 'lucide-react'

/**
 * Icons selectable from the admin for categories, services and store
 * advantages. Stored in the database by key (never as markup).
 */
export const ICONS: Record<string, LucideIcon> = {
  laptop: Laptop,
  desktop: PcCase,
  gaming: Gamepad2,
  cpu: Cpu,
  components: Microchip,
  gpu: Gpu,
  motherboard: CircuitBoard,
  ram: MemoryStick,
  storage: HardDrive,
  monitor: Monitor,
  charger: PlugZap,
  keyboard: Keyboard,
  audio: Headphones,
  accessories: Cable,
  network: Router,
  camera: Cctv,
  alarm: BellRing,
  electric: Zap,
  other: Package,
  wrench: Wrench,
  diagnostic: ScanSearch,
  troubleshoot: Bug,
  windows: AppWindow,
  software: Download,
  battery: BatteryCharging,
  cleaning: Sparkles,
  thermal: Thermometer,
  fan: Fan,
  light: Lightbulb,
  banknote: Banknote,
  'message-circle': MessageCircle,
  store: Store,
  shield: ShieldCheck,
  truck: Truck,
}

export const ICON_KEYS = Object.keys(ICONS)

export function DynamicIcon({
  name,
  className,
  strokeWidth,
}: {
  name: string
  className?: string
  strokeWidth?: number
}) {
  const Icon = ICONS[name] ?? Package
  return <Icon aria-hidden className={className} strokeWidth={strokeWidth} />
}
