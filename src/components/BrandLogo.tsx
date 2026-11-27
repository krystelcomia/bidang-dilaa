export function BrandLogo({
  inverted = false,
  size = 'md',
  showTagline = false,
}: {
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}) {
  const iconDim = size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';
  const titleSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="flex items-center gap-3 select-none">
      <img
        src="/images/bidang-dila-logo.png"
        alt="BIDANG-DILA Logo"
        className={`${iconDim} rounded-full object-contain shrink-0 drop-shadow-md`}
      />
      <div className="leading-tight">
        <div
          className={`font-display font-extrabold tracking-tight ${titleSize} ${
            inverted ? 'text-white' : 'text-slate-900'
          }`}
        >
          BIDANG-<span className={inverted ? 'text-sky-300' : 'text-blue-600'}>DILA</span>
        </div>
        {showTagline && (
          <div
            className={`text-xs font-medium mt-0.5 ${
              inverted ? 'text-blue-100' : 'text-slate-500'
            }`}
          >
            Husay sa Pagsasalita, Lakas sa Pagpapahayag.
          </div>
        )}
      </div>
    </div>
  );
}
