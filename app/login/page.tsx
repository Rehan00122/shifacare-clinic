import { BrandMark } from "@/components/kit/top-bar"
import { EyebrowPill } from "@/components/kit/layout"

// Placeholder — Person C builds the real page from DESIGN_SYSTEM.md §7 (Login).
export default function LoginPage() {
  return (
    <div className="login-page-background grid min-h-dvh md:grid-cols-[2fr_3fr] lg:grid-cols-[42fr_58fr]">
      <section className="login-brand-panel hidden flex-col justify-between p-10 text-brand-foreground md:flex">
        <div className="flex items-center gap-2">
          <span className="font-semibold">ShifaCare</span>
          <span className="text-sm text-brand-muted">Family Clinic, Islamabad</span>
        </div>
        <h2 className="text-3xl font-bold tracking-tight lg:text-4xl">Book your visit by just asking.</h2>
        <p className="text-sm text-brand-muted">Your appointments are visible only to you and reception.</p>
      </section>
      <main className="flex items-center justify-center p-6">
        <div className="flex w-full max-w-sm flex-col gap-4">
          <BrandMark />
          <EyebrowPill>Sign in</EyebrowPill>
          <h1 className="text-3xl font-bold">Welcome back</h1>
          <p className="text-sm text-muted-foreground">Login form goes here.</p>
        </div>
      </main>
    </div>
  )
}
