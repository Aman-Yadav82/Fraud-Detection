import BrandMark from "../common/BrandMark";

const CAPABILITIES = ["Monitor activity", "Investigate cases", "Record decisions"];

export default function AuthLayout({ eyebrow, title, description, children }) {
  const handlePointerMove = (event) => {
    if (event.pointerType === "touch") return;

    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty(
      "--cursor-position",
      `${event.clientX - bounds.left}px ${event.clientY - bounds.top}px`,
    );
    event.currentTarget.style.setProperty("--cursor-glow-opacity", "1");
  };

  const handlePointerLeave = (event) => {
    event.currentTarget.style.setProperty("--cursor-glow-opacity", "0");
  };

  return (
    <main
      className="theme-shell auth-shell relative isolate min-h-screen overflow-hidden bg-[#050505] text-white lg:grid lg:grid-cols-[1.05fr_0.95fr]"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <section className="relative z-10 hidden min-h-screen flex-col overflow-hidden bg-transparent px-10 py-9 text-white lg:flex xl:px-16">
        <div className="absolute -right-36 -top-32 h-96 w-96 rounded-full border border-white/[0.06]" />
        <div className="absolute -right-20 -top-16 h-64 w-64 rounded-full border border-white/[0.06]" />

        <div className="relative flex items-center gap-3">
          <BrandMark className="h-12 w-12" />
          <div>
            <p className="text-lg font-semibold tracking-[-0.03em]">FraudGuard</p>
            <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.2em] text-white">
              Risk operations
            </p>
          </div>
        </div>

        <div className="relative my-auto max-w-xl py-14">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white">
            Financial operations
          </p>
          <h1 className="mt-5 max-w-lg text-4xl font-semibold leading-[1.12] tracking-[-0.045em] text-white xl:text-5xl">
            A clearer view of transaction risk.
          </h1>
          <p className="mt-5 max-w-md text-sm leading-6 text-white">
            Monitor activity, review flagged cases, and keep decisions traceable
            in one focused workspace.
          </p>

          <div className="mt-12 grid max-w-lg grid-cols-3 border-y border-white/10 py-4">
            {CAPABILITIES.map((capability, index) => (
              <div
                key={capability}
                className={`pr-3 ${index > 0 ? "border-l border-white/10 pl-4" : ""}`}
              >
                <span className="text-[9px] font-semibold tracking-[0.15em] text-white">
                  0{index + 1}
                </span>
                <p className="mt-2 text-[11px] leading-4 text-white">
                  {capability}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center justify-between border-t border-white/10 pt-4 text-[9px] font-medium uppercase tracking-[0.16em] text-white">
          <span>FraudGuard · Risk workspace</span>
          <span>Access-controlled</span>
        </div>
      </section>

      <section className="relative z-10 flex min-h-screen items-center justify-center bg-transparent px-5 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-[430px]">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <BrandMark />
            <div>
              <p className="text-base font-semibold tracking-[-0.03em] text-white">
                FraudGuard
              </p>
              <p className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.18em] text-white">
                Risk operations
              </p>
            </div>
          </div>

          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white">
            {eyebrow}
          </p>
          <h2 className="mt-3 text-[30px] font-semibold leading-tight tracking-[-0.04em] text-white">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-6 text-white">{description}</p>

          <div className="mt-8 rounded-2xl border border-white/15 bg-[#111] p-6 shadow-[0_14px_45px_-30px_rgba(0,0,0,0.8)] sm:p-8">
            {children}
          </div>

          <p className="mt-6 text-center text-[11px] leading-5 text-white">
            FraudGuard risk operations workspace
          </p>
        </div>
      </section>
    </main>
  );
}
