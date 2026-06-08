import logoCfs from "@/assets/logo-cfs.jpg";

export function CfsLogo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <img
        src={logoCfs}
        alt="CFS — Construções Figueiredo e Soares"
        width={80}
        height={40}
        className="h-10 w-auto object-contain"
      />
      <span className="hidden text-[10px] uppercase tracking-[0.25em] text-muted-foreground sm:inline">
        Boa Vista
      </span>
    </div>
  );
}
