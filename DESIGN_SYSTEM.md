# Design System — Clean Slate (Next.js edition)

> **Update (build day): the app now uses the _Midnight Teal_ palette** — navy brand panels (`--brand #0b1f33`), teal primary (`--primary #0e7490`), cyan accent (`--hero-accent #38bdf8`), animated login hero, navy top bar, `PageHero` banners with `HeroStat` tiles, date-tile appointment cards, bot-avatar chat bubbles, demo accounts in a modal. Source of truth for colours: `app/globals.css` `:root`. Layout/component rules below still apply; the colour values below are the old Clean Slate ones.

Adapted from `DESIGN_SYSTEM_PORTABLE.md` (React + Vite) for this project:
- **Only the Clean Slate theme, light mode.** Aurora, Sunset, dark mode and the theme picker are removed.
- **Next.js App Router** instead of Vite + React Router.
- Only what a 4-screen hackathon app needs (no sidebar, no TanStack Query/Table, no React Hook Form, no charts).

Look: monochrome — white surfaces, charcoal ink, silver lines, **Plus Jakarta Sans**, rounded `1rem` radius. The accent *is* the ink (`#18181b`).

---

## 1. Stack

| Concern | Choice |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| Styling | Tailwind CSS v4, CSS-first (`@theme inline` in `app/globals.css`, no `tailwind.config.js`) |
| Components | shadcn/ui on **Base UI** primitives, style **nova**, base colour **neutral**, icons **lucide-react** |
| Classes | `cn()` from `@/lib/utils` (clsx + tailwind-merge), class-variance-authority |
| Toasts | **sonner**, one global `<Toaster position="bottom-right" />` |
| Font | **Plus Jakarta Sans** via `next/font/google` |

## 2. Setup

```bash
npx create-next-app@latest shifacare --ts --tailwind --eslint --app --src-dir=false --import-alias "@/*" --use-npm
cd shifacare
npx shadcn@latest init
#   → Component library: Base UI · Style: Nova · Base colour: Neutral
npx shadcn@latest add button card badge input label select alert-dialog table skeleton sonner separator avatar field --yes
npm install postgres openai bcryptjs && npm install -D tsx @types/bcryptjs
```

Then:
1. Replace `app/globals.css` with §3.
2. Load the font in `app/layout.tsx` (§4).
3. `components/ui/sonner.tsx`: remove the `next-themes` import/`useTheme`, pass `theme="light"`. (`npm uninstall next-themes` if init added it.)
4. `components/ui/button.tsx`: `default` variant hover → `hover:bg-primary-hover`.
5. `components/ui/field.tsx`: `FieldError` and invalid state `text-destructive` → `text-error`.

## 3. Tokens (`app/globals.css`)

**Components only use semantic utilities** (`bg-primary`, `hover:bg-primary-hover`, `text-muted-foreground`, `border-border`, `bg-primary-subtle`, `text-error`, `text-success`…). **Never write a hex colour in a component** — the only exception is the `StatusBadge` tone table (§6).

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";

@theme inline {
  --font-sans: var(--font-plus-jakarta-sans), ui-sans-serif, system-ui, sans-serif;
  --font-heading: var(--font-plus-jakarta-sans), ui-sans-serif, system-ui, sans-serif;

  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-ring: var(--ring);
  --color-input: var(--input);
  --color-border: var(--border);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-error: var(--error);
  --color-success: var(--success);
  --color-success-foreground: var(--success-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary-hover: var(--primary-hover);
  --color-primary-subtle: var(--primary-subtle);
  --color-brand: var(--brand);
  --color-brand-deep: var(--brand-deep);
  --color-brand-foreground: var(--brand-foreground);
  --color-brand-muted: var(--brand-muted);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);

  --radius-sm: calc(var(--radius) * 0.6);
  --radius-md: calc(var(--radius) * 0.8);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) * 1.4);
  --radius-2xl: calc(var(--radius) * 1.8);
  --radius-3xl: calc(var(--radius) * 2.2);
  --radius-4xl: calc(var(--radius) * 2.6);
}

