import {
  siArduino,
  siBootstrap,
  siCapacitor,
  siChakraui,
  siChartdotjs,
  siClaude,
  siCloudflare,
  siCloudflareworkers,
  siCplusplus,
  siCss,
  siDigitalocean,
  siDocker,
  siDrizzle,
  siEspressif,
  siExpress,
  siFastapi,
  siFigma,
  siFramer,
  siGit,
  siGooglemaps,
  siGsap,
  siHtml5,
  siJavascript,
  siJsonwebtokens,
  siMariadb,
  siMedusa,
  siMongodb,
  siMongoose,
  siMui,
  siMysql,
  siNestjs,
  siNextdotjs,
  siNginx,
  siNodedotjs,
  siOpencv,
  siPhp,
  siPostgresql,
  siPrisma,
  siPython,
  siRailway,
  siReact,
  siReacthookform,
  siReactquery,
  siRedis,
  siResend,
  siSanity,
  siShadcnui,
  siStripe,
  siSupabase,
  siSvelte,
  siTailwindcss,
  siTauri,
  siTensorflow,
  siTurborepo,
  siTypescript,
  siVercel,
  siVite,
  siWordpress,
  type SimpleIcon,
} from "simple-icons";

const ICONS: Record<string, SimpleIcon> = {
  TypeScript: siTypescript,
  JavaScript: siJavascript,
  Python: siPython,
  PHP: siPhp,
  React: siReact,
  "Next.js": siNextdotjs,
  SvelteKit: siSvelte,
  "Tailwind CSS": siTailwindcss,
  "Node.js": siNodedotjs,
  Express: siExpress,
  FastAPI: siFastapi,
  PostgreSQL: siPostgresql,
  Supabase: siSupabase,
  Vercel: siVercel,
  Cloudflare: siCloudflare,
  Git: siGit,
  Sanity: siSanity,
  "Claude Code": siClaude,
  NestJS: siNestjs,
  "Drizzle ORM": siDrizzle,
  Docker: siDocker,
  Tauri: siTauri,
  Stripe: siStripe,
  Railway: siRailway,
  Medusa: siMedusa,
  WordPress: siWordpress,
  MySQL: siMysql,
  MariaDB: siMariadb,
  MongoDB: siMongodb,
  Mongoose: siMongoose,
  Vite: siVite,
  Turborepo: siTurborepo,
  TensorFlow: siTensorflow,
  OpenCV: siOpencv,
  ESP32: siEspressif,
  "Arduino Uno": siArduino,
  "C++": siCplusplus,
  HTML: siHtml5,
  CSS: siCss,
  Bootstrap: siBootstrap,
  Redis: siRedis,
  DigitalOcean: siDigitalocean,
  "React Query": siReactquery,
  "React Hook Form": siReacthookform,
  "Chart.js": siChartdotjs,
  "shadcn/ui": siShadcnui,
  Prisma: siPrisma,
  "Framer Motion": siFramer,
  "Chakra UI": siChakraui,
  "Material UI": siMui,
  Capacitor: siCapacitor,
  GSAP: siGsap,
  Nginx: siNginx,
  Figma: siFigma,
  "Google Maps Platform": siGooglemaps,
  JWT: siJsonwebtokens,
  Resend: siResend,
  "Cloudflare Workers": siCloudflareworkers,
  "Claude API": siClaude,
  Svelte: siSvelte,
};

// Monochrome brand logo for a tech name, or nothing if we don't have one.
export function TechIcon({ name, size = 13, className }: { name: string; size?: number; className?: string }) {
  const icon = ICONS[name];
  if (!icon) return null;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d={icon.path} />
    </svg>
  );
}

// Brand colour for a tech name. Near-black logos use the text colour so they stay visible in dark mode.
export function techColor(name: string) {
  const hex = ICONS[name]?.hex;
  if (!hex) return "var(--fg)";
  const brightest = Math.max(...[0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  return brightest < 80 ? "var(--fg)" : `#${hex}`;
}

// "Tailwind CSS v4", "Tailwind v4" and "Sanity CMS" all lead to one logo.
function baseName(name: string) {
  const base = name.replace(/ \(.*\)$/, "").replace(/ v?\d[\d.]*( \(.*\))?$/, "").replace(/ CMS$/, "");
  return base === "Tailwind" ? "Tailwind CSS" : base;
}

// The logos of a project's stack, up to `max`. Items without a logo are left out.
export function TechRow({ stack, max = 6, className }: { stack: string[]; max?: number; className?: string }) {
  const names: string[] = [];
  for (const name of stack.map(baseName)) {
    if (ICONS[name] && !names.some((n) => ICONS[n] === ICONS[name])) names.push(name);
  }
  if (names.length === 0) return null;
  return (
    <ul aria-label="Technologies" className={className}>
      {names.slice(0, max).map((name) => (
        <li key={name} title={name}>
          <TechIcon name={name} size={15} />
          <span className="sr-only">{name}</span>
        </li>
      ))}
    </ul>
  );
}