/* Clean Slate, light. */
:root {
  color-scheme: light;
  --background: #ffffff;
  --foreground: #27272a;
  --card: #ffffff;
  --card-foreground: #18181b;
  --popover: #ffffff;
  --popover-foreground: #27272a;
  --primary: #18181b;
  --primary-hover: #303033;
  --primary-subtle: #f1f1f2;
  --primary-foreground: #ffffff;
  --secondary: #f4f4f5;
  --secondary-foreground: #3f3f46;
  --muted: #f4f4f5;
  --muted-foreground: #686871;   /* strict-AA value */
  --accent: #f4f4f5;
  --accent-foreground: #27272a;
  --destructive: #dc2626;
  --destructive-foreground: #ffffff;
  --error: #dc2626;
  --success: #15803d;            /* strict-AA value */
  --success-foreground: #ffffff;
  --border: #e4e4e7;
  --input: #d4d4d8;
  --ring: #52525b;
  --radius: 1rem;
  --brand: #27272a;
  --brand-deep: #18181b;
  --brand-foreground: #ffffff;
  --brand-muted: #d4d4d8;
  --login-page-gradient:
    radial-gradient(circle at 92% 8%, rgb(161 161 170 / 18%), transparent 34%),
    linear-gradient(145deg, #ffffff 18%, #f4f4f5 100%);
  --login-brand-gradient:
    radial-gradient(circle at 18% 14%, rgb(255 255 255 / 13%), transparent 28%),
    linear-gradient(145deg, #3f3f46 0%, #18181b 58%, #09090b 100%);
}

.login-page-background {
  background-color: var(--background);
  background-image: var(--login-page-gradient);
}

.login-brand-panel {
  background-color: var(--brand);
  background-image: var(--login-brand-gradient);
}

@layer base {
  * { @apply border-border outline-ring/50; }
  body { @apply bg-background text-foreground; }
  html { @apply font-sans; }
}

/* Browser autofill must not paint its own box inside our inputs. */
input:-webkit-autofill,
input:-webkit-autofill:hover,
input:-webkit-autofill:focus {
  -webkit-text-fill-color: var(--foreground);
  caret-color: var(--foreground);
  transition: background-color 600000s 0s;
}

/* Chat "typing" dots in the loading bubble. */
@keyframes dot-pulse { 0%, 80%, 100% { opacity: .25 } 40% { opacity: 1 } }
@media (prefers-reduced-motion: reduce) { .animate-dot { animation: none !important; opacity: .6 } }
```

### Token roles

| Token | Use |
|---|---|
| `primary` | The one accent: primary buttons, links, user chat bubbles. |
| `primary-hover` | Hover fill for anything `bg-primary`. A real colour, not `primary/90`. |
| `primary-subtle` | Things that are **selected**, not clickable: eyebrow pills (clinic date), avatar fallbacks, selected slot chip. Pair with `text-primary` + `ring-1 ring-primary/20`. |
| `secondary`, `accent`, `muted` | Quiet fills: assistant bubbles, table header row, hovers, disabled. `muted-foreground` for secondary text. |
| `destructive` | **Destructive actions only** — the Reset demo data button. Tinted (`bg-destructive/10 text-destructive`); solid only on the confirm-dialog button. |
| `error` | Errors and alerts: form errors, AI-failure message, "slot already booked", the emergency box. |
| `success` | Positive outcomes: "Appointment moved" message, check icons. |
| `brand*`, `login-*-gradient` | Login page only. |

## 4. Root layout (`app/layout.tsx`)

```tsx
import { Plus_Jakarta_Sans } from "next/font/google"
import { Toaster } from "@/components/ui/sonner"
import "./globals.css"

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-plus-jakarta-sans" })

export const metadata = { title: "ShifaCare Family Clinic" }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body className="min-h-dvh antialiased">
        {children}
        <Toaster position="bottom-right" />
      </body>
    </html>
  )
}
```

## 5. Typography, spacing, components

- Page title `text-2xl font-bold tracking-tight`; card title `text-base font-semibold`; small label `text-[10px] font-medium uppercase tracking-wider text-muted-foreground`; body and tables `text-sm`; `tabular-nums` on dates/times.
- Radius only via `rounded-*` steps, never pixels. Pills `rounded-4xl`; avatars circles.
- Page padding `p-4 md:p-6`, `gap-6` between blocks. Cards use `ring-1 ring-foreground/10` instead of a border.
- Control height `h-8` (buttons, inputs, selects line up); small `h-7`. **Login form is roomy: `h-10`.** Chat input `h-10`.
- **Button** variants: `default` (`bg-primary text-primary-foreground hover:bg-primary-hover`), `outline`, `secondary`, `ghost`, `destructive` (tinted), `link`. Focus `ring-3 ring-ring/50`. Icons get `data-icon="inline-start"` / `"inline-end"`.
- **One primary button per region** (Confirm in the card; Sign in on login). Others are `outline`/`ghost`.
- **Selected vs clickable:** clickable = `bg-primary`; chosen = `bg-primary-subtle ring-1 ring-primary/20`.
- **Links** in text: `text-primary underline underline-offset-4` (underline required — in Clean Slate the link colour equals text colour).
- **Destructive actions** have a specific verb + icon ("Reset demo data" + `RotateCcwIcon`), and the confirm dialog puts **Cancel first**.
- **Badge**: pill `rounded-4xl h-5`; statuses always through `StatusBadge`. **Eyebrow pill**: `bg-primary-subtle text-primary text-xs font-medium` with a small `bg-primary` dot — use it for **"Clinic date: Tue 15 Dec 2026"**.
- **Avatar**: initials in `bg-primary-subtle text-primary font-semibold`.
- **Icons**: lucide-react only, `size-4` default, `size-3.5` compact.
- **Loading** = `Skeleton` for lists/tables. A spinner (`Loader2Icon animate-spin`) only on a button in progress or inside the chat loading bubble.

**Base UI gotchas** (shadcn on Base UI ≠ Radix):
- Composition uses a `render` prop, not `asChild`: `<AlertDialogTrigger render={<Button variant="destructive" />}>`.
- A `Button` rendered as a link needs `nativeButton={false}`.
- `Select` shows the raw value in the trigger unless the root gets `items={[{ value, label }]}`. Pass `value={v || null}` and map `null` → `""` in `onValueChange`.

## 6. Shared kit (`components/kit/`)

Build once, use everywhere.

| Component | Contract |
|---|---|
| `TopBar` | Sticky `h-14 border-b bg-background/80 backdrop-blur`: logo mark + "ShifaCare Family Clinic", eyebrow pill **Clinic date**, user avatar + name + role, ghost **Log out** button (`LogOutIcon`). |
| `PageContainer` | `mx-auto flex w-full max-w-6xl min-w-0 flex-1 flex-col gap-6 p-4 md:p-6` |
| `PageHeader` | `{ title, desc?, actions? }` |
| `SectionCard` | `Card` with heading row `{ title, subtitle?, icon?, actions?, footer? }`; footer `border-t bg-muted/50`. |
| `StatusBadge` | Status → tone from the one table below. |
| `EmptyState` | Icon, short title, muted line, optional outline action. ("No appointments yet — ask the assistant to book one.") |
| `ConfirmDialog` | Wraps `AlertDialog`: `{ open, onOpenChange, title, description?, confirmLabel, destructive?, busy?, onConfirm }`. Cancel first; busy shows spinner. |
| `FormAlert` | `{ message }` → nothing if empty, else `role="alert"` `rounded-lg bg-error/10 text-error text-sm p-3` + `CircleAlertIcon`. |

```tsx
// components/kit/status-badge.tsx — the one place status colours are decided
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

type Tone = "emerald" | "amber" | "blue" | "muted"
const toneClasses: Record<Tone, string> = {
  emerald: "bg-emerald-500/12 text-emerald-700",
  amber: "bg-amber-500/15 text-amber-800",
  blue: "bg-blue-500/12 text-blue-700",
  muted: "bg-muted text-muted-foreground",
}
const statusTone: Record<string, Tone> = {
  booked: "emerald", confirmed: "emerald",
  pending: "amber",
  rescheduled: "blue",
  cancelled: "muted",
}
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = statusTone[status.trim().toLowerCase()] ?? "muted"
  return <Badge variant="secondary" className={cn(toneClasses[tone], className)}>{status}</Badge>
}
```

## 7. Screens

### Login (`/login`) — the only "loud" screen
- `login-page-background`; grid `md:grid-cols-[2fr_3fr] lg:grid-cols-[42fr_58fr]`, `min-h-dvh`.
- **Left (md+)**: `login-brand-panel text-brand-foreground p-10 flex flex-col`:
  - Top: logo mark + "ShifaCare" + `text-brand-muted` "Family Clinic, Islamabad".
  - Middle: headline `text-3xl lg:text-4xl font-bold tracking-tight` **"Book your visit by just asking."**, `text-brand-muted` paragraph, and (lg+) three feature rows, each an icon in `size-10 rounded-xl bg-brand-foreground/10 ring-1 ring-brand-foreground/15`:
    - `MessageSquareTextIcon` **Plain-language booking** — English or Roman Urdu.
    - `CalendarCheckIcon` **Real schedules** — checked live against each doctor's hours.
    - `ShieldCheckIcon` **You stay in control** — nothing changes until you confirm.
  - Bottom: `ShieldIcon` + "Your appointments are visible only to you and reception."
  - Faint dot-grid texture: `bg-[radial-gradient(var(--brand-foreground)_1px,transparent_1px)] [background-size:22px_22px] opacity-[.14]` with a mask fading downward (`aria-hidden`).
- **Phones**: panel hidden; compact brand band (logo + name) above the form.
- **Right**: form centred in `max-w-sm`: eyebrow pill "Sign in", **"Welcome back"** `text-3xl font-bold`, one muted sentence, `FormAlert`, email (`MailIcon`) and password (`LockIcon`, show/hide toggle) at `h-10`, full-width `h-10` primary **Sign in** with spinner.
- Below the form: **Demo accounts** small card — each row (name, role, email) is a ghost button that fills email + `Demo123!`.

### Patient (`/patient`)
- `TopBar`, then `PageContainer`, grid `lg:grid-cols-[360px_1fr] gap-6`.
- **My appointments** (`SectionCard`, `CalendarDaysIcon`): one row per appointment — doctor name `font-medium`, speciality `text-muted-foreground`, full date/time `tabular-nums`, `StatusBadge`. Skeleton while loading, `EmptyState` when none. Briefly highlight a changed row (`bg-primary-subtle` for ~2 s).
- **Assistant** (`SectionCard`, `BotIcon`, height `h-[70dvh]` with scrolling message list, input pinned at bottom):
  - User bubble: `ml-auto max-w-[80%] rounded-2xl rounded-br-sm bg-primary text-primary-foreground px-4 py-2 text-sm`.
  - Assistant bubble: `max-w-[85%] rounded-2xl rounded-bl-sm bg-muted px-4 py-2 text-sm`.
  - **Loading bubble**: assistant style + `Loader2Icon animate-spin size-3.5` + live text ("Checking Dr. Nadia Rehman's availability on Friday 18 December…"), `aria-live="polite"`.
  - **Confirm card** (inside assistant turn): `rounded-xl ring-1 ring-foreground/10 bg-card p-4`; title ("Move appointment?"), doctor line, **From** (struck-through `text-muted-foreground line-through`) `ArrowRightIcon` **To** (`font-semibold`), buttons **Confirm** (primary, `CheckIcon`) + **Cancel** (outline). After use: buttons replaced by `StatusBadge` Confirmed / Cancelled.
  - **Slot chips**: `outline` buttons `h-7 rounded-4xl tabular-nums text-xs` ("Fri 18 Dec · 11:30"), wrapping row.
  - **Success**: `bg-success/10 text-success` + `CircleCheckIcon`.
  - **Error** (AI down, slot taken): `bg-error/10 text-error` + `CircleAlertIcon`.
  - **Emergency**: `rounded-xl bg-error/10 ring-1 ring-error/30 p-4 text-error`, `SirenIcon`, bold **"Call 1122 now"** and the instruction text.
  - Empty chat: greeting + 3 starter chips ("Book the dentist on Wednesday at 4", "Move my appointment to Friday", "Show my appointments").
  - Input: `h-10` input + primary icon button `SendIcon` (`aria-label="Send"`); Enter sends; disabled while loading.

### Reception (`/reception`)
- `TopBar`, `PageContainer`, `PageHeader` "All appointments" with actions: **Refresh** (outline, `RefreshCwIcon`) and **Reset demo data** (destructive tinted, `RotateCcwIcon`) → `ConfirmDialog` ("Reset demo data?" / "This deletes all appointments and chats and restores the 3 seed appointments.") → toast "Demo data restored".
- Filter row: doctor `Select` (All doctors / 3 names), date `<Input type="date">`, ghost **Clear**.
- `SectionCard` containing shadcn `Table` (`overflow-x-auto`): Patient · Doctor · Date · Time · Status · History. Header row `bg-muted/50`. History cell: latest change in `text-xs text-muted-foreground` ("Rescheduled from Thu 17 Dec 11:00 by patient"). Skeleton rows while loading, `EmptyState` when filters match nothing.

## 8. Accessibility & responsive (non-negotiable)
- Every icon-only button has `aria-label`; decorative icons `aria-hidden`.
- Keyboard: Enter submits/sends, Escape closes dialogs, visible focus rings.
- Phone width works: patient grid stacks (appointments above chat), table scrolls inside its card, login panel becomes a band.
- Colour is never the only signal: statuses are labelled pills, errors have text and an icon.

## 9. Removed from the original spec (on purpose)
Aurora & Sunset themes, dark mode, theme picker/provider/pre-paint script, sidebar & command menu, TanStack Query/Table, React Hook Form + Zod, date-fns, charts, StatCard, FileUpload, Money, Vitest setup. Dates follow `PROJECT.md` rules (plain strings + `formatFull()`), not §8 of the original.
